import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { destinations } from '../src/map.ts'

const views = JSON.parse(await readFile('data/cameras.json', 'utf8')).filter(c => c.public)
const places = destinations(JSON.parse(await readFile('public/world.json', 'utf8')))
const out = 'output/civic'
await mkdir(out, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto(server.resolvedUrls.local[0] + '?photo=mosque')
  await page.waitForSelector('#album:visible')
  for (const { id, width, height, caption } of views) {
    assert.equal(new URL(page.url()).searchParams.get('photo'), id)
    const size = await page.locator('#archive').evaluate(async (img) => {
      await img.decode()
      return [img.naturalWidth, img.naturalHeight]
    })
    assert.deepEqual(size, [width, height + caption])
    await page.screenshot({ path: out + '/pair-' + id + '.jpg', quality: 95 })
    await page.locator('#next').click()
  }
  await page.goto(server.resolvedUrls.local[0] + '?capture&photo=palace')
  const png = await page.locator('body > #scene[data-view]').evaluate(canvas => canvas.toDataURL())
  await writeFile(out + '/palace-render.png', Buffer.from(png.split(',')[1], 'base64'))
  await page.locator('#restore').click()
  for (const id of ['mosque', 'garden', 'residence', 'palace', 'palace-street', 'fountain', 'court']) {
    await page.locator('#open-map').click()
    const place = places.find(({ name }) => name.toLowerCase().includes(id.replace('-', ' ')))
    await page.locator('#list').getByRole('button', { name: new RegExp('^' + place.name) }).click()
    await page.waitForFunction(([x, z]) => {
      const [a, , b] = JSON.parse(document.querySelector('#scene').dataset.view)
      return Math.hypot(a - x, b - z) < 0.01
    }, place.at, { timeout: 4000 })
    await page.screenshot({ path: out + '/' + id + '.jpg', quality: 95 })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
