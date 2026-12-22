import assert from 'node:assert/strict'
import { mkdir, readFile, readdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

import { modernStreet, nearby, destinations } from '../src/map.ts'

const cameras = JSON.parse(await readFile('data/cameras.json', 'utf8'))
const files = await readdir('dist', { recursive: true })
const publicPhotos = cameras.filter((c) => c.public).map((c) => 'photographs/' + c.image)
assert.equal(new Set(publicPhotos).size, 16)
const images = files.filter((file) => /\.(png|jpe?g|webp|avif)$/i.test(file)).map((file) => file.replaceAll('\\', '/'))
assert.deepEqual(images.sort(), ['preview.jpg', 'surface.png', 'landforms.png', ...publicPhotos].sort(), 'Research images stay local')
const world = JSON.parse(await readFile('dist/world.json', 'utf8'))
const locate = nearby(world)
const { streets } = JSON.parse(await readFile('data/streets.json', 'utf8'))
const nearbyStreets = destinations(world).map(({ at }) => modernStreet(streets, ...at)?.name)
assert.deepEqual(nearbyStreets.slice(0, 4), ['HaAtzmaut', 'HaAtzmaut', 'Keren Kayemet LeIsrael', 'HaAvot'])
assert.equal(modernStreet(streets, 1800, 1800), undefined)
for (const well of world.wells) assert.equal(locate(...well), 'Wells')
assert.equal(locate(-426, 191), 'Government palace')
const palace = destinations(world).find(place => place.name === 'Government palace')
assert.equal(locate(...palace.at), palace.name)
assert.equal(locate(-391.842, 153.64), 'Civic garden')
assert.equal(locate(-361.74, 169.03), 'Civic garden')
assert.equal(locate(-356.879, 167.267), 'Civic garden')
assert.equal(locate(-346.21, 217.15), 'Gabled house')
assert.equal(locate(-351.3, 160.4), 'Civic garden')
assert.equal(locate(-376.211, 228.287), 'Market street')
for (const point of world.roads.find((r) => r.id === 'market-road').points.slice(1))
  assert.equal(locate(...point), 'Market street')

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chrome' })
const issues = []
await mkdir('output/views', { recursive: true })
async function open(options) {
  const page = await browser.newPage(options)
  page.setDefaultTimeout(15000)
  page.on('pageerror', (e) => issues.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || /INVALID_OPERATION|Shader Error|CONTEXT_LOST/.test(m.text()))
      issues.push(m.text())
  })
  page.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) issues.push(r.url())
  })
  await page.goto(url)
  await page.waitForSelector('#scene[data-view]')
  return page
}

const view = async (page) => JSON.parse(await page.locator('#scene').getAttribute('data-view'))
const capture = (page, name) => page.screenshot({ path: 'output/views/' + name + '.jpg', quality: 93 })
async function waitFor(page, axis, value, epsilon = 0.08) {
  await page.waitForFunction(
    ([axis, value, epsilon]) =>
      Math.abs(JSON.parse(document.querySelector('#scene').dataset.view)[axis] - value) < epsilon,
    [axis, value, epsilon],
  )
}
const travel = async (page, code, ms) => {
  await page.keyboard.down(code)
  await page.waitForTimeout(ms)
  await page.keyboard.up(code)
  await page.waitForTimeout(350)
  return view(page)
}
const distance = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2])

