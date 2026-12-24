import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const riding = ['hooves.mp3', 'trot.mp3', 'canter.mp3', 'gallop.mp3', 'turbo.mp3', 'breath.mp3', 'snort.mp3', 'crunch.mp3']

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
      if (window.audio) throw Error('Created a second audio context')
      window.audio = this
    }
  }
}

async function startExploring(page, url, mobile, recordings) {
  await page.addInitScript(measure)
  await page.goto(url)
  await page.waitForSelector('#scene[data-view]')
  const press = selector => mobile ? page.locator(selector).tap() : page.locator(selector).click()
  const speaker = page.locator('#speaker')
  assert.equal(await speaker.getAttribute('aria-pressed'), 'true')
  assert.ok(await page.locator('#sound').isChecked())
  assert.equal(await page.evaluate(() => window.audio), undefined)
  assert.deepEqual(recordings, [])
  if (mobile) await press('#start-exploring')
  else await page.locator('#start-exploring').press('Enter')
  await page.waitForFunction(() => window.audio?.state === 'running' && atView())
  assert.ok(await speaker.isVisible())
  assert.equal(await page.evaluate(() => localStorage.getItem('br7-sound')), null)
  async function visit(id) {
    await press('#open-map')
    const selector = '#list [data-place="' + id + '"]'
    const name = await page.locator(selector + ' strong').textContent()
    await press(selector)
    await page.waitForFunction(name => document.querySelector('#near').textContent === name, name)
  }
  return { press, visit, speaker }
}

async function checkMandate(browser, url, mobile, era) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }
  const page = await browser.newPage({ viewport, hasTouch: mobile, isMobile: mobile, reducedMotion: 'reduce' })
  const errors = [], recordings = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('request', request => {
    const path = new URL(request.url()).pathname
    if (path.startsWith('/sounds/')) recordings.push(path.slice('/sounds/'.length))
  })
  const { press, visit } = await startExploring(page, url + '?era=' + era, mobile, recordings)
  await press('#help')
  assert.ok(await page.locator('#sound').isEnabled())
  assert.ok(await page.locator('#sound-option').isVisible())
  assert.ok(await page.locator('#train-help').isHidden())
  assert.ok(await page.locator('#sound').isChecked())
  await press('#sources-tab')
  assert.ok(await page.locator('#about [data-era="' + era + '"]').isVisible())
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => sources().some(source => source.level > 0.0005 &&
    Math.hypot(source.x + 377.108, source.z - 188.6575) < 0.02), null, { timeout: 10000 })
  await page.waitForFunction(() => {
    if (level() > 0.00001) window.quietSince = undefined
    else window.quietSince ??= audio.currentTime
    return audio.state === 'running' && audio.currentTime - window.quietSince > 1
  }, null, { timeout: 12000 })

  await visit('main')
  await page.waitForFunction(() => atView())
  await page.keyboard.down('w')
  try {
    await page.waitForFunction(() => atView() && sources().some(source => source.x > -360 && source.x < -230 && source.level > 0.001), null, { timeout: 30000 })
  } finally {
    await page.keyboard.up('w')
  }
  for (const id of ['khan', 'market-yard']) {
    await visit(id)
    await page.waitForFunction(() => atView() && sources().some(source => source.level > 0.001 &&
      Math.hypot(source.x - audio.listener.positionX.value, source.z - audio.listener.positionZ.value) < 40))
  }
  if (era === '1948') {
    await visit('square')
    await page.waitForFunction(() => atView() && sources().some(source => source.level > 0.001 &&
      Math.hypot(source.x - 84, source.z - 350) < 25))
  }
  await press('#photos')
  await page.waitForFunction(() => audio.state === 'running' && atView())
  await press('#restore')
  await page.waitForFunction(() => audio.state === 'running' && atView())
  await visit('station')
  await page.waitForFunction(() => atView() && audio.state === 'running' && level() === 0)
  await press('#open-map')
  for (const selector of ['#follow', '#train-pin', '#mini-train']) assert.ok(await page.locator(selector).isHidden())
  await press('#menu form button')

  await visit('well')
  await page.waitForFunction(() => atView() && level() === 0)
  await press('#ride')
  await page.keyboard.down('w')
  await page.waitForFunction(() => atView() && sources().some(source => source.level > 0.001 &&
    Math.hypot(source.x - audio.listener.positionX.value, source.z - audio.listener.positionZ.value) < 0.1))
  await page.keyboard.up('w')
  await page.waitForFunction(() => level() === 0)
  await press('#walk')
  const start = await page.evaluate(() => audio.listener.positionZ.value)
  await page.keyboard.down('w')
  await page.waitForFunction(z => atView() && level() === 0 && Math.abs(audio.listener.positionZ.value - z) > 0.3, start)
  await page.keyboard.up('w')
  await visit('market-yard')
  await page.waitForFunction(() => atView() && level() > 0.001)
  await press('#speaker')
  await page.waitForFunction(() => audio.state === 'suspended')
  assert.equal(await page.locator('#speaker').getAttribute('aria-pressed'), 'false')
  await press('#speaker')
  await page.waitForFunction(() => audio.state === 'running' && level() > 0.001)
  assert.equal(await page.locator('#speaker').getAttribute('aria-pressed'), 'true')
  assert.deepEqual(recordings.sort(), [...riding, 'garden.mp3', 'market.mp3'].sort())
  const evidence = process.env.BR7_OUTPUT
  if (evidence) {
    await mkdir(evidence, { recursive: true })
    await page.screenshot({ path: evidence + '/' + era + '-sound-' + viewport.width + '.png' })
  }
  assert.deepEqual(errors, [])
  const markets = era === '1948' ? 'khan and market square' : 'khan'
  console.log(viewport, era, 'first gesture, garden quiet gaps, Main Street,', markets,
    'photos, silent station, Ride, walking and mute passed without train recordings or controls')
  await page.close()
}

