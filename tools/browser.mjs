import assert from 'node:assert/strict'
import { mkdir, readFile, readdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { Euler, Matrix4, Vector3 } from 'three'

import { modernStreet, nearby, destinations } from '../src/map.ts'
import en from '../data/i18n/en.json' with { type: 'json' }
import he from '../data/i18n/he.json' with { type: 'json' }

const catalog = JSON.parse(await readFile('dist/eras/index.json', 'utf8'))
const available = catalog.filter(era => era.available)
assert.deepEqual(available.map(era => era.id), ['1917', '1930', '1948'])
assert.deepEqual(catalog.filter(era => era.available === false).map(era => era.id), ['today'])
const [spring] = available
const allCameras = JSON.parse(await readFile('data/cameras.json', 'utf8'))
assert.equal(allCameras.length, 33)

function checkCopy(world, copy, lang) {
  const { era, config: { atlas } } = world
  const script = lang === 'he' ? /\p{Script=Hebrew}/u : /[a-z]/i
  const sentences = new Intl.Segmenter(lang, { granularity: 'sentence' })
  function story(text) {
    assert.match(text, script)
    assert.ok([...sentences.segment(text)].length <= 2, text)
    assert.doesNotMatch(text, /approximate reconstruction|estimat(?:e|ed|es)|uncertain|inferred|cannot confirm|שחזור משוער|אין ודאות|לא ניתן לאמת|אינו ודאי/i)
  }
  for (const { id } of atlas.places) {
    const { name, pin, description } = copy.places[era][id]
    assert.match(name, script)
    assert.match(pin, script)
    story(description)
  }
  const labels = copy.labels[era]
  for (const [key, value] of Object.entries(atlas.labels))
    if (typeof value === 'string') assert.match(labels[key], script)
  for (const group of ['buildings', 'landmarks'])
    for (const id of Object.keys(atlas.labels[group])) assert.match(labels[group][id], script)
  if (world.config.tegart) assert.match(labels.tegart, script)
  for (const { id } of world.cameras) {
    const { title, date, note } = copy.photos[id]
    assert.match(title, script)
    assert.ok(date.trim())
    story(note)
  }
}

const expected = ['preview.jpg']
const worlds = []
for (const { id } of available) {
  const root = 'eras/' + id + '/'
  const world = JSON.parse(await readFile('dist/' + root + 'world.json', 'utf8'))
  assert.equal(world.era, id)
  assert.deepEqual(world.cameras, allCameras.filter(c => c.era === id && c.public))
  checkCopy(world, en, 'en')
  checkCopy(world, he, 'he')
  expected.push(root + 'surface.png', root + 'landforms.png',
    ...world.cameras.map(c => 'photographs/' + c.image),
    ...destinations(world).map(place => 'places/' + id + '/' + place.id + '.jpg'))
  worlds.push(world)
}
const [world, ...mandateTowns] = worlds
assert.deepEqual(worlds.map(town => destinations(town).length), [15, 15, 17])
const cameras = allCameras.filter(c => c.era === spring.id)
const album = world.cameras
assert.equal(album.length, 16)
for (const town of mandateTowns) assert.ok(town.cameras.length >= 6)
const places = destinations(world)
assert.equal(places.filter(place => place.pin).length, 7)
const files = await readdir('dist', { recursive: true })
const images = files.filter((file) => /\.(png|jpe?g|webp|avif)$/i.test(file)).map((file) => file.replaceAll('\\', '/'))
assert.deepEqual(images.sort(), [...new Set(expected)].sort(), 'Research images stay local')
const locate = nearby(world)
const { streets } = JSON.parse(await readFile('data/streets.json', 'utf8'))
const nearbyStreets = places.map(({ at }) => modernStreet(streets, ...at)?.name)
assert.deepEqual(nearbyStreets.slice(0, 4), ['HaAtzmaut', 'HaAtzmaut', 'Keren Kayemet LeIsrael', 'HaAvot'])
assert.equal(modernStreet(streets, 1800, 1800), undefined)
for (const well of world.wells) assert.equal(locate(...well), 'Wells')
assert.equal(locate(-426, 191), 'Government palace')
const palace = places.find(place => place.name === 'Government palace')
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
const views = (process.env.BR7_OUTPUT ?? 'output') + '/views/'
await mkdir(views, { recursive: true })
function observeLens() {
  const gl = WebGL2RenderingContext.prototype
  const { getUniformLocation, uniformMatrix4fv } = gl
  const names = new WeakMap()
  const perspective = new WeakSet()
  window.lens = {}
  gl.getUniformLocation = function (program, name) {
    const location = getUniformLocation.call(this, program, name)
    if (location && (name === 'projectionMatrix' || name === 'viewMatrix'))
      names.set(location, { name, program })
    return location
  }
  gl.uniformMatrix4fv = function (location, transpose, data, ...rest) {
    const entry = names.get(location)
    if (entry && this.canvas.id === 'scene') {
      if (entry.name === 'projectionMatrix' && data[15] === 0) {
        perspective.add(entry.program)
        window.lens.projectionMatrix = Array.from(data)
      } else if (entry.name === 'viewMatrix' && perspective.has(entry.program)) {
        window.lens.viewMatrix = Array.from(data)
      }
    }
    return uniformMatrix4fv.call(this, location, transpose, data, ...rest)
  }
}

const shortcuts = /WASD|·\s*M\b|\b(?:Esc|Escape|Shift|M|R|F|Q|E|H)\b|arrow keys|double-click|מקשי/
async function checkTouchHud(page, label) {
  assert.equal(await page.locator('#open-map .map-label').innerText(), label)
  assert.ok(await page.locator('#hint').isVisible())
  assert.doesNotMatch(await page.locator('body').innerText(), shortcuts)
  const descriptions = await page.locator('#scene, #ride, #fly, #open-map').evaluateAll(nodes =>
    nodes.flatMap(node => [node.title, node.getAttribute('aria-label'), node.getAttribute('aria-keyshortcuts')]))
  assert.doesNotMatch(descriptions.join(' '), shortcuts)
}

async function checkGuide(page, touch) {
  const guide = page.locator('#guide')
  assert.ok(await guide.isVisible())
  if (!touch) return assert.match(await guide.innerText(), /WASD/)
  assert.doesNotMatch(await guide.innerText(), shortcuts)
  for (const key of ['movement', 'modes']) assert.ok(await guide.locator(`[data-text="${key}"]`).isHidden())
  for (const key of ['touch', 'mapHelp', 'trainHelp', 'photoHelp'])
    assert.ok(await guide.locator(`[data-text="${key}"]`).isVisible())
}

async function open(options) {
  const page = await browser.newPage(options)
  await page.addInitScript(observeLens)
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
  const prefix = options.hasTouch ? 'touch-' : ''
  const intro = page.locator('#walkthrough[open]')
  await intro.waitFor()
  assert.ok(await page.locator('html[lang="he"][dir="rtl"]').count())
  assert.equal(await intro.locator('article').count(), 3)
  assert.ok(await intro.locator('[data-slot="guided-tour"]').isEnabled())
  assert.equal(await intro.locator('#start-exploring').innerText(), 'להתחיל לחקור')
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready
    return Array.from(document.fonts).filter(f => f.status === 'loaded').map(f => f.family.replaceAll('"', ''))
  })
  for (const name of ['IBM Plex Sans Hebrew', 'Frank Ruhl Libre']) assert.ok(fonts.includes(name), name)
  assert.ok(await page.evaluate(() => {
    const banned = new RegExp('Hee' + 'bo', 'i')
    return [...document.styleSheets].every(sheet => [...sheet.cssRules].every(rule => !banned.test(rule.cssText))) &&
      [...document.querySelectorAll('*')].every(node => !banned.test(getComputedStyle(node).fontFamily))
  }))
  if (options.hasTouch) assert.doesNotMatch(await intro.innerText(), shortcuts)
  else assert.match(await intro.innerText(), /WASD/)
  await capture(page, prefix + 'walkthrough-he')
  await intro.locator('.language').click()
  assert.equal(await intro.locator('#start-exploring').innerText(), 'Start Exploring')
  if (options.hasTouch) assert.doesNotMatch(await intro.innerText(), shortcuts)
  else assert.match(await intro.innerText(), /WASD/)
  await capture(page, prefix + 'walkthrough-en')
  await intro.locator('#start-exploring').click()
  await intro.waitFor({ state: 'hidden' })
  assert.equal(await page.evaluate(() => localStorage.getItem('br7-walkthrough-seen')), '1')
  assert.equal(await page.evaluate(() => localStorage.getItem('br7-lang')), 'en')
  assert.equal(new URL(page.url()).searchParams.get('lang'), 'en')
  await page.reload()
  await page.waitForSelector('#scene[data-view]')
  assert.ok(await page.locator('#walkthrough').isHidden())
  assert.ok(await page.locator('html[lang="en"][dir="ltr"]').count())
  assert.ok(await page.locator('#speaker[aria-pressed=true]').isVisible())
  if (options.hasTouch) await checkTouchHud(page, 'Map')
  else {
    assert.equal(await page.locator('#open-map .map-label').innerText(), 'Map · M')
    assert.match(await page.locator('#hint').textContent(), /WASD/)
  }
  return page
}

