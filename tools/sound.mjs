import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

function measure() {
  const panners = []
  function meter(node) {
    const analyser = node.context.createAnalyser()
    const samples = new Float32Array(analyser.fftSize)
    connect.call(node, analyser)
    return () => {
      analyser.getFloatTimeDomainData(samples)
      return Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length)
    }
  }
  const connect = AudioNode.prototype.connect
  AudioNode.prototype.connect = function (target, ...args) {
    if (target === this.context.destination) window.level = meter(this)
    if (this instanceof PannerNode) panners.push({ node: this, level: meter(this) })
    return connect.call(this, target, ...args)
  }
  window.sources = () => panners.map(({ node, level }) => ({
    x: node.positionX.value, z: node.positionZ.value, level: level(),
  }))
  window.atView = () => {
    const [x, y, z] = JSON.parse(document.querySelector('#scene').dataset.view)
    const listener = window.audio.listener
    return Math.hypot(x - listener.positionX.value, y - listener.positionY.value, z - listener.positionZ.value) < 0.01
  }
  window.AudioContext = class extends AudioContext {
    constructor(options) {
      super(options)
      window.audio = this
    }
  }
}

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({
    hasTouch: true, isMobile: true, reducedMotion: 'reduce', viewport: { width: 390, height: 844 },
  })
  const errors = []
  const recordings = []
  page.on('request', request => {
    const path = new URL(request.url()).pathname
    if (path.startsWith('/sounds/')) recordings.push(path.slice('/sounds/'.length))
  })
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(measure)
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#scene[data-view]')
  const help = page.locator('#help')
  const toggle = page.getByRole('checkbox', { name: /town sounds/ })
  const tap = selector => page.locator(selector).tap()
  async function visit(name) {
    await tap('#open-map')
    await page.locator('#list').getByRole('button', { name }).tap()
    await page.waitForFunction(name => document.querySelector('#near').textContent === name, name)
  }

  await visit('Railway station')
  await help.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  assert.ok(await toggle.evaluate(node => document.activeElement === node && !node.checked))
  assert.equal(await page.evaluate(() => window.audio), undefined)
  assert.deepEqual(recordings, [])
  await page.keyboard.press('Space')
  await page.waitForFunction(() => audio.currentTime > 0.3 && atView())
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => level() > 0.001, null, { timeout: 8000 })
  await page.waitForFunction(() => level() === 0, null, { timeout: 8000 })

  await visit('Railway bridge')
  await tap('#open-map')
  await tap('#follow')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const engine = await (await page.waitForFunction(() => atView() && sources().find(s => s.level > 0.001))).jsonValue()
  await page.waitForFunction(({ x, z }) => sources().some(s =>
    s.level > 0.001 && Math.hypot(s.x - x, s.z - z) > 3), engine)
  await tap('#unfollow')
  await page.emulateMedia({ reducedMotion: 'reduce' })

  await visit('Civic garden')
  await page.waitForFunction(() => atView() && sources().some(s =>
    s.level > 0.0005 && Math.hypot(s.x - audio.listener.positionX.value, s.z - audio.listener.positionZ.value) < 40))
  await page.waitForFunction(() => {
    if (level() > 0.00001) window.quietSince = undefined
    else window.quietSince ??= audio.currentTime
    return audio.state === 'running' && audio.currentTime - window.quietSince > 1
  }, null, { timeout: 12000 })
  await visit('Market street')
  await page.waitForFunction(() => atView() && sources().some(s => s.level > 0.001 &&
    Math.hypot(s.x - audio.listener.positionX.value, s.z - audio.listener.positionZ.value) < 15))

  await tap('#photos')
  await page.waitForFunction(() => atView())
  await tap('#prev')
  await page.waitForFunction(() => audio.state === 'suspended')
  await tap('#restore')
  await page.waitForFunction(() => audio.state === 'running' && atView())

  await visit('Wells')
  await page.waitForFunction(() => level() === 0 && audio.state === 'running')
  await tap('#ride')
  await page.keyboard.down('w')
  await page.waitForFunction(() => level() > 0.001 && atView())
  await page.keyboard.up('w')
  await page.waitForFunction(() => level() === 0)
  await tap('#walk')
  const start = await page.evaluate(() => audio.listener.positionZ.value)
  await page.keyboard.down('w')
  await page.waitForFunction(z => atView() && level() === 0 && Math.abs(audio.listener.positionZ.value - z) > 0.3, start)
  await page.keyboard.up('w')

  async function simulateVisibility(hidden) {
    await page.evaluate(hidden => {
      Object.defineProperty(document, 'hidden', { value: hidden, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
    }, hidden)
  }
  await simulateVisibility(true)
  await page.waitForFunction(() => audio.state === 'suspended')
  await simulateVisibility(false)
  await page.waitForFunction(() => audio.state === 'running')
  await help.tap()
  await toggle.tap()
  await page.waitForFunction(() => audio.state === 'suspended')
  assert.ok(!(await toggle.isChecked()))
  await page.keyboard.press('Escape')
  const speaker = page.getByRole('button', { name: 'Town sounds' })
  assert.equal(await speaker.getAttribute('aria-pressed'), 'false')
  await speaker.tap()
  await page.waitForFunction(() => audio.state === 'running')
  assert.equal(await speaker.getAttribute('aria-pressed'), 'true')
  await speaker.tap()
  await page.waitForFunction(() => audio.state === 'suspended')
  assert.deepEqual(recordings.sort(), ['garden.mp3', 'hooves.mp3', 'market.mp3', 'steam.mp3', 'whistle.mp3'])

  await page.route('**/sounds/garden.mp3', route => route.fulfill({
    contentType: 'audio/mpeg', body: 'invalid audio',
  }), { times: 1 })
  await page.reload()
  await page.waitForSelector('#scene[data-view]')
  await visit('Civic garden')
  const failed = page.waitForEvent('console', m => m.type() === 'warning' && m.text().includes('garden'))
  await speaker.tap()
  await failed
  await speaker.tap()
  await page.waitForFunction(() => audio.state === 'suspended')
  await speaker.tap()
  await page.waitForFunction(() => atView() && sources().some(s =>
    s.level > 0.0005 && Math.hypot(s.x - audio.listener.positionX.value, s.z - audio.listener.positionZ.value) < 40))
  assert.deepEqual(errors, [])
  console.log('390 × 844 touch, opt-in, station whistle, moving train, garden, market, photos, Ride, mute and retry passed')
} finally {
  await browser.close()
  await server.close()
}
