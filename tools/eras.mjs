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
const horseLoops = ['hooves.mp3', 'trot.mp3', 'canter.mp3', 'gallop.mp3', 'turbo.mp3', 'breath.mp3']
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
  let baseline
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
  window.uploads = () => [...masks].sort()
  window.checkLayer = save => {
    if (save) baseline = new Set(live.keys())
    const counts = {}, added = {}
    for (const [handle, type] of live) {
      counts[type] = (counts[type] ?? 0) + 1
      if (baseline && !baseline.has(handle)) added[type] = (added[type] ?? 0) + 1
    }
    return { counts, added, bytes: window.geometryBytes() }
  }
  const sources = new Set()
  window.sampleBytes = () => {
    const buffers = new Set([...sources].map(source => source.buffer))
    return [...buffers].reduce((sum, buffer) => sum + buffer.length * buffer.numberOfChannels * Float32Array.BYTES_PER_ELEMENT, 0)
  }
  const contexts = new Set()
  window.audioStates = () => [...contexts].map(context => context.state)
  window.audio = { contexts: 0, sources: 0, connectedSources: 0, panners: 0, gains: 0 }
  const connected = new Set()
  let outgoing = new Set()
  const envelopes = []
  const buses = new WeakMap()
  const ramp = AudioParam.prototype.linearRampToValueAtTime
  AudioParam.prototype.linearRampToValueAtTime = function (value, end) {
    const context = buses.get(this)
    if (context) envelopes.push({ value, duration: end - context.currentTime })
    return ramp.call(this, value, end)
  }
  window.beginSwitch = () => {
    outgoing = new Set(connected)
    envelopes.length = 0
    window.overlap = false
  }
  window.crossfade = () => ({
    retained: outgoing.intersection(connected).size,
    overlap: window.overlap,
    envelopes,
  })
  for (const [type, key] of [[PannerNode, 'panners'], [GainNode, 'gains'], [AudioBufferSourceNode, 'connectedSources']]) {
    const nodes = new Set()
    for (const op of ['connect', 'disconnect']) {
      const run = type.prototype[op]
      type.prototype[op] = function (...args) {
        const result = run.apply(this, args)
        if (op === 'connect') {
          nodes.add(this)
          connected.add(this)
          if (this instanceof GainNode && args[0] === this.context.destination) buses.set(this.gain, this.context)
        } else {
          nodes.delete(this)
          connected.delete(this)
        }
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
    }
  }
  for (const op of ['start', 'stop']) {
    const run = AudioBufferSourceNode.prototype[op]
    AudioBufferSourceNode.prototype[op] = function (...args) {
      run.apply(this, args)
      if (op === 'start') {
        if ([...sources].some(source => outgoing.has(source))) window.overlap = true
        sources.add(this)
      } else sources.delete(this)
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
  const requested = Promise.withResolvers()
  await page.route('**/eras/fixture/world.json', async route => {
    requested.resolve()
    await gate.promise
    await route.fulfill({ json: local })
  })
  await page.route('**/eras/fixture/ground.bin', route => route.fulfill({ path: base + 'ground.bin' }))
  await page.route('**/eras/fixture/*.png', route => route.fulfill({
    contentType: 'image/png', body: Buffer.from(mask, 'base64'),
  }))
  await page.route('**/places/fixture/*.jpg', route => route.fulfill({ path: 'dist/places/' + spring.id + '/' + home.id + '.jpg' }))
  return { ...gate, requested: requested.promise }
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

async function watchLoading(page) {
  await page.evaluate(() => {
    const loading = document.getElementById('loading')
    window.flashed = !loading.hidden
    new MutationObserver(records => {
      if (!loading.hidden || records.some(record => record.oldValue === null)) window.flashed = true
    }).observe(loading, { attributes: true, attributeFilter: ['hidden'], attributeOldValue: true })
  })
}

async function waitForEra(page, label, allowLoading = false) {
  await page.waitForFunction(label =>
    !document.body.inert && document.querySelector('#loading')?.hidden &&
    document.querySelector('#timeline [aria-current=date]')?.textContent === label, label)
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  if (allowLoading) await page.evaluate(() => { window.flashed = false })
  else assert.equal(await page.evaluate(() => window.flashed), false, 'Loading screen appeared during a switch')
}

async function checkReady(page) {
  assert.ok(await page.locator('#loading').isHidden())
  assert.equal(await page.locator('#scene').getAttribute('data-warm-eras'), '1917,1930,1948')
}

async function settledAudio(page, count) {
  await page.waitForFunction(count => audio.sources === count && audio.connectedSources === count &&
    audio.panners === count && audio.gains === (count ? count + 1 : 0), count)
  const graph = await page.evaluate(() => window.audio)
  assert.deepEqual(graph, { contexts: 1, sources: count, connectedSources: count, panners: count, gains: count ? count + 1 : 0 })
  if (count) assert.deepEqual(await page.evaluate(() => window.audioStates()), ['running'])
}

async function check(browser, url, mobile, fixture) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce' })
  const errors = []
  const recordings = []
  const requests = new Map()
  page.on('request', r => {
    const path = new URL(r.url()).pathname
    if (path.endsWith('.glb') || path.startsWith('/eras/'))
      requests.set(path, (requests.get(path) ?? 0) + 1)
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
  const pose = () => page.locator('#scene').evaluate(canvas => JSON.parse(canvas.dataset.view))
  const mosque = await pose()
  assert.ok(await page.locator('html[lang="he"][dir="rtl"]').count())
  assert.ok(await page.locator('#walkthrough').isHidden())
  assert.equal(await page.title(), 'באר שבע · אביב 1917')
  assert.equal(await page.locator('#near').textContent(), he.places['1917'].mosque.name)
  if (!fixture) assert.deepEqual(await page.locator('#timeline li').allTextContents(), ['אביב 1917', '1930', '1948', 'היום'])
  assert.deepEqual(await page.evaluate(() => window.audio), silentGraph)
  assert.ok(await page.locator('#speaker[aria-pressed=true]').isVisible())
  assert.equal(await page.locator('#evolution, header [data-slot=evolution]').count(), 0)
  if (!fixture) await checkReady(page)
  await watchLoading(page)
  if (!fixture) {
    const textures = available.flatMap(({ id }) => ['landforms', 'surface'].map(name => '/eras/' + id + '/' + name + '.png'))
    await page.waitForFunction(paths => paths.every(path => uploads().includes(path)), textures)
    assert.deepEqual(await page.evaluate(() => uploads()), textures)
  }
  const initialBytes = await page.evaluate(() => window.geometryBytes())
  await press('#language')
  assert.ok(await page.locator('html[lang="en"][dir="ltr"]').count())
  assert.equal(await page.title(), 'Beer Sheva · Spring 1917')
  assert.equal(await page.locator('#timeline [aria-current=date]').textContent(), 'Spring 1917')
  assert.equal(await page.evaluate(() => window.geometryBytes()), initialBytes)
  const samples = new Map()
  const voices = new Map()
  let warm
  for (let i = 0; i <= switches; i++) {
    const world = cycle[i % cycle.length]
    const label = world === local ? 'Test' : catalog.find(item => item.id === world.era).label
    const { era, config, cameras } = world
    const { places } = config.atlas
    const name = place => en.places[era]?.[place.id].name ?? place.name
    const marketVoices = config.marketVoices?.length ?? (config.scenery.stalls.length ? 4 : 0)
    const trainSounds = config.train ? 2 : 0
    const count = marketVoices + trainSounds + Number(!!config.gardenBirds) + horseLoops.length
    if (i === 1 && !fixture) {
      const payloads = available.flatMap(({ id }) =>
        ['world.json', 'ground.bin', 'surface.png', 'landforms.png'].map(file => 'eras/' + id + '/' + file))
      payloads.push(town.config.models.fountain, late.config.scenery.lorry.model, late.config.scenery.saloon.model)
      await page.waitForFunction(paths => paths.every(path =>
        performance.getEntriesByName(new URL(path, location.href).href, 'resource').length), payloads)
    }
    if (i) await page.evaluate(() => window.beginSwitch())
    if (i === 1 && gate) {
      const box = await page.locator('#photos').boundingBox()
      await press('#timeline button')
      await gate.requested
      assert.ok(await page.locator('#loading').isVisible())
      assert.ok(await page.locator('#loading [role="progressbar"]').isVisible())
      assert.deepEqual(await pose(), mosque)
      const x = box.x + box.width / 2, y = box.y + box.height / 2
      if (mobile) await page.touchscreen.tap(x, y)
      else await page.mouse.click(x, y)
      await page.keyboard.press('m')
      assert.ok(await page.locator('#album').isHidden())
      assert.ok(await page.locator('#menu').isHidden())
      gate.resolve()
    } else if (i) await press('#timeline button:text-is("' + label + '")')
    await waitForEra(page, label, label === 'Test')
    if (i === 1 && gate) await watchLoading(page)
    const [x, , z, yaw, pitch] = await pose()
    assert.deepEqual([x, z, yaw, pitch], [mosque[0], mosque[2], mosque[3], mosque[4]])
    assert.equal(await page.locator('#walk').getAttribute('aria-pressed'), 'true')
    assert.deepEqual(errors, [])
    assert.equal(new URL(page.url()).searchParams.get('era'), world === original ? null : era)
    assert.equal(await page.locator('#timeline [aria-current=date]').textContent(), label)
    assert.equal(await page.title(), 'Beer Sheva · ' + label)
    if (i) {
      assert.equal(await page.locator('#speaker').getAttribute('aria-pressed'), 'true')
      assert.ok(await page.locator('#sound').isChecked())
      await settledAudio(page, count)
      const fade = await page.evaluate(() => window.crossfade())
      assert.equal(fade.retained, 0, 'Outgoing nodes must all disconnect')
      assert.ok(fade.overlap, 'Incoming sound must start before outgoing sound stops')
      for (const target of [0, 1])
        assert.ok(fade.envelopes.some(({ value, duration }) =>
          value === target && duration >= 0.25 && duration <= 0.45), 'Expected a 350 ms bus ramp to ' + target)
    } else await settledAudio(page, count)
    assert.ok(await page.locator('#unfollow').isHidden())
    assert.ok(await page.locator('#walk').isEnabled())
    assert.equal(await page.locator('.lighting').count(), 1)
    assert.equal(await page.locator('#era-fade').count(), 0, 'Reduced motion skips fades')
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
    assert.ok(await page.locator('#sound').isChecked())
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
    await settledAudio(page, count)
    assert.deepEqual(recordings.sort(), [...horseLoops, 'crunch.mp3', 'snort.mp3', 'garden.mp3',
      'market.mp3', 'steam.mp3', 'whistle.mp3'].sort(),
      'Recordings should only be fetched once per session')
    const audio = await page.evaluate(() => ({ ...window.audio, sampleBytes: window.sampleBytes() }))
    if (voices.has(era)) assert.deepEqual(audio, voices.get(era))
    voices.set(era, audio)
    assert.ok(audio.sampleBytes > 0)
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
      await press('#unfollow')
    } else {
      if (!samples.has(era)) await page.screenshot({ path: views + era + '-' + viewport.width + '.png' })
      await press('#list button:last-child')
      await page.waitForFunction(name => document.querySelector('#near').textContent === name, name(places.at(-1)))
      assert.ok(await page.locator('#mini-train').isHidden())
    }
    await press('#walk')
    await press('#open-map')
    await press('#list [data-place="mosque"]')
    await page.waitForFunction(name => document.querySelector('#near').textContent === name,
      name(places.find(p => p.id === 'mosque')))
    await page.evaluate(() => new Promise(requestAnimationFrame))
    const save = i === (fixture ? 0 : available.length - 1)
    const resources = await page.evaluate(save => window.checkLayer(save), save)
    if (save) warm = resources
    if (fixture && world === local) {
      assert.ok(resources.added.Buffer > 0 && resources.added.Texture > 0, 'Temporary scene uploaded')
      assert.ok(await page.evaluate(() => uploads().includes('/eras/fixture/surface.png')))
    } else if (warm) {
      assert.deepEqual(resources, warm, fixture ? 'Live fixture resources after disposal' : 'Warm GPU resources changed')
    }
    samples.set(era, resources.counts)
    assert.deepEqual(errors, [])
  }
  for (const [path, count] of requests) assert.equal(count, 1, 'Repeated request for ' + path)
  console.log(viewport, cycle.map(world => world.era).join(' > '), switches, 'switches, live objects',
    warm, 'audio', voices)
  if (!fixture) {
    const released = await page.evaluate(() => {
      dispatchEvent(new PageTransitionEvent('pagehide'))
      dispatchEvent(new Event('beforeunload'))
      return window.checkLayer()
    })
    assert.equal(released.bytes, 0, 'Page teardown releases every era geometry buffer')
    // Three.js keeps four empty texture bindings and three scratch framebuffers until context loss.
    assert.deepEqual(released.counts, { Texture: 4, Framebuffer: 3 }, 'Only renderer placeholders remain')
    await settledAudio(page, 0)
    assert.deepEqual(errors, [])
    await page.close()
    return
  }
  const blocked = { id: 'new-house', kind: 'house', at: home.at, width: 8, depth: 8, bearing: 0 }
  await page.route('**/eras/fixture/world.json', route => route.fulfill({
    json: { ...local, buildings: [...local.buildings, blocked], cameras: [] },
  }))
  await page.route('**/eras/1917/world.json', route => route.fulfill({
    json: { ...original, config: { ...original.config, silent: true } },
  }))
  await page.reload()
  await page.waitForSelector('#scene[data-view]')
  assert.deepEqual(await pose(), mosque)
  assert.ok(await page.locator('#speaker').isHidden())
  await press('#timeline button')
  await waitForEra(page, 'Test', true)
  await watchLoading(page)
  const [x, , z, yaw, pitch] = await pose()
  const dx = x - mosque[0], dz = z - mosque[2]
  assert.ok(Math.max(Math.abs(dx), Math.abs(dz)) >= 4.37, 'Clear the new building and walker radius')
  assert.ok(Math.hypot(dx, dz) <= 5.001, 'Use the nearest open metre ring')
  assert.deepEqual([yaw, pitch], mosque.slice(3, 5))
  assert.equal(await page.locator('#walk').getAttribute('aria-pressed'), 'true')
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
  await page.keyboard.press('Shift')
  await page.waitForFunction(() => window.finishDecode !== undefined)
  assert.deepEqual(await page.evaluate(() => window.audio), {
    contexts: 1, sources: 0, connectedSources: horseLoops.length, panners: horseLoops.length, gains: horseLoops.length + 1,
  })
  await press('#timeline button')
  await waitForEra(page, spring.label)
  await settledAudio(page, 0)
  await page.evaluate(() => {
    window.finishDecode()
    return new Promise(requestAnimationFrame)
  })
  assert.deepEqual(await page.evaluate(() => window.audio), { ...silentGraph, contexts: 1 })
  assert.ok(await page.locator('#speaker').isHidden())
  await press('#timeline button')
  await waitForEra(page, 'Test', true)
  assert.equal(await page.locator('#speaker').getAttribute('aria-pressed'), 'true')
  await settledAudio(page, horseLoops.length)
  await page.evaluate(() => window.beginSwitch())
  await press('#timeline button')
  await waitForEra(page, spring.label)
  await settledAudio(page, 0)
  const fade = await page.evaluate(() => window.crossfade())
  assert.ok(fade.envelopes.some(({ value }) => value === 0))
  await press('#timeline button')
  await waitForEra(page, 'Test', true)
  await settledAudio(page, horseLoops.length)
  await press('#speaker')
  await page.waitForFunction(() => audioStates()[0] === 'suspended')
  for (const label of [spring.label, 'Test']) {
    await press('#timeline button')
    await waitForEra(page, label, label === 'Test')
    await settledAudio(page, 0)
    assert.equal(await page.locator('#sound').isChecked(), false)
  }
  assert.equal(await page.locator('#speaker').getAttribute('aria-pressed'), 'false')
  assert.deepEqual(errors, [])
  await page.close()
}

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const mobile of [false, true]) {
    await journeys(browser, server.resolvedUrls.local[0], mobile)
    for (const fixture of [false, true]) await check(browser, server.resolvedUrls.local[0], mobile, fixture)
  }
} finally {
  await browser.close()
  await server.close()
}

async function journeys(browser, url, mobile) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(observe)
  const lastEra = Promise.withResolvers()
  await page.route('**/eras/1948/ground.bin', async route => {
    await lastEra.promise
    await route.continue()
  })
  await page.goto(url)
  const press = selector => mobile ? page.locator(selector).tap() : page.locator(selector).click()
  const frame = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const pose = () => page.locator('#scene').evaluate(canvas => {
    const [x, , z, yaw, pitch, agl] = JSON.parse(canvas.dataset.view)
    return { x, z, yaw, pitch, agl, mode: document.querySelector('.modes [aria-pressed=true]').id }
  })
  const shot = async name => {
    await frame()
    await page.screenshot({ path: views + name + '-' + viewport.width + '.png' })
    assert.deepEqual(errors, [])
  }
  const loading = page.locator('#loading')
  await page.locator('#loading[data-era="1948"]').waitFor()
  assert.ok(await page.locator('#walkthrough').isHidden())
  assert.ok(await loading.locator('#miniature').isVisible())
  assert.equal(await loading.locator('[role=progressbar]').getAttribute('aria-valuenow'), '67')
  assert.equal(await loading.locator('.loader-text').innerText(), 'בטעינה…')
  await press('#loading .language')
  assert.equal(await loading.locator('.loader-text').innerText(), 'Loading…')
  assert.equal(await loading.locator('.loader-period span:visible').innerText(), en.ui.period1948)
  await shot('loading-1948')
  lastEra.resolve()
  await page.waitForSelector('#walkthrough[open]')
  await checkReady(page)
  assert.equal(await page.locator('#start-exploring').innerText(), en.ui.start)
  await watchLoading(page)
  if (mobile) await press('#walkthrough .language')
  await press('[data-slot=guided-tour]')
  for (const [i, era] of ['1917', '1917', '1930', '1930', '1948', '1948'].entries()) {
    if (i) await press('#tour-next')
    await page.waitForFunction(i => document.querySelector('#tour-count').textContent === i + ' / 6', i + 1)
    assert.equal(new URL(page.url()).searchParams.get('era') ?? '1917', era)
    assert.ok(await page.locator('#tour').isVisible())
    assert.equal(await page.locator('#tour-back').isDisabled(), i === 0)
    assert.ok((await page.locator('#tour-text').innerText()).length > 30)
    await shot('tour-' + (i + 1) + '-' + era)
  }
  await page.keyboard.press(mobile ? 'ArrowRight' : 'ArrowLeft')
  assert.equal(await page.locator('#tour-count').textContent(), '5 / 6')
  await page.keyboard.press(mobile ? 'ArrowLeft' : 'ArrowRight')
  assert.equal(await page.locator('#tour-count').textContent(), '6 / 6')
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('#tour').isHidden())
  await press('#tour-start')
  await page.locator('#tour').waitFor()
  await press('#tour-exit')
  assert.ok(await page.locator('#tour').isHidden())
  if (mobile) await press('#language')
  await press('#open-map')
  await press('#list [data-place=overview]')
  await frame()
  const start = await pose()
  assert.equal(start.mode, 'fly')
  assert.equal(start.agl, 497)
  await press('.lighting input[value=golden]')
  await shot('same-1917')
  for (const label of ['1930', '1948', spring.label]) {
    await press('#timeline button:text-is("' + label + '")')
    await waitForEra(page, label)
    assert.deepEqual(await pose(), start)
    assert.ok(await page.locator('.lighting input[value=golden]').isChecked())
    if (label !== spring.label) await shot('same-' + label)
  }

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const fade = await page.locator('#timeline button:text-is("1930")').evaluate(button => {
    button.click()
    const overlay = document.querySelector('#era-fade')
    const animation = overlay.getAnimations()[0]
    const pixel = overlay.getContext('2d').getImageData(overlay.width / 2, overlay.height / 2, 1, 1).data
    return { duration: animation.effect.getTiming().duration, alpha: pixel[3], pointer: getComputedStyle(overlay).pointerEvents }
  })
  assert.deepEqual(fade, { duration: 250, alpha: 255, pointer: 'none' })
  await page.locator('#era-fade').waitFor({ state: 'detached' })
  assert.deepEqual(await pose(), start)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await press('#timeline button:text-is("Spring 1917")')
  await waitForEra(page, spring.label)
  await press('#open-map')
  const menu = await page.locator('#menu').elementHandle()
  const years = page.locator('#atlas [data-year]')
  assert.equal(await page.locator('#atlas input[type=range]').count(), 0)
  assert.deepEqual(await years.allTextContents(), ['Spring 1917', '1930', '1948'])
  const mapImage = () => page.locator('#plan canvas').evaluate(canvas => canvas.toDataURL())
  const from = await mapImage()
  await press('#era-ticks [data-year="1930"]')
  await waitForEra(page, '1930')
  assert.notEqual(await mapImage(), from)
  assert.equal(await page.locator('#atlas [aria-pressed=true][aria-current=date]').innerText(), '1930')
  await page.locator('#era-ticks [data-year="1930"]').press('ArrowRight')
  await waitForEra(page, '1948')
  assert.ok(await menu.evaluate(el => el.open && el === document.querySelector('#menu')))
  assert.deepEqual(await pose(), start)
  await press('#menu .language')
  await shot('map-1948-he')
  await press('#map-evolution')
  assert.equal(await page.locator('#map-legend span:visible').count(), 4)
  for (const lang of ['he', 'en']) {
    if (lang === 'en') await press('#menu .language')
    assert.equal(await page.locator('#view-changes').innerText(), lang === 'he' ? 'הצג שינויים בתלת־ממד' : 'View changes in 3D')
    await shot('map-changes-' + lang)
    await press('#map-stories [data-story=fort]')
    assert.ok(await page.locator('#map-story').isVisible())
    await shot('map-story-' + lang)
    await press('#map-story button')
  }
  const bytes = await page.evaluate(() => window.geometryBytes())
  await press('#view-changes')
  assert.ok(await page.locator('#menu').isHidden())
  await press('.lighting input[value=day]')
  if (mobile) await press('#language')
  await frame()
  assert.ok(await page.evaluate(() => window.geometryBytes()) > bytes, 'Footprints uploaded to WebGL')
  assert.ok(await page.locator('#air-legend').isVisible())
  assert.equal(await page.locator('#exit-changes').innerText(), mobile ? 'יציאה משינויים' : 'Exit changes')
  await shot('air-changes')
  await press('#air-pins button:visible >> nth=0')
  await shot('air-story')
  await press('#air-story button')
  await press('#timeline button:text-is("1930")')
  await waitForEra(page, '1930')
  assert.ok(await page.locator('#air-legend').isVisible())
  await press('#exit-changes')
  await frame()
  assert.ok(await page.locator('#exit-changes').isHidden())
  assert.ok(await page.locator('#air-legend').isHidden())
  assert.ok(await page.locator('#air-labels span:visible').count() > 0)
  await shot('landmarks')
  await press('#walk')
  await press('#open-map')
  await press('#map-evolution')
  await press('#view-changes')
  await frame()
  assert.equal((await pose()).mode, 'fly')
  assert.ok(await page.locator('#air-legend').isVisible())
  await press('#photos')
  assert.ok(await page.locator('#aerial').isHidden())
  assert.ok(await page.locator('#exit-changes').isHidden())
  await press('#restore')
  await frame()
  assert.ok(await page.locator('#air-legend').isHidden())
  await press('#open-map')
  await press('#list [data-place=khan]')
  await press('.lighting input[value=night]')
  await shot('khan-night')
  await press('#ride')
  const turbo = page.locator('#turbo')
  const toggleTurbo = () => mobile ? turbo.tap() : page.keyboard.press('t')
  await toggleTurbo()
  assert.equal(await turbo.getAttribute('aria-pressed'), 'true')
  await frame()
  const ride = await pose()
  await press('#timeline button:text-is("1948")')
  await waitForEra(page, '1948')
  assert.deepEqual(await pose(), ride)
  assert.equal(await turbo.getAttribute('aria-pressed'), 'true', 'Switching eras preserves Turbo')
  await toggleTurbo()
  assert.equal(await turbo.getAttribute('aria-pressed'), 'false', 'The next toggle turns Turbo off')
  await toggleTurbo()
  assert.ok(await page.locator('.lighting input[value=night]').isChecked())
  await press('#walk')
  assert.equal(await turbo.getAttribute('aria-pressed'), 'false', 'Dismounting ends Turbo')
  await press('#open-map')
  await press('#list [data-place=tegart]')
  await shot('tegart-night')
  await press('#open-map')
  await press('#map-evolution')
  await press('#view-changes')
  await page.locator('#air-legend').waitFor()
  await press('#tour-start')
  await page.locator('#tour').waitFor()
  assert.ok(await page.locator('#exit-changes').evaluate(button => button.hidden))
  await press('#tour-exit')
  assert.ok(await page.locator('#exit-changes').isHidden())
  await press('.lighting input[value=day]')
  await press('#open-map')
  await press('#list [data-place=market]')
  await press('#ride')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await rideThroughEras(page, mobile)
  await shot('turbo-across-eras')
  assert.equal(await page.evaluate(() => window.flashed), false)
  console.log(viewport, 'Passed tour, pose, lighting, map previews, story pins, aerial overlays and continuous Turbo riding')
  await page.close()
}