const view = async (page) => JSON.parse(await page.locator('#scene').getAttribute('data-view'))
async function capture(page, name) {
  if (name.startsWith('touch-')) await page.waitForTimeout(350)
  await page.screenshot({ path: views + name + '.jpg', quality: 93 })
}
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

const osm = 'a[href="https://www.openstreetmap.org/copyright"]'
async function checkLanguage(page, prefix) {
  const touch = prefix === 'touch-'
  const home = await view(page)
  const scene = await page.locator('#scene').elementHandle()
  const toggle = page.locator('nav #language')
  assert.match(await toggle.innerText(), /עב\s*\/\s*EN/)
  assert.equal(await page.locator('#location a[href*="openstreetmap.org"]').count(), 0)
  await toggle.click()
  assert.ok(await page.locator('html[lang="he"][dir="rtl"]').count())
  assert.equal(await page.evaluate(() => localStorage.getItem('br7-lang')), 'he')
  assert.equal(new URL(page.url()).searchParams.get('lang') ?? 'he', 'he')
  assert.equal(await page.locator('#near').textContent(), he.places['1917'].mosque.name)
  assert.equal(await page.locator('#today bdi').textContent(), 'העצמאות')
  if (touch) await checkTouchHud(page, 'מפה')
  else assert.equal(await page.locator('#open-map .map-label').innerText(), 'מפה · M')
  await capture(page, prefix + 'home-he')
  await page.locator('#help').click()
  assert.deepEqual(await page.getByRole('tab').allInnerTexts(), ['מדריך', 'מקורות'])
  await checkGuide(page, touch)
  await capture(page, prefix + 'guide-he')
  await page.locator('#sources-tab').click()
  assert.equal(await page.locator('#sources-tab').getAttribute('aria-selected'), 'true')
  assert.ok(await page.locator('#guide').isHidden())
  const credit = page.locator('#sources ' + osm)
  assert.ok(await credit.isVisible())
  assert.equal(await credit.innerText(), '© OpenStreetMap contributors')
  await capture(page, prefix + 'sources-he')
  await page.locator('#menu .language:visible').click()
  assert.deepEqual(await page.getByRole('tab').allInnerTexts(), ['Guide', 'Sources'])
  assert.ok(await page.locator('#sources').isVisible())
  await capture(page, prefix + 'sources-en')
  await page.locator('#guide-tab').click()
  assert.ok(await page.locator('#sources').isHidden())
  await checkGuide(page, touch)
  await capture(page, prefix + 'guide-en')
  await page.locator('#replay').click()
  await page.locator('#walkthrough[open]').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('#walkthrough').waitFor({ state: 'hidden' })
  if (await page.locator('#menu').isVisible()) await page.keyboard.press('Escape')
  await page.locator('#open-map').click()
  await checkMapLanguages(page, world, prefix)
  await page.locator('#menu form button').click()
  await page.locator('#photos').click()
  await page.locator('#subject').click()
  for (const [lang, copy] of [['he', he], ['en', en]]) {
    await page.locator('#album .language').click()
    assert.ok(await page.locator('#album .language').evaluate(button =>
      button.querySelector('[lang=he]').getBoundingClientRect().right <
      button.querySelector('[lang=en]').getBoundingClientRect().left
    ), 'Hebrew stays to the left of English')
    assert.ok(await page.locator('#fit').evaluate(button => {
      const range = document.createRange()
      range.setStart(button.firstChild, 0)
      range.setEnd(button.firstChild, 1)
      const digit = range.getBoundingClientRect()
      range.setStart(button.firstChild, 1)
      range.setEnd(button.firstChild, 2)
      return digit.left < range.getBoundingClientRect().left
    }), 'Zoom level appears to the left of ×')
    assert.equal(new URL(page.url()).searchParams.get('photo'), 'mosque')
    await checkScan(page, album[0], copy)
    await checkOverlay(page)
    const caption = await page.locator('#album details').boundingBox()
    const action = await page.locator('#album .language').boundingBox()
    assert.ok(caption.x + caption.width <= action.x || action.x + action.width <= caption.x)
    await capture(page, prefix + 'caption-' + lang)
  }
  await page.locator('#subject').click()
  await page.locator('#restore').click()
  await waitFor(page, 0, home[0])
  assert.deepEqual(await view(page), home)
  assert.ok(await scene.evaluate(node => node === document.querySelector('#scene')))
  assert.equal(new URL(page.url()).searchParams.get('lang'), 'en')
  assert.ok(await page.locator('html[lang="en"][dir="ltr"]').count())
}

