import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const server = await preview({ build: { outDir: process.argv[2] ?? 'dist' }, preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const mobile of [false, true]) {
    const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }
    const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce' })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
    page.on('response', r => { if (!r.ok() && r.status() !== 304) errors.push(r.url()) })
    await page.addInitScript(() => {
      const gl = WebGL2RenderingContext.prototype
      const counts = window.counts = { draws: 0, Buffer: 0, Texture: 0, Program: 0 }
      for (const method of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
        const draw = gl[method]
        gl[method] = function (...args) {
          counts.draws++
          return draw.apply(this, args)
        }
      }
      for (const resource of ['Buffer', 'Texture', 'Program']) {
        for (const op of ['create', 'delete']) {
          const method = op + resource
          const call = gl[method]
          gl[method] = function (...args) {
            counts[resource] += op === 'create' ? 1 : -1
            return call.apply(this, args)
          }
        }
      }
    })
    await page.goto(server.resolvedUrls.local[0])
    await page.waitForSelector('#scene[data-view]')
    const cdp = await page.context().newCDPSession(page)
    const samples = []
    const click = selector => page.locator(selector).click()
    const wait = name => page.waitForFunction(name => document.querySelector('#near').textContent === name, name)
    const hasMap = await page.locator('#open-map').count()
    for (let i = 0; i < 6; i++) {
      await click('#photos')
      await page.locator('#archive').evaluate(img => img.decode())
      if (hasMap) {
        await click('#overlay')
        await click('#split')
      }
      await page.keyboard.press('Escape')
      if (hasMap) {
        await click('#open-map')
        await page.getByRole('button', { name: 'Market', exact: true }).click()
      } else {
        await click('#places')
        await page.getByRole('button', { name: /^Market street/ }).click()
      }
      await wait('Market street')
      await click('#places')
      await page.evaluate(() => { window.counts.draws = 0 })
      await click('#list button:first-child')
      await wait('Great Mosque')
      await cdp.send('HeapProfiler.collectGarbage')
      const { usedSize } = await cdp.send('Runtime.getHeapUsage')
      const counts = await page.evaluate(() => window.counts)
      assert.ok(counts.draws > 0)
      if (i) samples.push({ ...counts, heapMiB: +(usedSize / 2 ** 20).toFixed(2) })
    }
    console.log(viewport)
    console.table(samples)
    for (const key of ['draws', 'Texture', 'Buffer', 'Program'])
      assert.equal(new Set(samples.map(s => s[key])).size, 1, key + ' changed after warm-up')
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
