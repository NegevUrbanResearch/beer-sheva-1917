import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({
    hasTouch: true,
    reducedMotion: 'reduce',
    viewport: { width: 390, height: 820 },
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(() => {
    window.AudioContext = class extends AudioContext {
      constructor() {
        super()
        window.audio = this
        const meter = this.createAnalyser()
        const samples = new Float32Array(meter.fftSize)
        window.level = () => {
          meter.getFloatTimeDomainData(samples)
          return Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length)
        }
        const connect = AudioNode.prototype.connect
        AudioNode.prototype.connect = function (target, ...args) {
          if (target === window.audio.destination) connect.call(this, meter)
          return connect.call(this, target, ...args)
        }
      }
    }
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#scene[data-view]')
  const help = page.locator('#help')
  const toggle = page.getByRole('checkbox', { name: /wind/ })
  await help.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  assert.ok(await toggle.evaluate((node) => document.activeElement === node && !node.checked))
  assert.equal(await page.evaluate(() => window.audio), undefined)
  await page.keyboard.press('Space')
  await page.waitForFunction(() => audio.currentTime > 0.7 && level() > 0)
  const mosque = await page.evaluate(() => level())
  await page.keyboard.press('Escape')
  async function visit(name) {
    await page.locator('#open-map').tap()
    await page.locator('#list').getByRole('button', { name }).tap()
  }
  await visit(/^Civic garden/)
  await page.waitForFunction((far) => level() > far * 2, mosque)
  await visit(/^Above the Old City/)
  await page.waitForFunction(() => level() === 0 && audio.state === 'running')

  async function simulateVisibility(hidden) {
    await page.evaluate((hidden) => {
      Object.defineProperty(document, 'hidden', { value: hidden, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
    }, hidden)
  }
  await simulateVisibility(true)
  await page.waitForFunction(() => audio.state === 'suspended')
  await simulateVisibility(false)
  await page.waitForFunction(() => audio.state === 'running')
  await help.tap()
  await toggle.tap()
  await page.waitForFunction(() => audio.state === 'suspended')
  assert.ok(!(await toggle.isChecked()))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
