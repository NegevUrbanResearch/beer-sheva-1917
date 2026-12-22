import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const out = process.argv[2] ?? 'output/life'
const views = [
  ['walker', [-364, 166.5, 1.65], [-361.24, 164.74, 1]],
  ['gardener', [-366.7, 181.2, 1.55], [-364.6, 178.55, 0.79]],
  ['gardener-draw', [-366.7, 181.2, 1.55], [-364.6, 178.55, 0.79], 2],
  ['gardener-lift', [-366.7, 181.2, 1.55], [-364.6, 178.55, 0.79], 1.2],
  ['seller', [-359.6, 244.8, 1.68], [-357.1, 242.05, 1.03]],
  ['seller-lift', [-359.6, 244.8, 1.68], [-357.1, 242.05, 1.03], 3.7],
  ['court', [-305.65, 360.95, 1.65], [-312.1, 357.1, 2.12]],
  ['trees', [-360.2, 164.5, 2.3], [-341, 145, 4.4]],
  ['coach', [-410.8, 185.8, 1.79], [-405.67, 183, 1.04]],
  ['pair', [-365.6, 191.4, 1.55], [-363, 189.3, 1.1]],
  ['gesture', [-365.6, 191.4, 1.55], [-363, 189.3, 1.1], 1.5],
  ['stride', [-364, 166.5, 1.65], [-361.24, 164.74, 1]],
  ['cafe', [-249.6, 348, 1.6], [-245.5, 345.8, 1.1]],
  ['fruit', [-233.2, 361.8, 1.6], [-229.6, 358.3, 1.1]],
  ['grain', [-315.8, 305, 1.6], [-318.35, 308.3, 1.1]],
  ['station', [-654, -322, 2.05], [-663, -339, 2.53], 0, 'station'],
  ['cab', [-648.4, -340, 2.4], [-660, -338, 2]],
  ['departure', [-650, -317, 2.3], [-654, -335, 3.3], 10.4],
  ['viaduct', [1020, 960, 14], [1039, 940, 12], 0, 'bridge'],
  ['viaduct-walk', [1002, 977, 1.68], [1039, 940, 10]],
  ['return', [1008, 950, 13.5], [1037, 934, 12], 90.2],
  ['pier', [1031, 940, 1.65], [1038, 935, 0.85]],
  ['fill', [1033, 998, 2.3], [1055, 1008, 2.3]],
  ['trestle-bank', [754, 271, 1.65], [784, 277, 1.5]],
  ['bluff', [-220, 733, 1.65], [-198, 719, 1.1]],
  ['wash', [885, 1050, 138], [1040, 932, 0]],
  ['plain', [-497, 417, 335], [-120, 802, 0]],
  ['road', [-248, 347, 1.65], [-251, 343, 0]],
]
await mkdir(out, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  await server.listen()
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.goto(server.resolvedUrls.local[0] + 'tools/life.html')
  await page.waitForFunction(() => !!window.capture)
  const captures = new Map()
  for (const [name, ...args] of views) {
    const { png, calls } = await page.evaluate(args => window.capture(...args), args)
    console.log(name, calls, 'draw calls with cached shadows')
    const frame = Buffer.from(png.split(',')[1], 'base64')
    await writeFile(out + '/' + name + '.png', frame)
    captures.set(name, frame)
  }
  for (const [a, b] of [['gardener', 'gardener-draw'], ['gardener-draw', 'gardener-lift'],
    ['seller', 'seller-lift'], ['walker', 'stride'], ['pair', 'gesture']])
    assert.ok(!captures.get(a).equals(captures.get(b)), a + ' did not move')
  assert.equal(await page.evaluate(() => window.gates()), 15)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
