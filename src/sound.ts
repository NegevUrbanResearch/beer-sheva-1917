import { type Camera, Vector3 } from 'three'
import { byId } from './scenery'
import { random, type Terrain } from './world'

function rustle(context: AudioContext, seed: number) {
  const rng = random(seed)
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
  const zone = world.config.wind
  if (!zone) return
  const { points } = byId(world.gardens, zone.garden)
  const buffer = rustle(context, zone.seed)
  const voices: { source: AudioBufferSourceNode; panner: PannerNode }[] = []
  const volume = new GainNode(context, { gain: 0 })
  volume.connect(context.destination)
  volume.gain.setTargetAtTime(1, context.currentTime, 0.15)
  for (const [i, [a, b]] of points.entries()) {
    const [c, d] = points[(i + 2) % points.length]
    const x = (3 * a + c) / 4,
      z = (3 * b + d) / 4
    const panner = new PannerNode(context, {
      positionX: x,
      positionY: height(x, z) + zone.height,
      positionZ: z,
      distanceModel: 'linear',
      refDistance: zone.near,
      maxDistance: zone.far,
    })
    const source = new AudioBufferSourceNode(context, { buffer, loop: true, playbackRate: 0.86 + i * 0.09 })
    voices.push({ source, panner })
    source.connect(panner).connect(volume)
    source.start(0, (i * buffer.duration) / points.length)
  }
  return () => {
    for (const { source, panner } of voices) {
      source.stop()
      source.disconnect()
      panner.disconnect()
    }
    volume.disconnect()
  }
}

export function gardenSound(camera: Camera, terrain: Terrain) {
  let toggle: HTMLInputElement | undefined
  let stop: (() => void) | undefined
  const forward = new Vector3(),
    up = new Vector3()
  let context: AudioContext | undefined
  function listen() {
    if (!context || !toggle?.checked) return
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
    if (!toggle?.checked || document.hidden) return context?.suspend()
    if (!context) {
      context = new AudioContext()
      stop = playGarden(context, terrain)
    }
    listen()
    return context.resume()
  }
  function connect(input: HTMLInputElement) {
    toggle = input
    toggle.disabled = !window.AudioContext || !terrain.world.config.wind
    toggle.checked = false
    toggle.onchange = sync
    document.addEventListener('visibilitychange', sync)
  }
  function dispose() {
    document.removeEventListener('visibilitychange', sync)
    if (toggle) toggle.onchange = null
    stop?.()
    return context?.close()
  }
  return { listen, connect, dispose }
}