async function rideThroughEras(page, mobile) {
  const position = () => page.locator('#scene').evaluate(el => JSON.parse(el.dataset.view))
  const advance = async metres => {
    const [x, , z] = await position()
    await page.waitForFunction(([x, z, metres]) => {
      const [a, , b] = JSON.parse(document.querySelector('#scene').dataset.view)
      return Math.hypot(a - x, b - z) > metres
    }, [x, z, metres], { timeout: 5000 })
  }
  await page.evaluate(() => {
    window.fades = []
    new MutationObserver(() => {
      const fade = document.querySelector('#era-fade')?.getAnimations()[0]
      if (fade) window.fades.push(fade.effect.getTiming().duration)
    }).observe(document.querySelector('#timeline'), { childList: true })
  })

  const cdp = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const center = async (selector, id) => {
    const { x, y, width, height } = await page.locator(selector).boundingBox()
    return { x: x + width / 2, y: y + height / 2, id }
  }
  const pad = mobile && await center('#stick', 1)
  async function secondFinger(selector) {
    const tap = await center(selector, 2)
    await touch('touchStart', pad, tap)
    await touch('touchEnd', tap)
  }
  if (mobile) {
    await touch('touchStart', pad)
    pad.y -= 45
    await touch('touchMove', pad)
    await secondFinger('#turbo')
  } else {
    await page.keyboard.press('t')
    await page.keyboard.down('Shift')
    await page.keyboard.down('w')
  }
  await advance(mobile ? 11 : 26)
  for (const year of ['1930', '1948']) {
    const selector = '#timeline button:text-is("' + year + '")'
    if (mobile) await secondFinger(selector)
    else await page.locator(selector).click()
    await waitForEra(page, year)
    assert.equal(await page.locator('#turbo').getAttribute('aria-pressed'), 'true')
    await advance(5)
  }
  if (mobile) await touch('touchEnd')
  else {
    await page.keyboard.up('w')
    await page.keyboard.up('Shift')
  }
  const fades = await page.evaluate(() => window.fades)
  assert.equal(fades.length, 2)
  for (const ms of fades) assert.ok(ms > 0 && ms < (mobile ? 150 : 90), 'Turbo fade in ms: ' + ms)
  await page.locator('#era-fade').waitFor({ state: 'detached' })
  await page.waitForTimeout(1200)
  const [x, , z] = await position()
  await page.waitForTimeout(250)
  const [a, , b] = await position()
  assert.ok(Math.hypot(a - x, b - z) < .1, 'Releasing the held control stops the horse')
}
