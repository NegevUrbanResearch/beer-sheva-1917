import { type Camera, type Object3D, Vector3 } from 'three'
import { byId } from './scenery'
import { random, type Terrain } from './world'

const rate = 22050
const tau = Math.PI * 2

function rustle(context: AudioContext, seed: number) {
  const rng = random(seed)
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

function clip(context: AudioContext, seconds: number) {
  const buffer = context.createBuffer(1, seconds * rate, rate)
  const samples = buffer.getChannelData(0)
  function add(start: number, duration: number, wave: (time: number) => number) {
    const offset = Math.round(start * rate)
    const count = Math.min(samples.length - offset, Math.round(duration * rate))
    for (let i = 0; i < count; i++) {
      const t = i / rate
      samples[offset + i] += wave(t) * Math.min(1, i / 100, (count - i) / 500)
    }
  }
  return { buffer, add }
}

function birds(context: AudioContext) {
  const song = clip(context, 17)
  for (const start of [1, 6.7, 12.3, 13]) {
    song.add(start, 0.16, t => 0.012 * Math.sin(tau * t * (2190 + 2150 * t)))
    song.add(start + 0.21, 0.18, t => 0.009 * Math.sin(tau * t * (2960 - 2010 * t)))
  }
  return song.buffer
}

function murmur(context: AudioContext, rng: () => number) {
  const crowd = clip(context, 13)
  for (let i = 0; i < 12; i++) {
    const pitch = 91 + rng() * 101
    for (let start = rng(); start < 13;) {
      const duration = 0.12 + rng() * 0.2
      const hz = pitch * (0.88 + rng() * 0.24)
      const inflection = rng() * 60 - 30
      const harmonic = 2 + Math.floor(rng() * 4)
      crowd.add(start, duration, t => {
        const phase = tau * t * (hz + inflection * t)
        const vowel = Math.sin(phase) + Math.sin(phase * harmonic) * 0.55 + Math.sin(phase * 9) * 0.25
        return (vowel + (rng() - 0.5) * 0.2) * Math.sin(Math.PI * t / duration) * 0.0055
      })
      start += duration + (rng() < 0.25 ? rng() * 1.1 : rng() * 0.05)
    }
  }
  return crowd.buffer
}

function hooves(context: AudioContext, rng: () => number) {
  const trot = clip(context, 1)
  for (const start of [0, 0.06, 0.49, 0.55]) {
    const hz = 120 + rng() * 80
    trot.add(start, 0.12, t => 0.08 * Math.exp(-39 * t) *
      (Math.sin(tau * hz * t) + Math.sin(tau * hz * 3.4 * t) * 0.24 + (rng() - 0.5) * 0.55))
  }
  return trot.buffer
}

function steam(context: AudioContext, rng: () => number) {
  const chug = clip(context, 1)
  let air = 0
  for (let i = 0; i < 6; i++) {
    chug.add(i / 6, 0.16, t => {
      air += (2 * rng() - 1 - air) * 0.12
      return Math.exp(-18 * t) * (0.26 * air + 0.048 * Math.sin(tau * t * (82 - 115 * t)))
    })
  }
  const whistle = clip(context, 37)
  for (const [start, duration] of [[3, 1.3], [4.7, 0.52]]) {
    whistle.add(start, duration, t => {
      const phase = tau * (t - 0.003 * (1 - Math.exp(-25 * t)))
      const chord = Math.sin(phase * 362) + 0.6 * Math.sin(phase * 451) + 0.3 * Math.sin(phase * 729)
      return 0.024 * Math.min(1, t * 8, (duration - t) * 3) * (chord + 0.2 * (rng() - 0.5))
    })
  }
  return { chug: chug.buffer, whistle: whistle.buffer }
}

function play(camera: Camera, { world, height }: Terrain, locomotive?: Object3D) {
  const context = new AudioContext()
  const { wind, scenery } = world.config
  const rng = random(scenery.seed)
  const volume = new GainNode(context, { gain: 0 })
  volume.connect(context.destination)
  const voices: { source: AudioBufferSourceNode; panner: PannerNode; gain: GainNode }[] = []
  function loop(buffer: AudioBuffer, near: number, far: number, level = 1, offset = 0) {
    const source = new AudioBufferSourceNode(context, { buffer, loop: true })
    const gain = new GainNode(context, { gain: level })
    const panner = new PannerNode(context, { distanceModel: 'linear', refDistance: near, maxDistance: far })
    source.connect(gain).connect(panner).connect(volume)
    source.start(0, offset)
    voices.push({ source, gain, panner })
    function locate(x: number, y: number, z: number) {
      panner.positionX.value = x
      panner.positionY.value = y
      panner.positionZ.value = z
    }
    function pace(speed: number) {
      source.playbackRate.value = Math.min(2, Math.max(0.5, speed))
      const target = Math.min(1, speed)
      if (target !== level) {
        gain.gain.setTargetAtTime(target, context.currentTime, 0.035)
        level = target
      }
    }
    return { locate, pace, source }
  }

  if (wind) {
    const { points } = byId(world.gardens, wind.garden)
    const leaves = rustle(context, wind.seed)
    for (const [i, [a, b]] of points.entries()) {
      const [c, d] = points[(i + 2) % points.length]
      const x = (3 * a + c) / 4, z = (3 * b + d) / 4
      const y = height(x, z) + wind.height
      const tree = loop(leaves, wind.near, wind.far, 1, i * leaves.duration / points.length)
      tree.source.playbackRate.value = 0.86 + i * 0.09
      tree.locate(x, y, z)
      if (i === 0) loop(birds(context), wind.near, wind.far).locate(x, y, z)
    }
  }
  if (scenery.stalls.length) {
    const chatter = murmur(context, rng)
    const { points } = byId(world.roads, scenery.marketRoad)
    for (const [i, [x, z]] of points.slice(1, 5).entries())
      loop(chatter, 12, 65, 1, i * 3).locate(x, height(x, z) + 1.5, z)
  }
  const horse = loop(hooves(context, rng), 3, 8, 0)
  function railway(engine: Object3D) {
    const sounds = steam(context, rng)
    const exhaust = loop(sounds.chug, 18, 175, 0)
    const whistle = loop(sounds.whistle, 22, 420)
    const previous = engine.position.clone()
    return (dt: number) => {
      const { x, y, z } = engine.position
      exhaust.locate(x, y + 2, z)
      whistle.locate(x, y + 3, z)
      const speed = dt ? previous.distanceTo(engine.position) / dt : 0
      exhaust.pace(speed / 7)
      previous.copy(engine.position)
    }
  }
  const train = locomotive && railway(locomotive)
  const forward = new Vector3(), up = new Vector3()
  function listen(dt: number, rideSpeed: number) {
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
    horse.locate(camera.position.x, camera.position.y - 2, camera.position.z)
    horse.pace(rideSpeed / 5)
    train?.(dt)
  }
  function dispose() {
    for (const { source, gain, panner } of voices) {
      source.stop()
      source.disconnect()
      gain.disconnect()
      panner.disconnect()
    }
    volume.disconnect()
    return context.close()
  }
  volume.gain.setTargetAtTime(1, context.currentTime, 0.15)
  return { context, listen, dispose }
}

export function soundscape(camera: Camera, terrain: Terrain, locomotive?: Object3D) {
  let toggle: HTMLInputElement | undefined
  let mix: ReturnType<typeof play> | undefined
  let activity = true
  function listen(dt: number, rideSpeed: number) {
    if (activity && toggle?.checked) mix?.listen(dt, rideSpeed)
  }
  function sync() {
    if (!activity || !toggle?.checked || document.hidden) return mix?.context.suspend()
    mix ??= play(camera, terrain, locomotive)
    listen(0, 0)
    return mix.context.resume()
  }
  function setActivity(visible: boolean) {
    if (activity === visible) return
    activity = visible
    return sync()
  }
  function connect(input: HTMLInputElement) {
    toggle = input
    toggle.disabled = !window.AudioContext
    toggle.checked = false
    toggle.onchange = sync
    document.addEventListener('visibilitychange', sync)
  }
  function dispose() {
    document.removeEventListener('visibilitychange', sync)
    if (toggle) toggle.onchange = null
    const closing = mix?.dispose()
    mix = undefined
    return closing
  }
  return { listen, connect, setActivity, dispose }
}
