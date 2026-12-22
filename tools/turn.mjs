import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const market = process.env.TURN_AT === 'market'
const stop = market ? 'Market street' : 'Civic garden'
const builds = process.argv.slice(2)
if (!builds.length) builds.push('dist')
const browser = await chromium.launch({ channel: 'chrome' })
const results = []

async function measure(url) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.url())
  })
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype
    window.frame = { draws: 0, triangles: 0 }
    for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
      const draw = gl[name]
      const count = name.startsWith('drawElements') ? 1 : 2
      gl[name] = function (...args) {
        window.frame.draws++
        if (args[0] === gl.TRIANGLES)
          window.frame.triangles += (args[count] / 3) * (name.endsWith('Instanced') ? args.at(-1) : 1)
        return draw.apply(this, args)
      }
    }
  })
  await page.goto(url)
  await page.waitForSelector('#scene[data-view]')
  async function turn(length) {
    await page.locator('#open-map').click()
    await page.locator('#list').getByRole('button', { name: new RegExp('^' + stop) }).click()
    await page.waitForFunction(name => document.querySelector('#near').textContent === name, stop)
    await page.waitForTimeout(350)
    return page.evaluate(async ({ length, code }) => {
      const canvas = document.querySelector('#scene')
      const gl = canvas.getContext('webgl2')
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      const renderer = gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)
      const begin = JSON.parse(canvas.dataset.view)
      const samples = []
      let counts
      window.dispatchEvent(new KeyboardEvent('keydown', { code }))
      let last = await new Promise(requestAnimationFrame)
      for (let j = 0; j < length; j++) {
        window.frame = { draws: 0, triangles: 0 }
        const next = await new Promise(requestAnimationFrame)
        if (!window.frame.triangles) throw Error('No WebGL triangles during turn')
        if (j === 4) counts = { ...window.frame }
        samples.push(next - last)
        last = next
      }
      window.dispatchEvent(new KeyboardEvent('keyup', { code }))
      const end = JSON.parse(canvas.dataset.view)
      const sorted = samples.toSorted((a, b) => a - b)
      return { renderer, begin, end, ...counts, samples,
        median: (sorted[length / 2 - 1] + sorted[length / 2]) / 2,
        p95: sorted[Math.ceil(length * 0.95) - 1] }
    }, { length, code: market ? 'ArrowLeft' : 'ArrowRight' })
  }
  await turn(12)
  const result = await turn(42)
  await page.close()
  assert.deepEqual(errors, [])
  assert.ok(Math.abs(result.end[3] - result.begin[3]) > 0.2)
  return result
}

const servers = []
try {
  for (const outDir of builds) {
    servers.push(await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } }))
  }
  for (let i = 0; i < 5; i++) {
    for (const [index, server] of servers.entries()) {
      const result = await measure(server.resolvedUrls.local[0])
      if (results.length) assert.deepEqual(result.begin, results[0].begin)
      results.push({ build: builds[index], ...result })
      console.log(builds[index], result.median, result.p95, result.triangles, result.draws)
    }
  }
  await mkdir('output', { recursive: true })
  await writeFile(market ? 'output/turn-market.json' : 'output/turn.json', JSON.stringify(results, null, 2))
} finally {
  await browser.close()
  for (const server of servers) await server.close()
}
