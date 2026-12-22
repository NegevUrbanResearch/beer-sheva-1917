import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const catalog = JSON.parse(await readFile('dist/eras/index.json', 'utf8'))
const [spring] = catalog.filter(item => item.available)
const base = 'dist/eras/' + spring.id + '/'
const original = JSON.parse(await readFile(base + 'world.json', 'utf8'))
const local = structuredClone(original)
local.era = 'fixture'
delete local.config.train
delete local.config.gardenBirds
delete local.config.scenery.carriage
delete local.config.scenery.donkey
local.config.scenery.groups = []
local.config.scenery.stalls = []
local.config.ground.civicPaths = false
local.buildings = local.buildings.filter(b => b.kind !== 'house')
const home = local.config.atlas.places[0]
home.name = 'Test square'
home.pin.name = 'Square'
local.config.atlas.places = [home]
local.cameras = [{ ...local.cameras[1], era: local.era, id: 'sample', title: 'Test camera' }]

function observe() {
  const gl = WebGL2RenderingContext.prototype
  const live = new Map()
  const masks = new Set()
  const allocated = new WeakSet()
  for (const op of ['texStorage2D', 'texStorage3D']) {
    const allocate = gl[op]
    gl[op] = function (target, levels, format, width, height, ...rest) {
      const dfgLUT = format === this.RG16F && width === 16 && height === 16
      if (!dfgLUT) {
        const binding = target === gl.TEXTURE_2D_ARRAY ? gl.TEXTURE_BINDING_2D_ARRAY : gl.TEXTURE_BINDING_2D
        allocated.add(this.getParameter(binding))
      }
      return allocate.call(this, target, levels, format, width, height, ...rest)
    }
  }
  let previous = new Set()
  const buffers = new Map()
  const allocate = gl.bufferData
  gl.bufferData = function (target, ...args) {
    allocate.call(this, target, ...args)
    if (target !== gl.ARRAY_BUFFER && target !== gl.ELEMENT_ARRAY_BUFFER) return
    const binding = target === gl.ARRAY_BUFFER ? gl.ARRAY_BUFFER_BINDING : gl.ELEMENT_ARRAY_BUFFER_BINDING
    buffers.set(this.getParameter(binding), this.getBufferParameter(target, gl.BUFFER_SIZE))
  }
  window.geometryBytes = () => [...buffers.values()].reduce((a, b) => a + b, 0)
  for (const type of ['Buffer', 'Texture', 'Program', 'Framebuffer', 'Renderbuffer', 'VertexArray']) {
    const create = gl['create' + type], remove = gl['delete' + type]
    gl['create' + type] = function () {
      const handle = create.call(this)
      if (this.canvas.id === 'scene') live.set(handle, type)
      return handle
    }
    gl['delete' + type] = function (handle) {
      buffers.delete(handle)
      live.delete(handle)
      return remove.call(this, handle)
    }
  }
  for (const op of ['texImage2D', 'texSubImage2D']) {
    const upload = gl[op]
    gl[op] = function (...args) {
      const image = args.at(-1)
      if (image instanceof HTMLImageElement && image.src.includes('/eras/'))
        masks.add(new URL(image.src).pathname)
      return upload.apply(this, args)
    }
  }
  window.checkLayer = () => {
    const counts = {}, retained = {}
    for (const [handle, type] of live) {
      counts[type] = (counts[type] ?? 0) + 1
      if (previous.has(handle)) {
        if (allocated.has(handle)) throw Error('Previous layer texture still live')
        retained[type] = (retained[type] ?? 0) + 1
      }
    }
    previous = new Set(live.keys())
    const uploaded = [...masks].sort()
    masks.clear()
    return { counts, retained, uploaded }
  }
  const sources = new Set()
  const panners = new Set()
  window.sampleBytes = () => {
    const buffers = new Set([...sources].map(source => source.buffer))
    return [...buffers].reduce((sum, buffer) => sum + buffer.length * buffer.numberOfChannels * Float32Array.BYTES_PER_ELEMENT, 0)
  }
  window.audio = { contexts: 0, sources: 0, panners: 0 }
  for (const op of ['connect', 'disconnect']) {
    const run = PannerNode.prototype[op]
    PannerNode.prototype[op] = function (...args) {
      const result = run.apply(this, args)
      if (op === 'connect') panners.add(this)
      else panners.delete(this)
      window.audio.panners = panners.size
      return result
    }
  }
  window.AudioContext = class extends AudioContext {
    constructor(options) {
      super(options)
      window.audio.contexts++
    }
    async close() {
      await super.close()
      window.audio.contexts--
    }
  }
  for (const op of ['start', 'stop']) {
    const run = AudioBufferSourceNode.prototype[op]
    AudioBufferSourceNode.prototype[op] = function (...args) {
      run.apply(this, args)
      if (op === 'start') sources.add(this)
      else sources.delete(this)
      window.audio.sources = sources.size
    }
  }
}