async function checkMapLanguages(page, town, prefix) {
  const footer = page.locator('#atlas footer ' + osm)
  assert.ok(await footer.isVisible())
  assert.equal(await footer.innerText(), '© OpenStreetMap contributors')
  const sites = destinations(town)
  for (const [lang, copy] of [['he', he], ['en', en]]) {
    await page.locator('#menu .language:visible').click()
    const names = copy.places[town.era]
    assert.deepEqual(await page.locator('#list strong').allTextContents(), sites.map(p => names[p.id].name))
    assert.deepEqual(await page.locator('#list small').allTextContents(), sites.map(p => names[p.id].description))
    assert.deepEqual(await page.locator('#plan .landmark').allTextContents(), sites.filter(p => p.pin).map(p => names[p.id].pin))
    await checkMap(page, sites)
    await capture(page, prefix + 'map-' + lang)
  }
}

async function checkMap(page, sites = places) {
  const painted = await page.locator('#plan canvas').evaluate(canvas => {
    if (!canvas.width || !canvas.height) return false
    const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)
    return data.some(value => value > 0)
  })
  assert.ok(painted, 'Roads and terrain visible behind map pins')
  const boxes = await page.locator('#plan .landmark').evaluateAll(buttons => buttons.map(b => b.getBoundingClientRect()))
  assert.equal(boxes.length, sites.filter(place => place.pin).length)
  const { width, height } = page.viewportSize()
  for (const [i, a] of boxes.entries()) {
    assert.ok(a.x >= 0 && a.y >= 0 && a.right <= width && a.bottom <= height)
    for (const b of boxes.slice(i + 1))
      assert.ok(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top)
  }
}

