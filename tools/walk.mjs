import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { civicGarden } from '../src/garden.ts'

const args = process.argv.slice(2)
const mandate = args.includes('--mandate')
const late = args.includes('--1948')
const edges = args.includes('--edges')
const town = args.includes('--town')
const [outDir = 'dist', out = late ? 'output/4b2-final/walk' : mandate ? 'output/mandate' : town ? 'output/town' : edges ? 'output/edges' : 'output/walk'] = args.filter(a => !a.startsWith('--'))
const viewport = { width: 1280, height: 800 }
const khan = [
  ['frontage', 54.18, 306.13, 24.71, 279.69, 0.05],
  ['arch', 36.62, 290.37, 24.71, 279.69, 0.12],
  ['shelter', 24.71, 279.69, 20, 276, 0.21],
  ['posts', 22.04, 282.67, 19.64, 294.54],
  ['yard', 19.64, 294.54, 25.24, 276.82, 0.04],
  ['return-posts', 22.04, 282.67, 24.71, 279.69],
  ['canopy', 24.71, 279.69, 54.18, 306.13, 0.02],
  ['outside', 45.55, 298.38, 24.71, 279.69, 0.05],
]

function lateMandate(world) {
  const garden = civicGarden(world)
  const { at: [x, z], bearing, depth } = world.config.tegart
  const c = Math.cos(bearing), s = Math.sin(bearing)
  const fort = (u, v) => [x + u * c - v * s, z + u * s + v * c]
  const front = -depth / 2
  assert.deepEqual(garden.gates, [[0, -22], [26, 0]])
  return [
    ['garden', [
      ['garden-north-gate', ...garden.point(0, -27), garden.x, garden.z, 0.035],
      ['memorial', ...garden.point(0, -9), garden.x, garden.z, 0.04],
      ['platform', ...garden.point(5, -5), garden.x, garden.z, 0.07],
      ['garden-path', ...garden.point(9, 0), ...garden.point(26, 0)],
      ['garden-east-gate', ...garden.point(30, 0), garden.x, garden.z, 0.035],
      ['garden-return', ...garden.point(10, 0), garden.x, garden.z, 0.04],
    ]],
    ['tegart', [
      ['tegart-approach', ...fort(0, front - 12), x, z, 0.18],
      ['tegart-west', ...fort(-20, front - 7), ...fort(10, front), 0.18],
      ['tegart-bastion', ...fort(18, front - 7), ...fort(19, front), 0.36],
      ['tegart-gate', ...fort(0, front - 7), x, z, 0.23],
      ['tegart-court', ...fort(0, -9), ...fort(-21, 22), 0.15],
      ['tegart-exit', ...fort(0, front - 12), x, z, 0.12],
    ]],
    ['khan', khan],
  ]
}

const stops = mandate ? khan : town ? [
  ['arrival', -337.2, 274.1, -276, 331],
  ['corner', -275.22, 331.29, -266, 311, 0.05],
  ['gate', -308.27, 360.65, -320.63, 349.24, 0.11],
  ['yard', -320.63, 349.24, -328, 342, 0.07],
  ['exit', -308.27, 360.65, -275, 331],
  ['return', -275.22, 331.29, -226, 377],
  ['arches', -240, 363.7, -236, 345, 0.09],
  ['market', -225.99, 376.62, -337, 274, 0.03],
  ['houses', -177.66, 421.13, -208, 414, 0.1],
  ['tiles', -131.66, 373.11, -123, 407, 0.07],
  ['upper-floor', -85.22, 422.19, -75, 457, 0.1],
] : edges ? [
  ['approach', -360.36, 164.63, -364.2, 174.7],
  ['post', -364.2, 174.7, -377, 189],
  ['inside', -371.66, 182.78, -377, 189],
  ['rim', -377.085, 188.66, -377, 189],
  ['pass', -378, 193, -377, 189],
  ['west-path', -382, 193, -396, 171],
  ['west-inside', -394.3, 174.9, -399.44, 170.12],
  ['west-exit', -399.44, 170.12, -395.75, 171.44],
  ['west-outside', -397.36, 167.86, -392.21, 172.61],
  ['west-return', -392.21, 172.61, -377, 189],
] : [
  ['landing', -374.93, 135.48, -379.43, 99.58, 0.17],
  ['gate', -376, 115, -377, 107, 0.16],
  ['turn', -376, 115, -396, 171],
  ['crossing', -390, 150, -396, 171],
  ['entrance', -399.2, 168.3, -377, 189],
  ['garden', -386.5, 180, -377, 189, 0.11],
  ['basin', -380.9, 185.2, -377, 189, 0.18],
  ['arc', -381.9, 189, -377, 189, 0.15],
  ['exit', -380.6, 192.4, -401, 215],
  ['verge', -396, 209.3, -428, 186, 0.06],
  ['palace', -409.81, 202.01, -428, 186, 0.12],
  ['corner', -410.38, 187.88, -428, 186, 0.12],
  ['arcade', -413.72, 175.27, -428, 186, 0.16],
  ['market-turn', -413.72, 175.27, -410, 202],
  ['return', -410.38, 187.88, -410, 202],
  ['street', -409.81, 202.01, -360, 253],
  ['avenue', -399, 217, -355, 244],
  ['junction', -376, 238, -357, 242],
  ['shops', -365, 245, -354, 239],
  ['cloth', -359.6, 244.8, -354, 239, -0.14],
]
const routes = late
  ? lateMandate(JSON.parse(await readFile(outDir + '/eras/1948/world.json', 'utf8')))
  : [[mandate ? 'khan' : town ? 'market' : null, stops]]