async function check(browser, url, mobile) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce' })
  const errors = []
  const recordings = []
  page.on('request', r => {
    const path = new URL(r.url()).pathname
    if (path.startsWith('/sounds/')) recordings.push(path.slice('/sounds/'.length))
  })
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => {
    if (m.type() === 'error' || /INVALID_OPERATION|Shader Error|CONTEXT_LOST/.test(m.text())) errors.push(m.text())
  })
  page.on('response', r => { if (!r.ok() && r.status() !== 304) errors.push(r.url()) })
  await page.addInitScript(observe)
  const mask = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 4
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#00ff80'
    ctx.fillRect(0, 0, 4, 4)
    return canvas.toDataURL().split(',')[1]
  })
  await page.route('**/eras/index.json', route => route.fulfill({
    json: [spring, { id: local.era, label: 'Test', available: true }],
  }))
  const gate = Promise.withResolvers()
  let fixture = local
  await page.route('**/eras/fixture/world.json', async route => {
    await gate.promise
    await route.fulfill({ json: fixture })
  })
  await page.route('**/eras/fixture/ground.bin', route => route.fulfill({ path: base + 'ground.bin' }))
  await page.route('**/eras/fixture/*.png', route => route.fulfill({
    contentType: 'image/png', body: Buffer.from(mask, 'base64'),
  }))
  await page.route('**/places/fixture/*.jpg', route => route.fulfill({ path: 'dist/places/' + spring.id + '/' + home.id + '.jpg' }))
  await page.goto(url)
  const press = selector => mobile ? page.locator(selector).tap() : page.locator(selector).click()
  const samples = new Map()
  const geometry = new Map()
  const voices = new Map()
  let shared
  for (let i = 0; i <= 10; i++) {
    const world = i % 2 ? local : original
    const { era, config, cameras } = world
    const { places } = config.atlas
    if (i === 1) {
      await press('#unfollow')
      const box = await page.locator('#photos').boundingBox()
      const loading = page.waitForRequest('**/eras/fixture/world.json')
      await press('#timeline button')
      await loading
      const x = box.x + box.width / 2, y = box.y + box.height / 2
      if (mobile) await page.touchscreen.tap(x, y)
      else await page.mouse.click(x, y)
      await page.keyboard.press('m')
      assert.ok(await page.locator('#album').isHidden())
      assert.ok(await page.locator('#menu').isHidden())
      gate.resolve()
    } else if (i) await press('#timeline button')
    await page.waitForFunction(name => document.querySelector('#near').textContent === name, places[0].name)
    assert.deepEqual(errors, [])
    const label = i % 2 ? 'Test' : spring.label
    assert.equal(await page.locator('[aria-current=date]').textContent(), label)
    assert.equal(await page.title(), 'Beer Sheva · ' + label)
    assert.deepEqual(await page.evaluate(() => window.audio), { contexts: 0, sources: 0, panners: 0 })
    assert.ok(await page.locator('#unfollow').isHidden())
    assert.ok(await page.locator('#walk').isEnabled())
    const bytes = await page.evaluate(() => window.geometryBytes())
    if (geometry.has(era)) assert.equal(bytes, geometry.get(era))
    geometry.set(era, bytes)
    await press('#ride')
    await press('#photos')
    await page.locator('#archive').evaluate(img => img.decode())
    assert.equal(await page.locator('#count').textContent(), '1 / ' + cameras.length)
    assert.equal(await page.locator('#subject').textContent(), cameras[0].title)
    await press('#restore')
    await press('#help')
    assert.equal(await page.locator('#sound').isChecked(), false)
    assert.deepEqual(recordings, [], 'No recordings before opt-in')
    await press('#sound')
    await page.waitForFunction(() => audio.sources > 0 && audio.sources === audio.panners)
    assert.deepEqual(recordings.splice(0).sort(), config.train
      ? ['garden.mp3', 'hooves.mp3', 'market.mp3', 'steam.mp3', 'whistle.mp3']
      : ['hooves.mp3'])
    const audio = await page.evaluate(() => ({ ...window.audio, sampleBytes: window.sampleBytes() }))
    if (voices.has(era)) assert.deepEqual(audio, voices.get(era))
    voices.set(era, audio)
    assert.equal(audio.contexts, 1)
    assert.equal(audio.panners, audio.sources)
    assert.ok(audio.sampleBytes > 0)
    if (config.train) assert.ok(audio.sources > 4)
    else assert.equal(audio.sources, 1, 'Only Ride remains without the train, garden birds or market stalls')
    await press('#menu form button')
    await press('#open-map')
    assert.deepEqual(await page.locator('#plan .landmark').allTextContents(), places.flatMap(p => p.pin ? [p.pin.name] : []))
    assert.deepEqual(await page.locator('#list img').evaluateAll(images =>
      Promise.all(images.map(async img => { await img.decode(); return img.getAttribute('src') }))),
      places.map(p => './places/' + era + '/' + p.id + '.jpg'))
    for (const id of ['follow', 'train-pin'])
      assert.equal(await page.locator('#' + id).isVisible(), Boolean(config.train))
    if (config.train) {
      await press('#follow')
      await page.locator('#mini-train').waitFor({ state: 'visible' })
    } else {
      if (i === 1) await page.screenshot({ path: 'output/views/fixture-' + viewport.width + '.png' })
      await press('#list button')
      assert.ok(await page.locator('#mini-train').isHidden())
    }
    await page.evaluate(() => new Promise(requestAnimationFrame))
    const { counts, retained, uploaded } = await page.evaluate(() => window.checkLayer())
    assert.deepEqual(uploaded, ['landforms', 'surface'].map(name => '/eras/' + era + '/' + name + '.png'))
    if (i === 1) shared = retained
    if (i) {
      assert.deepEqual(retained, shared, 'Only renderer-owned objects may survive a switch')
      assert.equal(retained.Buffer ?? 0, 0)
      assert.equal(retained.VertexArray ?? 0, 0)
    }
    if (samples.has(era)) assert.deepEqual(counts, samples.get(era), 'Resources changed on return to ' + era)
    samples.set(era, counts)
    assert.deepEqual(errors, [])
  }
  console.log(viewport, '10 timeline switches, live objects', Object.fromEntries(samples), 'shared', shared, 'home', geometry, 'audio', voices)
  assert.ok(geometry.get(local.era) < geometry.get(spring.id), 'Removing houses and people reduces geometry at the same viewpoint')
  fixture = { ...local, cameras: [] }
  await press('#timeline button')
  await page.waitForFunction(name => document.querySelector('#near').textContent === name, home.name)
  assert.ok(await page.locator('#photos').isHidden())
  assert.ok(await page.locator('#album').isHidden())
  assert.ok(await page.locator('#scene').evaluate(canvas => !canvas.inert))
  await page.evaluate(() => {
    const gate = Promise.withResolvers()
    const decode = AudioContext.prototype.decodeAudioData
    AudioContext.prototype.decodeAudioData = async function (data) {
      const buffer = await decode.call(this, data)
      window.finishDecode = gate.resolve
      await gate.promise
      return buffer
    }
  })
  await press('#speaker')
  await page.waitForFunction(() => window.finishDecode !== undefined)
  assert.deepEqual(await page.evaluate(() => window.audio), { contexts: 1, sources: 0, panners: 1 })
  await press('#timeline button')
  await page.waitForFunction(name => document.querySelector('#near').textContent === name, original.config.atlas.places[0].name)
  await page.evaluate(() => {
    window.finishDecode()
    return new Promise(requestAnimationFrame)
  })
  assert.deepEqual(await page.evaluate(() => window.audio), { contexts: 0, sources: 0, panners: 0 })
  assert.deepEqual(errors, [])
  await page.close()
}

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const mobile of [false, true]) await check(browser, server.resolvedUrls.local[0], mobile)
} finally {
  await browser.close()
  await server.close()
}