async function checkOverlay(page, zoom = 1) {
  const query = new URL(page.url()).searchParams
  const id = query.get('photo')
  const era = query.get('era') ?? spring.id
  const photo = allCameras.find(c => c.id === id && c.era === era)
  const { position, pitch, yaw, roll, width, height, caption, fov } = photo
  const { scan, viewport, projection, view } = await page.evaluate(async () => {
    const img = document.querySelector('#archive')
    await img.decode()
    await new Promise(requestAnimationFrame)
    const canvas = document.querySelector('body > #scene')
    return {
      scan: img.getBoundingClientRect().toJSON(),
      viewport: canvas.getBoundingClientRect().toJSON(),
      projection: window.lens.projectionMatrix, view: window.lens.viewMatrix,
    }
  })
  const { width: w, height: h } = page.viewportSize()
  assert.deepEqual([viewport.x, viewport.y, viewport.width, viewport.height], [0, 0, w, h])
  assert.ok(scan.width > 0 && scan.height > 0)
  if (zoom === 1) {
    assert.ok(scan.left >= 0 && scan.top >= 0 && scan.right <= w && scan.bottom <= h, id + ' uncropped')
    assert.ok(Math.abs(scan.left + scan.right - w) < 1 && Math.abs(scan.top + scan.bottom - h) < 1, id + ' centered')
  }
  const lens = new Matrix4().fromArray(projection).multiply(new Matrix4().fromArray(view))
  const focal = height / (2 * Math.tan(fov * Math.PI / 360))
  const rotation = new Euler(pitch, yaw, roll, 'YXZ')
  let error = 0
  for (const u of [0, width]) for (const v of [0, height, height + caption]) {
    const point = new Vector3(u - width / 2, height / 2 - v, -focal)
      .applyEuler(rotation).add(new Vector3(...position)).applyMatrix4(lens)
    const dx = (1 + point.x) * w / 2 - (scan.left + u * scan.width / width)
    const dy = (1 - point.y) * h / 2 - (scan.top + v * scan.height / (height + caption))
    error = Math.max(error, Math.hypot(dx, dy))
  }
  assert.ok(error < 0.5, `${id} ${w}×${h} projection drift ${error} px`)
  console.log(id, w + '×' + h, zoom + '× maximum projection error', error.toFixed(3), 'CSS px')
  return scan
}

async function checkScan(page, photo, copy = en) {
  const source = page.locator('#archive')
  const dimensions = await source.evaluate(async img => {
    await img.decode()
    return [img.naturalWidth, img.naturalHeight]
  })
  assert.deepEqual(dimensions, [photo.width, photo.height + photo.caption])
  const { title, date, note } = copy.photos[photo.id]
  assert.equal(await page.locator('#subject').textContent(), title)
  assert.equal(await page.locator('#date').textContent(), date)
  assert.equal(await page.locator('#comparison').textContent(), note)
  assert.equal(await page.locator('#credit').getAttribute('href'), photo.source)
  await source.waitFor({ state: 'visible' })
  const pose = await view(page)
  for (const [axis, value] of [...photo.position, photo.yaw, photo.pitch].entries())
    assert.ok(Math.abs(pose[axis] - value) < 0.001, photo.id + ' camera pose')
  return pose
}

async function checkMandate(page, touch, town) {
  const press = selector => touch ? page.locator(selector).tap() : page.locator(selector).click()
  const prefix = (touch ? 'touch-' : '') + town.era + '-'
  await press('#timeline button:text-is("' + town.era + '")')
  await page.waitForFunction(([era, name]) =>
    document.querySelector('[aria-current=date]')?.textContent === era &&
    document.querySelector('#near').textContent === name, [town.era, en.places[town.era][destinations(town)[0].id].name])
  const start = await view(page)
  await capture(page, prefix + town.config.atlas.places[0].id)
  await press('#open-map')
  await page.evaluate(() => new Promise(requestAnimationFrame))
  await checkMapLanguages(page, town, prefix)
  await capture(page, prefix + 'map')
  await press('#menu form button')
  for (const [index, photo] of town.cameras.entries()) {
    await press(index === 0 ? '#photos' : '#next')
    const query = new URL(page.url()).searchParams
    assert.equal(query.get('era'), town.era)
    assert.equal(query.get('photo'), photo.id)
    assert.equal(await page.locator('#count').textContent(), (index + 1) + ' / ' + town.cameras.length)
    await checkScan(page, photo)
    await checkOverlay(page)
    await capture(page, prefix + photo.id)
  }
  await press('#restore')
  await waitFor(page, 0, start[0])
  assert.deepEqual(await view(page), start)
  assert.deepEqual(Object.fromEntries(new URL(page.url()).searchParams), { lang: 'en', era: town.era })
}

