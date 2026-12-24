import { colors, historicalYears } from './eraColors'
import type { MiniatureMessage } from './miniature/worker'

const loading = document.querySelector<HTMLElement>('#loading')!
const bar = loading.querySelector<HTMLElement>('[role="progressbar"]')!

export function setLoaderProgress(fraction: number) {
  const percent = Math.round(fraction * 100)
  bar.style.setProperty('--progress', percent + '%')
  bar.setAttribute('aria-valuenow', String(percent))
}

export function startLoading() {
  const canvas = loading.querySelector<HTMLCanvasElement>('#miniature')!
  const started = performance.timeOrigin + performance.now()
  for (const [key, color] of Object.entries(colors)) loading.style.setProperty('--' + key, color)
  let worker: Worker | undefined
  const send = (message: MiniatureMessage) => worker?.postMessage(message)
  const observer = new ResizeObserver(resize)

  function resize() {
    const width = Math.round(Math.min(1800, canvas.clientWidth * Math.max(1.5, devicePixelRatio)))
    if (width) send({ type: 'resize', width })
  }

  function stop() {
    observer.disconnect()
    worker?.terminate()
    worker = undefined
  }

  function fallback() {
    stop()
    loading.classList.add('simple')
  }

  try {
    if (!canvas.transferControlToOffscreen) fallback()
    else {
      worker = new Worker(new URL('./miniature/worker.ts', import.meta.url), { type: 'module' })
      worker.onerror = fallback
      const surface = canvas.transferControlToOffscreen()
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
      const init: MiniatureMessage = { type: 'init', surface, started, reduced }
      worker.postMessage(init, [surface])
      observer.observe(canvas)
    }
  } catch {
    fallback()
  }

  function progress(era: number, fraction: number) {
    loading.dataset.era = historicalYears[era]
    setLoaderProgress((era + fraction) / historicalYears.length)
    send({ type: 'progress', era, fraction, at: (performance.timeOrigin + performance.now() - started) / 1000 })
  }
  return { progress, stop }
}
