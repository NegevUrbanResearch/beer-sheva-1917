import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const { values: { era, passes }, positionals: [out, ...ids] } = parseArgs({
  options: {
    era: { type: 'string', default: '1917' },
    passes: { type: 'string', default: 'canvas,structural' },
  }, allowPositionals: true,
})
const queries = { canvas: 'capture', structural: 'capture&structural', semantic: 'capture=semantic', depth: 'capture=depth' }
const requested = new Set(passes.split(','))
for (const pass of requested) assert.ok(Object.hasOwn(queries, pass), 'Unknown capture pass: ' + pass)
const cameras = JSON.parse(await readFile(`public/eras/${era}/world.json`, 'utf8')).cameras
const selected = cameras.filter(c => !ids.length || ids.includes(c.id))
assert.ok(out && selected.length, 'Expected output folder and optional camera IDs')

const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  await server.listen()
  const errors = []
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  for (const pass of requested) await capture(pass)

  async function capture(pass) {
    const file = pass + '.png'
    await page.goto(server.resolvedUrls.local[0] + '?' + queries[pass] + '&era=' + era + '&photo=' + selected[0].id)
    await page.waitForSelector('#album:visible')
    for (const camera of cameras.slice(cameras.indexOf(selected[0]))) {
      const { id, image, width, height, caption } = camera
      assert.equal(new URL(page.url()).searchParams.get('photo'), id)
      if (selected.includes(camera)) {
        const source = await page.locator('#archive').evaluate(async img => {
          await img.decode()
          return [img.src.split('/').pop(), img.naturalWidth, img.naturalHeight]
        })
        assert.deepEqual(source, [image, width, height + caption])
        const png = await page.locator('body > #scene').evaluate(canvas => canvas.toDataURL())
        assert.deepEqual(errors, [])
        await mkdir(join(out, id), { recursive: true })
        await writeFile(join(out, id, file), Buffer.from(png.split(',')[1], 'base64'))
        console.log('Captured', id, file)
      }
      if (camera === selected.at(-1)) break
      await page.locator('#next').click()
    }
  }
} finally {
  await browser.close()
  await server.close()
}