async function checkSpring(browser, url) {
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
  const { press: tap, visit, speaker } = await startExploring(page, url, true, recordings)
  const help = page.locator('#help')
  const toggle = page.locator('#sound')

  await visit('station')
  await help.focus()
  await page.keyboard.press('Enter')
  assert.ok(await toggle.isChecked())
  await toggle.press('Space')
  await page.waitForFunction(() => audio.state === 'suspended')
  await toggle.press('Space')
  await page.waitForFunction(() => audio.currentTime > 0.3 && atView())
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => level() > 0.001, null, { timeout: 8000 })
  await page.waitForFunction(() => level() === 0, null, { timeout: 8000 })

  await visit('bridge')
  await tap('#open-map')
  await tap('#follow')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const engine = await (await page.waitForFunction(() => atView() && sources().find(s => s.level > 0.001))).jsonValue()
  await page.waitForFunction(({ x, z }) => sources().some(s =>
    s.level > 0.001 && Math.hypot(s.x - x, s.z - z) > 3), engine)
  await tap('#unfollow')
  await page.emulateMedia({ reducedMotion: 'reduce' })

  await visit('garden')
  await page.waitForFunction(() => atView() && sources().some(s =>
    s.level > 0.0005 && Math.hypot(s.x - audio.listener.positionX.value, s.z - audio.listener.positionZ.value) < 40))
  await page.waitForFunction(() => {
    if (level() > 0.00001) window.quietSince = undefined
    else window.quietSince ??= audio.currentTime
    return audio.state === 'running' && audio.currentTime - window.quietSince > 1
  }, null, { timeout: 12000 })
  await visit('market')
  await page.waitForFunction(() => atView() && sources().some(s => s.level > 0.001 &&
    Math.hypot(s.x - audio.listener.positionX.value, s.z - audio.listener.positionZ.value) < 15))

  await tap('#photos')
  await page.waitForFunction(() => atView())
  await tap('#prev')
  await page.waitForFunction(() => audio.state === 'suspended')
  await tap('#restore')
  await page.waitForFunction(() => audio.state === 'running' && atView())

  await visit('well')
  await page.waitForFunction(() => level() === 0 && audio.state === 'running')
  await tap('#ride')
  await page.keyboard.down('s')
  await page.keyboard.down('Shift')
  const sprintSource = async () => {
    await page.waitForTimeout(1300)
    return (await page.waitForFunction(() => {
      const index = sources().findIndex(s => s.level > 0.015 &&
        Math.hypot(s.x - audio.listener.positionX.value, s.z - audio.listener.positionZ.value) < 0.1)
      return atView() && index >= 0 && index + 1
    }, null, { timeout: 5000 })).jsonValue()
  }
  const ordinary = await sprintSource()
  await tap('#turbo')
  assert.notEqual(await sprintSource(), ordinary, 'Turbo sprint has its own audible hoofbeats')
  await page.keyboard.up('Shift')
  await page.keyboard.up('s')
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
  assert.equal(await speaker.getAttribute('aria-pressed'), 'false')
  assert.equal(await page.evaluate(() => localStorage.getItem('br7-sound')), '0')
  await speaker.tap()
  await page.waitForFunction(() => audio.state === 'running')
  assert.equal(await speaker.getAttribute('aria-pressed'), 'true')
  assert.equal(await page.evaluate(() => localStorage.getItem('br7-sound')), '1')
  await speaker.tap()
  await page.waitForFunction(() => audio.state === 'suspended')
  assert.deepEqual(recordings.sort(), [...riding, 'garden.mp3', 'market.mp3', 'steam.mp3', 'whistle.mp3'].sort())
  for (const year of ['1930', '1948', '1917']) {
    await page.locator('#timeline button').filter({ hasText: year }).tap()
    await page.locator('#timeline [aria-current=date]').filter({ hasText: year }).waitFor()
    assert.equal(await speaker.getAttribute('aria-pressed'), 'false')
    assert.ok(!(await toggle.isChecked()))
    assert.equal(await page.evaluate(() => audio.state), 'suspended')
  }

  await page.route('**/sounds/garden.mp3', route => route.fulfill({
    contentType: 'audio/mpeg', body: 'invalid audio',
  }), { times: 1 })
  await page.reload()
  await page.waitForSelector('#scene[data-view]')
  await visit('garden')
  assert.equal(await speaker.getAttribute('aria-pressed'), 'false')
  assert.equal(await page.evaluate(() => window.audio), undefined)
  const failed = page.waitForEvent('console', m => m.type() === 'warning' && m.text().includes('garden'))
  await speaker.tap()
  await failed
  await speaker.tap()
  await page.waitForFunction(() => audio.state === 'suspended')
  await speaker.tap()
  await page.waitForFunction(() => atView() && sources().some(s =>
    s.level > 0.0005 && Math.hypot(s.x - audio.listener.positionX.value, s.z - audio.listener.positionZ.value) < 40))
  assert.deepEqual(errors, [])
  console.log('390 × 844 touch, first gesture, station whistle, moving train, garden, market, photos, Ride, persistent mute and retry passed')
  await page.close()
}

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  if (!process.argv.includes('--mandate')) await checkSpring(browser, server.resolvedUrls.local[0])
  for (const era of ['1930', '1948'])
    for (const mobile of [false, true]) await checkMandate(browser, server.resolvedUrls.local[0], mobile, era)
} finally {
  await browser.close()
  await server.close()
}
