import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const out = process.argv[2] ?? 'output/depth'
// Camera and focus coordinates are [x, z, metres above terrain].
const views = [
  ['mosque', [-374.93, 135.48, 1.68], [-379.43, 99.58, 5]],
  ['gate', [-376, 115, 1.68], [-377, 107, 3]],
  ['palace', [-409.81, 202.01, 1.68], [-428, 186, 5]],
  ['garden', [-373.5, 180.34, 1.68], [-343.5, 166.34, 4]],
  ['market', [-337.2, 274.1, 1.68], [-276, 331, 1.6]],
  ['arches', [-240, 363.7, 1.68], [-236, 345, 1.8]],
  ['cafe', [-249.6, 348, 1.6], [-245.5, 345.8, 1.1]],
  ['grain', [-315.8, 305, 1.6], [-318.35, 308.3, 1.1]],
  ['station', [-644, -330, 2.05], [-666, -325, 3.25]],
  ['court', [-305.65, 360.95, 1.65], [-312.1, 357.1, 2.12]],
  ['houses', [-177.66, 421.13, 1.68], [-208, 414, 2.8]],
  ['roof', [-259, 372, 25], [-230, 352, 4]],
  ['tower', [-439, 196, 37], [-375, 170, 0]],
  ['robe', [-365.6, 191.4, 1.55], [-363, 189.3, 1.1]],
  ['walker', [-364, 166.5, 1.65], [-361.24, 164.74, 1]],
  ['donkey', [-307.1, 308, 1.5], [-311.25, 309.65, 0.85]],
  ['carriage', [-410.8, 185.8, 1.79], [-405.67, 183, 1.04]],
  ['bridge', [1020, 960, 14], [1039, 940, 12]],
]
const world = JSON.parse(await readFile('public/eras/1917/world.json', 'utf8'))
for (const { kind, building, offset } of world.config.scenery.stalls) {
  const { at: [x, z], bearing, depth } = world.buildings.find(b => b.id === building)
  const c = Math.cos(bearing), s = Math.sin(bearing)
  const point = (u, v, y) => [
    x + (u + offset) * c - (depth / 2 + v) * s,
    z + (u + offset) * s + (depth / 2 + v) * c,
    y,
  ]
  views.push(['stall-' + kind, point(0.9, 4.1, 1.6), point(0, 0.4, 1.1)])
}
await mkdir(out, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  await server.listen()
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await page.goto(server.resolvedUrls.local[0] + 'tools/depth.html')
  await page.waitForFunction(() => !!window.check)
  console.log('View | pixels with RGB channel delta > 1 | delta > 8')
  for (const [id, ...args] of views) {
    const { ties, major, png } = await page.evaluate(args => window.check(args), args)
    console.log(id, ties, major)
    await writeFile(out + '/' + id + '.png', Buffer.from(png.split(',')[1], 'base64'))
  }
  for (const [id, eye, focus] of views.slice(0, 18)) {
    const shifted = [eye[0] + 0.03, eye[1] - 0.02, eye[2]]
    const { ties, major } = await page.evaluate(args => window.check(args), [shifted, focus])
    console.log(id + '-shift', ties, major)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
