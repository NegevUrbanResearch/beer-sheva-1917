import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import en from '../data/i18n/en.json' with { type: 'json' }
import he from '../data/i18n/he.json' with { type: 'json' }

const catalog = JSON.parse(await readFile('dist/eras/index.json', 'utf8'))
const available = catalog.filter(item => item.available)
assert.deepEqual(available.map(item => item.id), ['1917', '1930', '1948'])
assert.deepEqual(catalog.map(item => item.label), ['Spring 1917', '1930', '1948', 'Today'])
const [spring] = available
const [original, town, late] = await Promise.all(available.map(async ({ id }) => {
  const world = JSON.parse(await readFile('dist/eras/' + id + '/world.json', 'utf8'))
  assert.equal(world.era, id)
  return world
}))
for (const world of [town, late]) {
  assert.ok(!('train' in world.config) && world.config.railway.lifted)
  assert.ok(world.cameras.length >= 6)
}
assert.ok(late.config.gardenBirds && late.config.marketVoices?.length)
assert.ok(!late.config.silent)
const silentGraph = { contexts: 0, sources: 0, connectedSources: 0, panners: 0, gains: 0 }
const views = (process.env.BR7_OUTPUT ?? 'output') + '/views/'
const base = 'dist/eras/' + spring.id + '/'
const local = structuredClone(original)
local.era = 'fixture'
delete local.config.train
delete local.config.gardenBirds
delete local.config.marketVoices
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
  let shared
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
    if (previous.size) {
      const survivors = previous.intersection(new Set(live.keys()))
      shared ??= survivors
      if (survivors.size !== shared.size || !survivors.isSubsetOf(shared))
        throw Error('A switch retained different WebGL objects')
    }
    previous = new Set(live.keys())
    const uploaded = [...masks].sort()
    masks.clear()
    return { counts, retained, uploaded }
  }
  const sources = new Set()
  window.sampleBytes = () => {
    const buffers = new Set([...sources].map(source => source.buffer))
    return [...buffers].reduce((sum, buffer) => sum + buffer.length * buffer.numberOfChannels * Float32Array.BYTES_PER_ELEMENT, 0)
  }
  const contexts = new Set()
  window.audioStates = () => [...contexts].map(context => context.state)
  window.audio = { contexts: 0, sources: 0, connectedSources: 0, panners: 0, gains: 0 }
  for (const [type, key] of [[PannerNode, 'panners'], [GainNode, 'gains'], [AudioBufferSourceNode, 'connectedSources']]) {
    const nodes = new Set()
    for (const op of ['connect', 'disconnect']) {
      const run = type.prototype[op]
      type.prototype[op] = function (...args) {
        const result = run.apply(this, args)
        if (op === 'connect') nodes.add(this)
        else nodes.delete(this)
        window.audio[key] = nodes.size
        return result
      }
    }
  }
  window.AudioContext = class extends AudioContext {
    constructor(options) {
      super(options)
      contexts.add(this)
      window.audio.contexts++
    }
    async close() {
      await super.close()
      contexts.delete(this)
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

async function mockEra(page) {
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
  await page.route('**/eras/fixture/world.json', async route => {
    await gate.promise
    await route.fulfill({ json: local })
  })
  await page.route('**/eras/fixture/ground.bin', route => route.fulfill({ path: base + 'ground.bin' }))
  await page.route('**/eras/fixture/*.png', route => route.fulfill({
    contentType: 'image/png', body: Buffer.from(mask, 'base64'),
  }))
  await page.route('**/places/fixture/*.jpg', route => route.fulfill({ path: 'dist/places/' + spring.id + '/' + home.id + '.jpg' }))
  return gate
}

async function checkTimeline(page, mobile, era) {
  const timeline = page.locator('#timeline')
  assert.deepEqual(await timeline.locator('li').allTextContents(), catalog.map(item => item.label))
  assert.equal(await timeline.locator('[aria-disabled=true]').textContent(), 'Today')
  const active = timeline.locator('[aria-current=date]')
  const buttons = timeline.locator('button')
  assert.equal(await buttons.count(), 2)
  const style = el => {
    const { color, textDecorationLine } = getComputedStyle(el)
    return { gold: color === 'rgb(255, 218, 145)', underline: textDecorationLine === 'underline' }
  }
  assert.deepEqual(await active.evaluate(style), { gold: true, underline: true })
  for (const button of await buttons.all()) {
    if (!mobile) await button.hover()
    assert.deepEqual(await button.evaluate(style), { gold: false, underline: false })
  }
  assert.deepEqual(await timeline.locator('[aria-disabled]').evaluate(style), { gold: false, underline: false })
  await page.mouse.move(0, 0)
  const box = await timeline.boundingBox()
  assert.ok(box.x >= 0 && box.x + box.width <= page.viewportSize().width && box.height <= 44)
  await page.screenshot({ path: views + era + '-home-' + page.viewportSize().width + '.png' })
}

async function check(browser, url, mobile, fixture) {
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
  await page.addInitScript(() => localStorage.setItem('br7-walkthrough-seen', '1'))
  const gate = fixture ? await mockEra(page) : undefined
  const cycle = fixture ? [original, local] : [original, town, late, original, late, town]
  const switches = fixture ? 10 : 2 * cycle.length
  await page.goto(url)
  const press = selector => mobile ? page.locator(selector).tap() : page.locator(selector).click()
  await page.waitForSelector('#scene[data-view]')
  assert.ok(await page.locator('html[lang="he"][dir="rtl"]').count())
  assert.ok(await page.locator('#walkthrough').isHidden())
  assert.equal(await page.title(), 'באר שבע · אביב 1917')
  assert.equal(await page.locator('#near').textContent(), he.places['1917'].mosque.name)
  if (!fixture) assert.deepEqual(await page.locator('#timeline li').allTextContents(), ['אביב 1917', '1930', '1948', 'היום'])
  const initialBytes = await page.evaluate(() => window.geometryBytes())
  await press('#language')
  assert.ok(await page.locator('html[lang="en"][dir="ltr"]').count())
  assert.equal(await page.title(), 'Beer Sheva · Spring 1917')
  assert.equal(await page.locator('[aria-current=date]').textContent(), 'Spring 1917')
  assert.equal(await page.evaluate(() => window.geometryBytes()), initialBytes)
  const samples = new Map()
  const geometry = new Map()
  const voices = new Map()
  let shared
  for (let i = 0; i <= switches; i++) {
    const world = cycle[i % cycle.length]
    const label = world === local ? 'Test' : catalog.find(item => item.id === world.era).label
    const { era, config, cameras } = world
    const { places } = config.atlas
    const name = place => en.places[era]?.[place.id].name ?? place.name
    if (i === 1 && gate) {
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
    } else if (i) await press('#timeline button:text-is("' + label + '")')
    await page.waitForFunction(([label, name]) =>
      document.querySelector('[aria-current=date]')?.textContent === label &&
      document.querySelector('#near').textContent === name, [label, name(places[0])])
    assert.deepEqual(errors, [])
    assert.equal(new URL(page.url()).searchParams.get('era'), world === original ? null : era)
    assert.equal(await page.locator('[aria-current=date]').textContent(), label)
    assert.equal(await page.title(), 'Beer Sheva · ' + label)
    await page.waitForFunction(() => audio.contexts === 0 && audio.sources === 0 && audio.panners === 0)
    assert.deepEqual(await page.evaluate(() => window.audio), silentGraph)
    assert.ok(await page.locator('#unfollow').isHidden())
    assert.ok(await page.locator('#walk').isEnabled())
    const bytes = await page.evaluate(() => window.geometryBytes())
    if (geometry.has(era)) assert.equal(bytes, geometry.get(era))
    geometry.set(era, bytes)
    assert.ok(bytes > 0, 'Scene geometry uploaded for ' + era)
    assert.ok(await page.locator('#speaker').isVisible())
    if (!fixture && !samples.has(era)) await checkTimeline(page, mobile, era)
    await press('#ride')
    await press('#photos')
    const comparisons = world === town || world === late ? cameras : cameras.slice(0, 1)
    for (const [index, camera] of comparisons.entries()) {
      if (index) await press('#next')
      await page.locator('#archive').evaluate(img => img.decode())
      assert.equal(await page.locator('#count').textContent(), (index + 1) + ' / ' + cameras.length)
      assert.equal(await page.locator('#subject').textContent(), en.photos[camera.id]?.title ?? camera.title)
      assert.equal(new URL(page.url()).searchParams.get('photo'), camera.id)
    }
    await press('#restore')
    await press('#help')
    assert.equal(await page.locator('#sound').isChecked(), false)
    assert.deepEqual(recordings, [], 'No recordings before opt-in')
    assert.equal(await page.locator('#train-help').isVisible(), Boolean(config.train))
    assert.ok(await page.locator('#sound').isVisible())
    await press('#sources-tab')
    assert.ok(await page.locator('#sound-help').isVisible())
    assert.ok(await page.locator('#guide').isHidden())
    if (!fixture) {
      assert.equal(await page.locator('#about [data-era]:visible h3').count(), 1)
      assert.ok((await page.locator('#about [data-era]:visible h3').textContent()).includes(era))
    }
    if (world === late && !samples.has(era)) {
      await page.locator('#about [data-era="1948"]').scrollIntoViewIfNeeded()
      await page.screenshot({ path: views + era + '-help-' + viewport.width + '.png' })
    }
    await press('#guide-tab')
    assert.ok(await page.locator('#sound').isEnabled())
    await press('#sound')
    await page.waitForFunction(() => audio.sources > 0 && audio.sources === audio.panners)
    assert.deepEqual(recordings.splice(0).sort(), config.train
      ? ['garden.mp3', 'hooves.mp3', 'market.mp3', 'steam.mp3', 'whistle.mp3']
      : config.marketVoices ? ['garden.mp3', 'hooves.mp3', 'market.mp3'] : ['hooves.mp3'])
    const audio = await page.evaluate(() => ({ ...window.audio, sampleBytes: window.sampleBytes() }))
    if (voices.has(era)) assert.deepEqual(audio, voices.get(era))
    voices.set(era, audio)
    assert.equal(audio.contexts, 1)
    assert.equal(audio.panners, audio.sources)
    assert.equal(audio.connectedSources, audio.sources)
    assert.equal(audio.gains, audio.sources + 1)
    assert.ok(audio.sampleBytes > 0)
    if (config.train) assert.ok(audio.sources > 4)
    else if (config.marketVoices) assert.equal(audio.sources, config.marketVoices.length + 2, 'Market, garden and Ride sources without a train')
    else assert.equal(audio.sources, 1, 'Only Ride remains without the train, garden birds or market stalls')
    await press('#sound')
    await page.waitForFunction(() => audioStates().length === 1 && audioStates()[0] === 'suspended')
    assert.equal(await page.locator('#speaker').getAttribute('aria-pressed'), 'false')
    await press('#sound')
    await page.waitForFunction(() => audioStates().length === 1 && audioStates()[0] === 'running')
    assert.equal(await page.locator('#speaker').getAttribute('aria-pressed'), 'true')
    await press('#menu form button')
    await press('#open-map')
    assert.deepEqual(await page.locator('#plan .landmark').allTextContents(),
      places.filter(p => p.pin).map(p => en.places[era]?.[p.id].pin ?? p.pin.name))
    assert.deepEqual(await page.locator('#list img').evaluateAll(images =>
      Promise.all(images.map(async img => { await img.decode(); return img.getAttribute('src') }))),
      places.map(p => './places/' + era + '/' + p.id + '.jpg'))
    for (const id of ['follow', 'train-pin'])
      assert.equal(await page.locator('#' + id).isVisible(), Boolean(config.train))
    if (config.train) {
      await press('#follow')
      await page.locator('#mini-train').waitFor({ state: 'visible' })
    } else {
      if (!samples.has(era)) await page.screenshot({ path: views + era + '-' + viewport.width + '.png' })
      await press('#list button:last-child')
      await page.waitForFunction(name => document.querySelector('#near').textContent === name, name(places.at(-1)))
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
  console.log(viewport, cycle.map(world => world.era).join(' > '), switches, 'switches, live objects',
    Object.fromEntries(samples), 'shared', shared, 'home', geometry, 'audio', voices,
    'outgoing audio after each switch', silentGraph)
  if (!fixture) {
    assert.equal(new Set(geometry.values()).size, 3, 'Different live geometry at the three home views')
    await page.close()
    return
  }
  assert.ok(geometry.get(local.era) < geometry.get(spring.id), 'Removing houses and people reduces geometry at the same viewpoint')
  await page.route('**/eras/fixture/world.json', route => route.fulfill({ json: { ...local, cameras: [] } }))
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
  assert.deepEqual(await page.evaluate(() => window.audio), { contexts: 1, sources: 0, connectedSources: 1, panners: 1, gains: 2 })
  await press('#timeline button')
  await page.waitForFunction(name => document.querySelector('#near').textContent === name, en.places['1917'].mosque.name)
  await page.evaluate(() => {
    window.finishDecode()
    return new Promise(requestAnimationFrame)
  })
  assert.deepEqual(await page.evaluate(() => window.audio), silentGraph)
  assert.deepEqual(errors, [])
  await page.close()
}

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const mobile of [false, true]) {
    for (const fixture of [false, true]) await check(browser, server.resolvedUrls.local[0], mobile, fixture)
  }
} finally {
  await browser.close()
  await server.close()
}