await mkdir(out, { recursive: true })
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('response', r => { if (!r.ok() && r.status() !== 304) errors.push(r.url()) })
  await page.addInitScript(() => {
    let time
    let frames = []
    window.requestAnimationFrame = callback => frames.push(callback)
    window.advance = (duration) => {
      time ??= performance.now()
      while (duration > 0) {
        const dt = Math.min(duration, 50)
        time += dt
        duration -= dt
        const queue = frames
        frames = []
        for (const frame of queue) frame(time)
      }
      return frames.length
    }
  })
  await page.goto(server.resolvedUrls.local[0] + (late ? '?era=1948' : mandate ? '?era=1930' : ''))
  await page.waitForFunction(() => document.querySelector('#loading').hidden, null, { polling: 100 })
  await page.evaluate(() => window.advance(150))
  if (!town && !edges && !mandate && !late) {
    const ride = await page.evaluate(() => {
      const view = () => JSON.parse(document.querySelector('#scene').dataset.view)
      const start = view()
      document.querySelector('#ride').click()
      window.advance(250)
      const mounted = view()
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }))
      window.advance(2000)
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }))
      window.advance(900)
      const along = view()
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyS' }))
      window.advance(2000)
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyS' }))
      window.advance(900)
      document.querySelector('#walk').click()
      window.advance(250)
      return { start, mounted, along, end: view() }
    })
    assert.equal(ride.mounted[5], 2.25)
    assert.equal(ride.along[5], 2.25)
    assert.ok(Math.abs(Math.hypot(ride.along[0] - ride.start[0], ride.along[2] - ride.start[2]) - 10.25) < 0.02)
    assert.deepEqual(ride.end, ride.start, 'Dismount at the same walking height and position')
  }
  const captures = []
  for (const [place, route] of routes) {
    if (place) {
      await page.locator('#open-map').click()
      await page.evaluate(() => {
        window.closedMap = new Promise(resolve =>
          document.querySelector('#menu').addEventListener('close', resolve, { once: true }))
      })
      await page.locator('#list button[data-place="' + place + '"]').click()
      await page.evaluate(async () => {
        await window.closedMap
        window.advance(150)
      })
    }
    for (const stop of route) await walk(place, stop)
  }

  async function walk(place, [name, x, z, lookX, lookZ, pitch = -0.045]) {
    const result = await page.evaluate(({ x, z, lookX, lookZ, pitch, town }) => {
      const canvas = document.querySelector('#scene')
      const view = () => JSON.parse(canvas.dataset.view)
      const samples = []
      function hold(code, ms) {
        window.dispatchEvent(new KeyboardEvent('keydown', { code }))
        while (ms > 0) {
          const dt = Math.min(ms, 100)
          window.advance(dt)
          samples.push(view())
          ms -= dt
        }
        window.dispatchEvent(new KeyboardEvent('keyup', { code }))
        window.advance(900)
      }
      function face(a, b) {
        const [u, , v, yaw] = view()
        const delta = Math.atan2(u - a, v - b) - yaw
        const turn = Math.atan2(Math.sin(delta), Math.cos(delta))
        hold(turn < 0 ? 'ArrowRight' : 'ArrowLeft', Math.abs(turn) * 1000 / 1.68)
      }
      const [u, , v] = view()
      const distance = Math.hypot(x - u, z - v)
      if (distance > 0.05) {
        face(x, z)
        if (town) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft' }))
        hold('KeyW', distance * 1000 / (town ? 6.1 : 2.05))
        if (town) window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ShiftLeft' }))
      }
      face(lookX, lookZ)
      const tilt = pitch - view()[4]
      hold(tilt < 0 ? 'ArrowDown' : 'ArrowUp', Math.abs(tilt) * 1000 / 1.35)
      return { pose: view(), near: document.querySelector('#near').textContent, samples }
    }, { x, z, lookX, lookZ, pitch, town })
    const { pose, near, samples } = result
    if (place === 'khan') assert.equal(near, 'Market khan')
    console.log(name, near, pose.join(' '))
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 94 })
    assert.ok(samples.length && samples.every(p => p[5] === 1.68), 'Left walking height')
    captures.push({ name, ...result })
    const radius = ([a, , b]) => Math.hypot(a + 377.085, b - 188.66)
    assert.ok(samples.every(p => radius(p) >= (late ? 4.099 : 2.999)), 'Entered the garden monument')
    if (name === 'rim') assert.ok(radius(pose) < 3.12, 'Did not reach the rim')
    else if (name === 'pass') assert.ok(pose[2] > 191, 'Stuck against the rim')
    else if (name !== 'post') assert.ok(Math.hypot(pose[0] - x, pose[2] - z) < 0.25, 'Blocked before ' + name)
  }
  if (args.includes('--breeze')) {
    const still = () => page.screenshot({ clip: { x: 535, y: 290, width: 222, height: 335 } })
    const rest = await still()
    await page.evaluate(() => window.advance(1200))
    assert.ok(rest.equals(await still()), 'Cloth moved with reduced motion')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.evaluate(() => window.advance(1300))
    const gust = await still()
    assert.ok(!rest.equals(gust), 'Missing breeze at the counter')
    await page.evaluate(() => window.advance(2400))
    const lifted = await still()
    assert.ok(!rest.equals(lifted) && !gust.equals(lifted), 'Missing cloth inspection')
    await page.evaluate(() => window.advance(2800))
    assert.ok(rest.equals(await still()), 'Cloth did not settle')
    await writeFile(out + '/breeze.png', gust)
    await writeFile(out + '/lifted.png', lifted)
    await writeFile(out + '/rest.png', rest)
    await page.locator('#help').click()
    assert.equal(await page.evaluate(() => window.advance(1000)), 0, 'Help left an animation loop running')
    await page.keyboard.press('Escape')
    await page.locator('#open-map').click()
    await page.locator('#list').getByRole('button', { name: /^Railway station/ }).click()
    await page.waitForFunction(() => window.advance(50) > 0, null, { polling: 100 })
    await page.evaluate(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft' }))
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ShiftLeft' }))
      window.advance(100)
    })
    assert.equal(await page.locator('#near').textContent(), 'Railway station')
    const station = () => page.screenshot({ clip: { x: 300, y: 180, width: 700, height: 400 } })
    const arriving = await station()
    const pending = await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true })
      document.dispatchEvent(new Event('visibilitychange'))
      return window.advance(2000)
    })
    assert.equal(pending, 0, 'Hidden tab left an animation loop running')
    assert.ok(arriving.equals(await station()), 'Hidden train moved')
    await page.evaluate(() => {
      delete document.hidden
      document.dispatchEvent(new Event('visibilitychange'))
      window.advance(900)
    })
    assert.ok(!arriving.equals(await station()), 'Train did not resume')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const frozen = await station()
    await page.evaluate(() => window.advance(1700))
    assert.ok(frozen.equals(await station()), 'Changing motion preference did not freeze the train')
  }
  await writeFile(out + '/walk.json', JSON.stringify({ viewport, captures }))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
