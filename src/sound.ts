import { type Camera, Vector3 } from 'three'
import { random, type Terrain } from './world'

function rustle(context: AudioContext) {
  const rng = random(1917)
  const rate = 22050
  const buffer = context.createBuffer(1, 21 * rate, rate)
  const samples = buffer.getChannelData(0)
  let air = 0,
    low = 0,
    foliage = 0
  let gust = 0,
    flutter = 0,
    strength = 0,
    shimmer = 0
  for (let i = 0; i < samples.length; i++) {
    if (rng() < 1 / 29000) gust = rng() ** 2
    if (rng() < 1 / 900) flutter = rng() ** 2
    strength += (gust - strength) * 0.00008
    shimmer += (flutter - shimmer) * 0.004
    const noise = 2 * rng() - 1
    air += (foliage - air) * 0.08
    low += (air - low) * 0.017
    foliage += (noise - foliage) * 0.46
    const wind = (air - low) * (0.055 + 0.12 * strength)
    const leaves = (foliage - air) * (0.008 + 0.115 * strength * shimmer)
    samples[i] = (wind + leaves) * Math.min(1, i / 2000, (samples.length - i) / 2000)
  }
  return buffer
}

function playGarden(context: AudioContext, { world, height }: Terrain) {
  const { points } = world.gardens.find(({ kind }) => kind === 'garden')!
  const buffer = rustle(context)
  const volume = new GainNode(context, { gain: 0 })
  volume.connect(context.destination)
  volume.gain.setTargetAtTime(1, context.currentTime, 0.15)
  for (const [i, [a, b]] of points.entries()) {
    const [c, d] = points[(i + 2) % points.length]
    const x = (3 * a + c) / 4,
      z = (3 * b + d) / 4
    const panner = new PannerNode(context, {
      positionX: x,
      positionY: height(x, z) + 2.5,
      positionZ: z,
      distanceModel: 'linear',
      refDistance: 10,
      maxDistance: 105,
    })
    const source = new AudioBufferSourceNode(context, { buffer, loop: true, playbackRate: 0.86 + i * 0.09 })
    source.connect(panner).connect(volume)
    source.start(0, (i * buffer.duration) / points.length)
  }
}

export function gardenSound(camera: Camera, terrain: Terrain) {
  const toggle = document.querySelector<HTMLInputElement>('#sound')!
  const forward = new Vector3(),
    up = new Vector3()
  toggle.disabled = !window.AudioContext
  let context: AudioContext | undefined
  function listen() {
    if (!context || !toggle.checked) return
    const { listener } = context
    forward.set(0, 0, -1).applyQuaternion(camera.quaternion)
    up.set(0, 1, 0).applyQuaternion(camera.quaternion)
    listener.positionX.value = camera.position.x
    listener.positionY.value = camera.position.y
    listener.positionZ.value = camera.position.z
    listener.forwardX.value = forward.x
    listener.forwardY.value = forward.y
    listener.forwardZ.value = forward.z
    listener.upX.value = up.x
    listener.upY.value = up.y
    listener.upZ.value = up.z
  }
  function sync() {
    if (!toggle.checked || document.hidden) return context?.suspend()
    if (!context) {
      context = new AudioContext()
      playGarden(context, terrain)
    }
    listen()
    return context.resume()
  }
  toggle.onchange = sync
  document.addEventListener('visibilitychange', sync)
  return listen
}