async function checkMount(page, structural) {
  const lower = () => page.screenshot({ clip: { x: 145, y: 640, width: 100, height: 204 } })
  await page.locator('#ride').tap()
  await waitFor(page, 5, 2.25)
  const mounted = await lower()
  await page.waitForTimeout(480)
  assert.ok(mounted.equals(await lower()), 'Reduced motion holds the ears still')
  await page.locator('#fly').tap()
  await page.evaluate(() => new Promise(requestAnimationFrame))
  await waitFor(page, 5, 2.25)
  assert.equal(mounted.equals(await lower()), structural, 'Same lens and height, horse only in normal Ride')
  await page.locator('#ride').tap()
  await waitFor(page, 5, 2.25)
}

try {
  const page = await open({ viewport: { width: 1440, height: 900 } })
  assert.ok((await view(page))[5] > 100, 'Opening aerial')
  await capture(page, 'approach')
  await waitFor(page, 4, places[0].tilt, 0.0001)
  await waitFor(page, 5, 1.68, 0.015)
  await page.waitForSelector('#scene:not([aria-busy])')
  const home = await view(page)
  assert.ok(home[4] > 0.16)
  await capture(page, 'mosque')
  await checkLanguage(page, '')
  await page.keyboard.press('h')
  await page.setViewportSize({ width: 1200, height: 630 })
  await page.waitForFunction(() => document.querySelector('#scene').width === 1200)
  await capture(page, 'preview')
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.keyboard.press('h')
  assert.equal(await page.locator('.timeline [aria-current]').textContent(), spring.label)
  assert.equal(await page.locator('.timeline [aria-disabled=true]').count(), catalog.length - available.length)
  await page.keyboard.press('r')
  await waitFor(page, 5, 2.25, 0.002)
  await capture(page, 'ride')
  const turbo = page.locator('#turbo')
  await page.keyboard.down('t')
  await page.keyboard.down('t')
  await page.keyboard.up('t')
  assert.equal(await turbo.getAttribute('aria-pressed'), 'true', 'Holding T toggles once')
  await page.waitForTimeout(1200)
  await capture(page, 'turbo')
  await page.keyboard.press('r')
  assert.equal(await turbo.getAttribute('aria-pressed'), 'false', 'Dismount resets Turbo')
  await page.keyboard.press('t')
  assert.equal(await turbo.getAttribute('aria-pressed'), 'false', 'Turbo requires a horse')
  await waitFor(page, 5, 1.68, 0.002)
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
  assert.match(await page.locator('#hint').textContent(), /Q \/ E  Down \/ Up/)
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
  await page.evaluate(() => {
    document.querySelector('#menu').close()
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM' }))
  })
  await page.locator('#plan').waitFor()
  await page.evaluate(() => new Promise(requestAnimationFrame))
  await checkMap(page)
  await capture(page, 'map')
  await page.locator('.landmark[data-place=bridge]').click()
  await page.waitForFunction(() => JSON.parse(document.querySelector('#scene').dataset.view)[5] > 70)
  const rising = await view(page)
  await page.waitForFunction(() => JSON.parse(document.querySelector('#scene').dataset.view)[0] > 200)
  const overTown = await view(page)
  assert.ok(overTown[5] > rising[5] && overTown[5] > 300, 'Rise and glide')
  await waitFor(page, 0, places.find(place => place.id === 'bridge').at[0])
  await waitFor(page, 5, 1.68, 0.01)
  await page.locator('#open-map').click()
  await page.locator('.landmark[data-place=mosque]').click()
  await page.waitForFunction(() => JSON.parse(document.querySelector('#scene').dataset.view)[5] > 50)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await waitFor(page, 0, home[0])
  assert.deepEqual(await view(page), home, 'Reduced motion finishes the current flight')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.locator('#ride').click()
  await waitFor(page, 5, 2.25, 0.01)
  await page.locator('#open-map').click()
  await page.locator('#list button[data-place=garden]').click()
  const peak = await page.evaluate(async () => {
    const scene = document.querySelector('#scene')
    let high = 0
    while (scene.hasAttribute('aria-busy')) {
      high = Math.max(high, JSON.parse(scene.dataset.view)[5])
      await new Promise(requestAnimationFrame)
    }
    return high
  })
  assert.ok(peak > 14 && peak < 28, 'Short flight peak ' + peak)
  await waitFor(page, 5, 2.25, 0.01)
  assert.equal(await page.locator('#ride').getAttribute('aria-pressed'), 'true')
  assert.equal(await page.locator('#near').textContent(), en.places['1917'].garden.name)
  assert.ok(await page.locator('#today').isVisible())
  await page.locator('#walk').click()
  for (const [i, { id: name, at }] of places.entries()) {
    await page.locator('#open-map').click()
    if (i === 0) {
      await page.locator('#list img').evaluateAll(images => Promise.all(images.map(img => img.decode())))
      assert.equal(await page.locator('#list img').count(), 15)
      for (const { id, pin } of places) {
        await page.locator('#list button[data-place="' + id + '"]').hover()
        assert.ok(await page.locator('#place-pin[data-place="' + id + '"]').isVisible())
        if (pin) assert.ok(await page.locator('.landmark.highlight[data-place="' + id + '"]').isVisible())
      }
      await page.locator('#list button[data-place=palace]').hover()
      await capture(page, 'places')
    }
    if (name === 'station') await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.locator('#list button').nth(i).click()
    await page.waitForSelector('#scene:not([aria-busy])')
    await waitFor(page, 0, at[0], 0.01)
    assert.equal(await page.locator('#near').textContent(), en.places['1917'][name].name)
    assert.equal(await page.locator('nav .modes [aria-pressed=true]').textContent(), places[i].altitude ? 'Fly' : 'Walk')
    await waitFor(page, 2, at[1], 0.01)
    assert.ok((await view(page)).every(Number.isFinite))
    if (i < 4) assert.equal(await page.locator('#today bdi').textContent(), nearbyStreets[i])
    if (name === 'overview') assert.ok(await page.locator('#today').isHidden())
    if (name === 'court') assert.equal((await view(page))[5], 17)
    if (['residence', 'palace', 'palace-street', 'fountain'].includes(name)) assert.ok(Math.abs((await view(page))[5] - 1.68) < 0.02)
    await capture(page, name)
    if (name === 'station') await page.emulateMedia({ reducedMotion: 'no-preference' })
  }
  await page.locator('#open-map').click()
  await page.locator('#list button[data-place=bridge]').click()
  await page.locator('#open-map').click()
  const pin = page.locator('#train-pin')
  const start = await pin.boundingBox()
  await page.waitForFunction(y => document.querySelector('#train-pin').getBoundingClientRect().y > y + 1, start.y)
  const moving = await pin.boundingBox()
  await page.mouse.click(moving.x + moving.width / 2, moving.y + moving.height / 2)
  await waitFor(page, 0, 1030, 22)
  const following = await view(page)
  assert.ok(Math.abs(following[2] - 940) < 45 && following[5] > 10, 'Follow at the viaduct')
  await page.waitForFunction(z => JSON.parse(document.querySelector('#scene').dataset.view)[2] > z + 10, following[2])
  await page.locator('#mini-train').waitFor({ state: 'visible' })
  await capture(page, 'follow')
  await page.mouse.move(480, 440)
  await page.mouse.down()
  await page.mouse.move(810, 550, { steps: 8 })
  await page.mouse.up()
  const orbit = await travel(page, 'ArrowRight', 300)
  assert.ok(Math.abs(orbit[3] - following[3]) > 0.7 && orbit[4] < following[4] - 0.1)
  await page.keyboard.press('Shift')
  assert.ok(await page.locator('#unfollow').isVisible(), 'Orbit keeps following')
  await page.keyboard.press('w')
  assert.ok(await page.locator('#unfollow').isHidden(), 'W exits follow mode')
  await page.locator('#open-map').click()
  await page.locator('#follow').click()
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('#unfollow').isHidden(), 'Escape exits follow mode')
  await page.locator('#open-map').click()
  await page.locator('#list button').last().click()
  await page.waitForSelector('#scene:not([aria-busy])')
  await waitFor(page, 5, 497)
  const render = page.locator('#scene')
  const canvas = await render.elementHandle()
  await page.locator('#photos').click()
  assert.ok(await canvas.evaluate(el => el === document.querySelector('body > #scene') && !!el.getContext('webgl2')))
  assert.equal(await page.locator('dialog[open]').count(), 0)
  for (const [i, photo] of album.entries()) {
    if (i === 1) await page.locator('#next').press('Enter')
    else if (i) await page.locator('#next').click()
    assert.equal(new URL(page.url()).searchParams.get('photo'), photo.id)
    assert.equal(await page.locator('#count').textContent(), (i + 1) + ' / ' + album.length)
    const pose = await checkScan(page, photo)
    const fit = await checkOverlay(page)
    await capture(page, 'pair-' + photo.id)
    if (photo.id === 'market') {
      const frame = await render.screenshot()
      await page.waitForTimeout(450)
      assert.ok(!frame.equals(await render.screenshot()), 'Street life continues behind the photograph')
      assert.deepEqual(await view(page), pose, 'Photo camera stays locked')
    }
    if (photo.id === 'palace') {
      const range = page.locator('#adjust input')
      await page.locator('#album summary').click()
      assert.ok(await page.locator('#credit').isVisible())
      await capture(page, 'overlay')
      await page.locator('#album summary').click()
      await range.press('Home')
      const bare = await page.screenshot({ clip: fit })
      await range.press('End')
      assert.ok(!bare.equals(await page.screenshot({ clip: fit })), 'Photo opacity changes the view')
      await range.press('ArrowLeft')
      assert.equal(await range.inputValue(), '99')
      await range.fill('50')
      await page.locator('#larger').click()
      const centered = await checkOverlay(page, 2)
      assert.ok(Math.abs(centered.width - 2 * fit.width) < 1)
      await page.keyboard.press('ArrowLeft')
      assert.ok((await checkOverlay(page, 2)).left > centered.left)
      await page.setViewportSize({ width: 1100, height: 820 })
      await checkOverlay(page, 2)
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.locator('#fit').click()
      await checkOverlay(page)
    }
  }
  await page.locator('#next').click()
  assert.equal(new URL(page.url()).searchParams.get('photo'), 'mosque')
  await page.locator('#next').click()
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !new URL(location.href).searchParams.has('photo'))
  assert.equal(new URL(page.url()).searchParams.get('lang'), 'en')
  await waitFor(page, 0, cameras.find(c => c.id === 'residence').position[0])
  assert.ok(await canvas.evaluate(el => el === document.querySelector('body > #scene')))
  assert.equal(await page.locator('#fly').getAttribute('aria-pressed'), 'true')
  await page.locator('#photos').click()
  await page.locator('#next').click()
  await page.locator('#explore').click()
  await page.locator('#album').waitFor({ state: 'hidden' })
  await waitFor(page, 0, cameras.find(c => c.id === 'garden').position[0])
  await page.locator('#photos').click()
  await page.locator('#prev').click()
  await page.keyboard.down('w')
  await page.waitForSelector('#album', { state: 'hidden' })
  await page.keyboard.up('w')
  assert.doesNotMatch(page.url(), /photo=/)
  assert.equal(await page.locator('#fly').getAttribute('aria-pressed'), 'true')
  assert.ok(distance(await view(page), await travel(page, 'w', 580)) > 3)
  await page.keyboard.press('h')
  assert.ok(!(await page.locator('#open-map').isVisible()))
  await page.keyboard.press('h')
  for (const town of mandateTowns) await checkMandate(page, false, town)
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
  await checkLanguage(mobile, 'touch-')
  await mobile.locator('#open-map').tap()
  const trainPin = () => mobile.locator('#train-pin').boundingBox()
  const initialPin = await trainPin()
  await mobile.keyboard.press('Escape')
  await mobile.locator('#photos').tap()
  const cdp = await mobile.context().newCDPSession(mobile)
  const touch = (type, x, y) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  for (const [i, photo] of album.entries()) {
    if (i) await mobile.locator('#next').tap()
    assert.equal(new URL(mobile.url()).searchParams.get('photo'), photo.id)
    const fit = await checkOverlay(mobile)
    if (!i) {
      await capture(mobile, 'touch-photos')
      await mobile.touchscreen.tap(195, 422)
      assert.ok(Math.abs((await checkOverlay(mobile, 2)).width - 2 * fit.width) < 1)
    }
    if (photo.id === 'portrait') {
      await capture(mobile, 'touch-portrait')
      await mobile.locator('#larger').tap()
      const centered = await checkOverlay(mobile, 2)
      await touch('touchStart', 195, 422)
      for (let step = 1; step <= 8; step++) await touch('touchMove', 195 - step * 12, 422 + step * 8)
      await touch('touchEnd')
      const panned = await checkOverlay(mobile, 2)
      assert.ok(panned.left < centered.left - 60 && panned.top > centered.top + 40, 'Touch pans both axes')
    }
    if (photo.id === 'station') {
      await capture(mobile, 'touch-station')
      await mobile.locator('#restore').tap()
      await waitFor(mobile, 0, before[0])
      await mobile.locator('#open-map').tap()
      assert.deepEqual(await trainPin(), initialPin, 'Station photo restores the live train')
      await mobile.keyboard.press('Escape')
      await mobile.locator('#photos').tap()
    }
  }
  await mobile.locator('#restore').tap()
  await mobile.locator('#album').waitFor({ state: 'hidden', timeout: 2000 })
  await waitFor(mobile, 0, before[0])
  assert.deepEqual(await view(mobile), before)
  assert.ok(await mobile.locator('#stick').isVisible())
  await checkMount(mobile, false)
  await checkTouchHud(mobile, 'Map')
  await capture(mobile, 'touch-ride')
  const carrot = mobile.locator('#turbo')
  assert.equal(await carrot.getAttribute('aria-label'), 'Turbo')
  const prop = () => mobile.screenshot({ clip: { x: 218, y: 375, width: 116, height: 215 } })
  const empty = await prop()
  await carrot.tap()
  assert.equal(await carrot.getAttribute('aria-pressed'), 'true')
  await capture(mobile, 'touch-turbo')
  const offered = await prop()
  assert.ok(!empty.equals(offered), 'The carrot appears when Turbo starts')
  await mobile.waitForTimeout(400)
  assert.ok(offered.equals(await prop()), 'Reduced motion holds the carrot still')
  await carrot.tap()
  await mobile.waitForSelector('#turbo:not([data-animating])')
  assert.ok(empty.equals(await prop()), 'The stick leaves the view')
  await mobile.locator('#photos').tap()
  await checkOverlay(mobile)
  await mobile.locator('#restore').tap()
  await waitFor(mobile, 5, 2.25)
  await touch('touchStart', 81, 760)
  await touch('touchMove', 81, 710)
  await mobile.waitForTimeout(850)
  await touch('touchEnd')
  assert.ok(distance(before, await view(mobile)) > 0.4, 'Touch pad movement')
  await mobile.locator('#fly').tap()
  for (const lang of ['he', 'en']) {
    await mobile.locator('#language').tap()
    await checkTouchHud(mobile, lang === 'he' ? 'מפה' : 'Map')
    for (const [width, height] of [[320, 568], [740, 360], [844, 390], [390, 844]]) {
      await mobile.setViewportSize({ width, height })
      await mobile.waitForFunction(() => document.querySelector('#scene').width === innerWidth)
      const controls = await mobile.locator('#stick, #vertical, #open-map, .locality, nav > button, .modes, .timeline, h1')
        .evaluateAll(nodes => nodes.map(node => ({
          ...node.getBoundingClientRect().toJSON(), name: node.id || node.className || node.tagName,
        })))
      for (const [i, a] of controls.entries()) {
        const label = lang + ' ' + width + ' ' + a.name
        assert.ok(a.left >= 0 && a.right <= width && a.top >= 0 && a.bottom <= height, label + ' in bounds')
        for (const b of controls.slice(i + 1))
          assert.ok(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top,
            label + ' overlaps ' + b.name)
      }
      if (width === 740) await capture(mobile, 'touch-landscape-' + lang)
    }
    await capture(mobile, 'touch-flight-' + lang)
  }
  const fingers = (touchPoints) => cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints })
  const up = await mobile.getByRole('button', { name: 'Rise' }).boundingBox()
  const rise = { x: up.x + up.width / 2, y: up.y + up.height / 2, id: 1 },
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
  for (const id of ['palace', 'mosque', 'station', 'bridge', 'market', 'orchard', 'trestle']) {
    await mobile.locator('#open-map').tap()
    if (id === 'palace') {
      for (const [width, height] of [[320, 568], [740, 360], [390, 844]]) {
        await mobile.setViewportSize({ width, height })
        await mobile.waitForFunction(() => document.querySelector('#scene').width === innerWidth)
        await checkMap(mobile)
      }
      await capture(mobile, 'touch-map')
    }
    await checkMap(mobile)
    await mobile.getByRole('button', { name: en.places['1917'][id].pin, exact: true }).tap()
    const destination = places.find(place => place.id === id)
    await waitFor(mobile, 0, destination.at[0], 0.01)
    await waitFor(mobile, 2, destination.at[1], 0.01)
    assert.ok((await view(mobile))[5] < 3)
  }
  await mobile.locator('#open-map').tap()
  await mobile.locator('#follow').tap()
  await mobile.locator('#mini-train').waitFor({ state: 'visible' })
  await checkTouchHud(mobile, 'Map')
  const still = await view(mobile)
  await mobile.waitForTimeout(500)
  assert.deepEqual(await view(mobile), still, 'Reduced motion holds the same train position')
  await touch('touchStart', 60, 420)
  await touch('touchMove', 260, 460)
  await touch('touchEnd')
  await mobile.waitForTimeout(200)
  assert.ok(distance(still, await view(mobile)) > 3, 'Touch drag orbits the locomotive')
  assert.ok(await mobile.locator('#unfollow').isVisible())
  await mobile.locator('#unfollow').tap()
  assert.ok(await mobile.locator('#unfollow').isHidden(), 'Tap after orbit stops following')
  await mobile.locator('#open-map').tap()
  await mobile.locator('#list button').last().scrollIntoViewIfNeeded()
  await capture(mobile, 'touch-places')
  await mobile.locator('#list button').last().tap()
  await waitFor(mobile, 5, 497)
  for (const town of mandateTowns) await checkMandate(mobile, true, town)
  await mobile.evaluate(() => localStorage.removeItem('br7-walkthrough-seen'))
  await mobile.goto(url + '?structural')
  await mobile.waitForSelector('#scene[data-view]')
  assert.ok(await mobile.locator('#walkthrough').isHidden())
  assert.ok(await mobile.locator('html[lang="en"][dir="ltr"]').count(), 'Stored English without a URL override')
  await checkMount(mobile, true)
  await mobile.goto(url + '?capture')
  await mobile.waitForSelector('#scene[data-view]')
  assert.ok(await mobile.locator('#walkthrough').isHidden())

  const lastEra = Promise.withResolvers()
  await mobile.route('**/eras/1948/ground.bin', async route => {
    await lastEra.promise
    await route.continue()
  })
  await mobile.goto(url + '?photo=station&lang=he')
  await mobile.waitForSelector('#loading[data-era="1948"], #scene[data-view]')
  assert.ok(await mobile.locator('#loading[data-era="1948"] #miniature').isVisible())
  assert.ok(await mobile.locator('#loading .language').isVisible())
  lastEra.resolve()
  await mobile.waitForSelector('#scene[data-view]')
  assert.equal(await mobile.locator('#scene').getAttribute('data-warm-eras'), '1917,1930,1948')
  assert.ok(await mobile.locator('#walkthrough').isHidden())
  assert.ok(await mobile.locator('html[lang="he"][dir="rtl"]').count(), 'URL overrides storage')
  await checkScan(mobile, album.find(photo => photo.id === 'station'), he)
  await checkOverlay(mobile)
  assert.deepEqual(issues, [])
  console.log(
    'Passed descent, walking, collision, drag, turns, flight, landing, riding, places, map travel, train tracking, photo overlays, reduced motion and touch.',
  )
} finally {
  await browser.close()
  await server.close()
}
