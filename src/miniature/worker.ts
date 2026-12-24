import { createMiniature } from './index'

export type MiniatureMessage =
  | { type: 'init', surface: OffscreenCanvas, started: number, reduced: boolean }
  | { type: 'resize', width: number }
  | { type: 'progress', era: number, fraction: number, at: number }

let canvas: OffscreenCanvas
let city: ReturnType<typeof createMiniature>
let started: number
let reduced: boolean
let era = 0

function draw() {
  city.draw(reduced ? era * 5 + 4 : (performance.timeOrigin + performance.now() - started) / 1000)
}

function animate() {
  draw()
  requestAnimationFrame(animate)
}

self.onmessage = ({ data }: MessageEvent<MiniatureMessage>) => {
  switch (data.type) {
    case 'init':
      canvas = data.surface
      started = data.started
      reduced = data.reduced
      city = createMiniature(canvas.getContext('2d')!)
      if (reduced) {
        city.progress(0, 1, 0)
        draw()
      } else animate()
      break
    case 'resize':
      if (canvas.width !== data.width) {
        canvas.width = data.width
        canvas.height = Math.round(data.width * 822 / 1610)
        draw()
      }
      break
    case 'progress':
      if (!reduced) city.progress(data.era, data.fraction, data.at)
      else if (era !== data.era) {
        era = data.era
        city.progress(era, 1, era * 5)
        draw()
      }
      break
    default: {
      const unexpected: never = data
      throw Error('Unknown miniature message ' + unexpected)
    }
  }
}
