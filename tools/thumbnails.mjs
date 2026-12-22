import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { destinations } from '../src/map.ts'

const era = process.argv[2] ?? '1917'
const places = destinations(JSON.parse(await readFile(`dist/eras/${era}/world.json`, 'utf8')))
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  await mkdir(`public/places/${era}`, { recursive: true })
  const page = await browser.newPage({ viewport: { width: 384, height: 240 }, reducedMotion: 'reduce' })
  await page.goto(server.resolvedUrls.local[0] + '?era=' + era)
  await page.waitForSelector('#scene[data-view]')
  for (const [i, place] of places.entries()) {
    await page.locator('#open-map').click()
    const button = page.locator('#list button').nth(i)
    assert.ok((await button.innerText()).startsWith(place.name))
    await button.click()
    await page.waitForFunction(([x, z, tilt]) => {
      const [a, , b, , pitch] = JSON.parse(document.querySelector('#scene').dataset.view)
      return Math.hypot(a - x, b - z) < 0.01 && Math.abs(tilt - pitch) < 0.001
    }, [...place.at, place.tilt], { timeout: 5000 })
    await page.keyboard.press('h')
    await page.screenshot({ path: `public/places/${era}/` + place.id + '.jpg', quality: 85 })
    await page.keyboard.press('h')
  }
} finally {
  await browser.close()
  await server.close()
}
