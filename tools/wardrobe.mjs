import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const out = process.argv[2] ?? 'output/wardrobe'
await mkdir(out, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  await server.listen()
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(server.resolvedUrls.local[0] + 'tools/life.html')
  await page.waitForFunction(() => !!window.capture)
  for (const angle of [0, 1.22, 2.72]) {
    for (const portrait of [true, false]) {
      const png = await page.evaluate(([angle, portrait]) => window.wardrobe(angle, portrait), [angle, portrait])
      await writeFile(out + '/' + (portrait ? 'faces' : 'coats') + '-' + angle + '.png', Buffer.from(png.split(',')[1], 'base64'))
    }
  }
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await browser.close()
  await server.close()
}
