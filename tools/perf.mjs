import { writeFile, mkdir } from 'node:fs/promises'
import { dirname } from 'node:path'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const args = process.argv.slice(2)
function flag(name) {
  return args.includes(name)
}
function option(name, fallback) {
  const index = args.indexOf(name)
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback
}

const mobile = flag('--mobile')
const walkthrough = flag('--walkthrough')
const throttle = Number(option('--throttle', '1'))
const seconds = Number(option('--seconds', '16'))
const outPath = option('--out', '')
const query = option('--query', '')

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'silent' })
const url = server.resolvedUrls.local[0] + query
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'],
})
const context = await browser.newContext(
  mobile
    ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true }
    : { viewport: { width: 1440, height: 900 } },
)
const page = await context.newPage()

await page.addInitScript(showWalkthrough => {
  if (!showWalkthrough) localStorage.setItem('br7-walkthrough-seen', '1')
  const w = window
  w.__perf = {
    frames: [],
    long: [],
    draws: 0,
    links: 0,
    loaderHiddenAt: null,
    flightStartAt: null,
    prewarmLog: [],
  }
  const origLog = console.info.bind(console)
  console.info = (...items) => {
    const text = items.join(' ')
    if (text.includes('prewarm')) w.__perf.prewarmLog.push([Math.round(performance.now()), text])
    origLog(...items)
  }
  new PerformanceObserver(list => {
    for (const entry of list.getEntries()) {
      w.__perf.long.push([Math.round(entry.startTime), Math.round(entry.duration)])
    }
  }).observe({ type: 'longtask', buffered: true })
  const proto = WebGL2RenderingContext.prototype
  for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
    const original = proto[name]
    proto[name] = function (...params) {
      w.__perf.draws++
      return original.apply(this, params)
    }
  }
  const linkProgram = proto.linkProgram
  proto.linkProgram = function (program) {
    w.__perf.links++
    return linkProgram.call(this, program)
  }
  let last = 0
  const tick = now => {
    if (last) w.__perf.frames.push([Math.round(now), +(now - last).toFixed(1), w.__perf.draws])
    w.__perf.draws = 0
    last = now
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}, walkthrough)

const cdp = await context.newCDPSession(page)
if (throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle })

const t0 = Date.now()
await page.goto(url)
await page.waitForFunction(() => document.querySelector('#loading')?.hidden === true, null, { timeout: 180000 })
const readyMs = Date.now() - t0
await page.evaluate(() => {
  window.__perf.loaderHiddenAt = Math.round(performance.now())
})

if (walkthrough) {
  const waitMs = Math.max(2000, seconds * 1000)
  await page.waitForFunction(
    () => {
      const ds = document.querySelector('canvas')?.dataset
      if (!ds) return false
      if (ds.warmEras) {
        const list = ds.warmEras.split(',').filter(Boolean)
        return list.length >= 3
      }
      return false
    },
    null,
    { timeout: waitMs },
  ).catch(() => {})
  const beforeClose = await page.evaluate(() => ({
    open: Boolean(document.querySelector('#walkthrough')?.open),
    warmEras: document.querySelector('canvas')?.dataset.warmEras ?? null,
    now: Math.round(performance.now()),
  }))
  console.log('walkthroughBeforeClose:', JSON.stringify(beforeClose))
  if (beforeClose.open) {
    await page.evaluate(() => {
      window.__perf.flightStartAt = Math.round(performance.now())
    })
    await page.click('#start-exploring')
    await page.waitForTimeout(7000)
  }
} else {
  await page.waitForTimeout(seconds * 1000)
}

const perf = await page.evaluate(() => {
  const canvas = document.querySelector('canvas')
  const gl = canvas.getContext('webgl2')
  const dbg = gl?.getExtension('WEBGL_debug_renderer_info')
  return {
    ...window.__perf,
    gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : null,
    canvas: [canvas.width, canvas.height],
    warmEras: canvas.dataset.warmEras ?? null,
    now: Math.round(performance.now()),
    heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null,
  }
})

const afterStart = perf.flightStartAt ?? perf.loaderHiddenAt ?? 0
const postLong = perf.long.filter(([start]) => start >= afterStart)
const postLong100 = postLong.filter(([, duration]) => duration > 100)
const postLong200 = postLong.filter(([, duration]) => duration > 200)
const maxPostLong = postLong.reduce((max, [, duration]) => Math.max(max, duration), 0)
const post15sLong = perf.long.filter(([start]) => start >= afterStart && start < afterStart + 15000)
const maxPost15sLong = post15sLong.reduce((max, [, duration]) => Math.max(max, duration), 0)

const buckets = []
for (let s = 0; s < perf.now / 1000; s += 2) {
  const slice = perf.frames.filter(([t]) => t >= s * 1000 && t < (s + 2) * 1000)
  if (!slice.length) continue
  const intervals = slice.map(x => x[1]).sort((a, b) => a - b)
  const p50 = intervals[intervals.length >> 1]
  const max = intervals.at(-1)
  const draws = Math.max(...slice.map(x => x[2]))
  buckets.push(`${s}-${s + 2}s n=${slice.length} p50=${p50} max=${max} draws=${draws}`)
}

const lines = [
  JSON.stringify({
    mobile,
    walkthrough,
    throttle,
    seconds,
    readyMs,
    loaderHiddenAt: perf.loaderHiddenAt,
    flightStartAt: perf.flightStartAt,
    gpu: perf.gpu,
    canvas: perf.canvas,
    programsLinked: perf.links,
    heapMB: perf.heapMB,
    warmEras: perf.warmEras,
  }),
  `all long>150ms: ${perf.long.filter(([, d]) => d > 150).map(l => l.join('+')).join(' ') || 'none'}`,
  `post-loader long>100ms (start>=${afterStart}): ${postLong100.map(l => l.join('+')).join(' ') || 'none'}`,
  `post-loader long>200ms: ${postLong200.map(l => l.join('+')).join(' ') || 'none'}`,
  `maxPostLongMs=${maxPostLong} maxPost15sLongMs=${maxPost15sLong} totalLongMs=${perf.long.reduce((a, [, d]) => a + d, 0)}`,
  ...buckets,
]
const report = lines.join('\n')
console.log(report)
if (outPath) {
  await mkdir(dirname(outPath), { recursive: true })
  await writeFile(outPath, report + '\n')
}

await browser.close()
await server.close()
process.exit(0)
