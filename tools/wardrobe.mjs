import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const args = process.argv.slice(2)
const eraIndex = args.indexOf('--era')
const era = eraIndex === -1 ? '1917' : args.splice(eraIndex, 2)[1]
const out = args[0] ?? 'output/wardrobe'
if (!['1917', '1930', '1948'].includes(era)) throw Error('Unknown wardrobe era ' + era)
await mkdir(out, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  await server.listen()
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto(server.resolvedUrls.local[0] + 'tools/wardrobe.html?era=' + era)
  await page.waitForFunction(() => !!window.wardrobeInfo)
  const info = await page.evaluate(() => window.wardrobeInfo)
  if (!info.presets.length) throw Error('No wardrobe presets')
  await writeFile(out + '/presets.json', JSON.stringify(info, null, 2) + '\n')
  for (const angle of [0, 1.22, 2.72]) {
    for (const portrait of [true, false]) {
      const png = await page.evaluate(([angle, portrait]) => window.wardrobe(angle, portrait), [angle, portrait])
      await writeFile(out + '/' + (portrait ? 'faces' : 'coats') + '-' + angle + '.png', Buffer.from(png.split(',')[1], 'base64'))
    }
  }
  if (era !== '1917') {
    for (const clip of ['walk', 'talk', 'sit', 'work']) {
      for (const [i, time] of [0.23, 0.83].entries()) {
        const png = await page.evaluate(([clip, time]) => window.wardrobe(0.6, false, clip, time), [clip, time])
        await writeFile(out + '/' + clip + '-' + i + '.png', Buffer.from(png.split(',')[1], 'base64'))
      }
    }
  }
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await browser.close()
  await server.close()
}