try {
  const page = await open({ viewport: { width: 1440, height: 900 } })
  assert.ok((await view(page))[5] > 100, 'Opening aerial')
  await capture(page, 'approach')
  await waitFor(page, 4, destinations(world)[0].tilt, 0.0001)
  await waitFor(page, 5, 1.68, 0.015)
  const home = await view(page)
  assert.ok(home[4] > 0.16)
  await capture(page, 'mosque')
  await page.keyboard.press('h')
  await page.setViewportSize({ width: 1200, height: 630 })
  await page.waitForFunction(() => document.querySelector('#scene').width === 1200)
  await capture(page, 'preview')
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.keyboard.press('h')
  const walked = await travel(page, 'w', 920)
  assert.ok(distance(walked, home) > 0.7 && Math.abs(walked[5] - 1.68) < 0.03, 'Walk at eye height')
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  await page.waitForFunction((home) => {
    const [x, , z] = JSON.parse(document.querySelector('#scene').dataset.view)
    return Math.hypot(x - home[0], z - home[2]) >= 16
  }, home)
  await page.keyboard.up('w')
  await page.waitForTimeout(350)
  await capture(page, 'gate')
  const wall = await travel(page, 'w', 3200)
  await page.keyboard.up('Shift')
  assert.ok(distance(wall, home) > 20 && distance(wall, home) < 35, 'Stop at prayer hall')
  const turned = await travel(page, 'ArrowRight', 460)
  assert.ok(turned[3] < wall[3] - 0.14, 'Keyboard turn')
  await page.mouse.move(490, 324)
  await page.mouse.down()
  await page.mouse.move(710, 420, { steps: 7 })
  await page.mouse.up()
  await page.waitForTimeout(220)
  assert.ok((await view(page))[4] < turned[4] - 0.12, 'Drag to look')
  await page.keyboard.press('f')
  const high = await travel(page, 'e', 1450)
  assert.ok(high[5] > 12, 'Rise')
  await capture(page, 'flight')
  const ahead = await travel(page, 'w', 600)
  assert.ok(distance(high, ahead) > 5, 'Fly forward')
  assert.ok((await travel(page, 'q', 280))[1] < ahead[1] - 1, 'Descend')
  await page.locator('#walk').click()
  await waitFor(page, 5, 1.68)
  await page.locator('#help').click()
  assert.ok(await page.locator('#about').isVisible())
  await page.keyboard.press('Escape')
  for (const [i, name] of [
    'mosque',
    'garden',
    'market',
    'orchard',
    'station',
    'bridge',
    'well',
    'airfield',
    'residence',
    'palace',
    'palace-street',
    'fountain',
    'court',
    'overview',
  ].entries()) {
    await page.locator('#places').click()
    await page.locator('#list button').nth(i).click()
    await page.waitForTimeout(420)
    assert.ok((await view(page)).every(Number.isFinite))
    if (i < 4) assert.equal(await page.locator('#english').textContent(), nearbyStreets[i])
    if (i === 0) assert.equal(await page.locator('#hebrew').textContent(), 'העצמאות')
    if (name === 'overview') assert.ok(await page.locator('#today').isHidden())
    if (name === 'court') assert.equal((await view(page))[5], 17)
    if (['residence', 'palace', 'palace-street', 'fountain'].includes(name)) assert.ok(Math.abs((await view(page))[5] - 1.68) < 0.02)
    await capture(page, name)
  }
  const overview = await view(page)
  await page.locator('#photos').click()
  const source = page.locator('#archive')
  await source.evaluate((img) => img.decode())
  assert.equal(await page.locator('#count').textContent(), '1 / ' + publicPhotos.length)
  assert.deepEqual(await view(page), overview)
  assert.equal(await source.evaluate((img) => img.naturalWidth), 640)
  await capture(page, 'pair-mosque')
  const render = page.locator('#reproduction')
  const variance = await render.evaluate((canvas) => {
    const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
    const samples = []
    for (let i = 0; i < data.length; i += 404) samples.push(data[i])
    return Math.max(...samples) - Math.min(...samples)
  })
  assert.ok(variance > 90, 'Live photo view has detail')
  await page.locator('#next').press('Enter')
  assert.ok(await page.locator('#album').isVisible())
  assert.match(page.url(), /photo=residence/)
  await source.evaluate((img) => img.decode())
  await capture(page, 'pair-residence')
  for (const photo of cameras.filter(c => c.public).slice(2)) {
    await page.locator('#next').click()
    assert.equal(new URL(page.url()).searchParams.get('photo'), photo.id)
    const dimensions = await source.evaluate(async img => {
      await img.decode()
      return [img.naturalWidth, img.naturalHeight]
    })
    assert.deepEqual(dimensions, [photo.width, photo.height + photo.caption])
    assert.equal(await page.locator('#date').textContent(), photo.date + ' · Photograph')
    assert.equal(await page.locator('#credit').getAttribute('href'), photo.source)
    await source.waitFor({ state: 'visible' })
    await capture(page, 'pair-' + photo.id)
    if (photo.id === 'palace') {
      const transform = element => element.evaluate(el => el.style.transform)
      await page.locator('#larger').click()
      const centered = await transform(source)
      assert.match(centered, /scale\(2\)/)
      await page.keyboard.press('ArrowLeft')
      assert.notEqual(await transform(source), centered)
      assert.equal(await transform(source), await transform(render))
      await page.locator('#fit').click()
      assert.match(await transform(source), /scale\(1\)/)
    }
  }
  await page.locator('#next').click()
  assert.match(page.url(), /photo=mosque$/)
  await page.locator('#next').click()
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !location.search)
  assert.deepEqual(await view(page), overview)
  await page.locator('#photos').click()
  await page.locator('#explore').click()
  await waitFor(page, 0, cameras.find(c => c.id === 'residence').position[0])
  assert.equal(await page.locator('#fly').getAttribute('aria-pressed'), 'true')
  assert.ok(distance(await view(page), await travel(page, 'w', 580)) > 3)
  await page.keyboard.press('h')
  assert.ok(!(await page.locator('#places').isVisible()))
  await page.close()

  const mobile = await open({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const before = await view(mobile)
  assert.ok(Math.abs(before[5] - 1.68) < 0.02, 'Reduced motion skips descent')
  await capture(mobile, 'touch')
  await mobile.locator('#photos').tap()
  await mobile.locator('#archive').evaluate((img) => img.decode())
  await capture(mobile, 'touch-photos')
  await mobile.locator('#archive').tap()
  assert.equal(await mobile.locator('#fit').textContent(), '2×')
  await mobile.locator('#next').tap()
  assert.equal(await mobile.locator('#fit').textContent(), '1×')
  const portrait = cameras.filter(c => c.public).findIndex(c => c.id === 'portrait')
  for (let i = 0; i < publicPhotos.length + 1 - portrait; i++) await mobile.locator('#prev').tap()
  assert.equal(new URL(mobile.url()).searchParams.get('photo'), 'portrait')
  await mobile.locator('#archive').evaluate((img) => img.decode())
  const [original, reproduction] = await mobile.locator('.frame').evaluateAll(frames =>
    frames.map(frame => frame.getBoundingClientRect()))
  assert.equal(original.top, reproduction.top)
  assert.ok(reproduction.bottom < mobile.viewportSize().height)
  await capture(mobile, 'touch-portrait')
  await mobile.locator('form button').tap()
  assert.deepEqual(await view(mobile), before)
  assert.ok(await mobile.locator('#stick').isVisible())
  const cdp = await mobile.context().newCDPSession(mobile)
  const touch = (type, x, y) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  await touch('touchStart', 81, 760)
  await touch('touchMove', 81, 710)
  await mobile.waitForTimeout(850)
  await touch('touchEnd')
  assert.ok(distance(before, await view(mobile)) > 0.4, 'Touch pad movement')
  await mobile.locator('#fly').tap()
  const fingers = (touchPoints) => cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints })
  const rise = { x: 350, y: 747, id: 1 },
    pad = { x: 81, y: 760, id: 2 }
  await fingers([rise])
  await fingers([rise, pad])
  await mobile.waitForTimeout(220)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [pad] })
  await mobile.waitForTimeout(300)
  const climbing = await view(mobile)
  await mobile.waitForTimeout(500)
  assert.ok((await view(mobile))[1] > climbing[1] + 3, 'Keep climbing after pad release')
  await touch('touchEnd')
  await mobile.locator('#places').tap()
  await capture(mobile, 'touch-places')
  await mobile.locator('#list button').last().tap()
  await waitFor(mobile, 5, 497)
  assert.deepEqual(issues, [])
  console.log(
    'Passed descent, walking, collision, drag, turns, flight, landing, places, reduced motion and touch.',
  )
} finally {
  await browser.close()
  await server.close()
}
