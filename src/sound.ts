import { type Camera, type Object3D, Vector3 } from 'three'
import { readPreference, savePreference } from './i18n'
import { byId } from './scenery'
import type { Terrain } from './world'

type Recording = 'garden' | 'market' | 'hooves' | 'steam' | 'whistle'
type Reaction = 'snort' | 'crunch'
type Voice = { source: AudioBufferSourceNode; panner: PannerNode; gain: GainNode; phase: number }

const fadeSeconds = 0.35
const recordings = new Map<Recording, AudioBuffer | Promise<AudioBuffer>>()
let sharedContext: AudioContext | undefined
let enabled = readPreference('br7-sound') !== '0'

function recording(context: AudioContext, name: Recording) {
  const cached = recordings.get(name)
  if (cached) return cached
  const pending = fetch('./sounds/' + name + '.mp3').then(async response => {
    if (!response.ok) throw Error(response.statusText)
    return context.decodeAudioData(await response.arrayBuffer())
  })
  recordings.set(name, pending)
  pending.then(buffer => recordings.set(name, buffer), () => recordings.delete(name))
  return pending
}

function horseReaction(context: AudioContext, cue: Reaction) {
  const rate = context.sampleRate
  const duration = cue === 'crunch' ? 0.55 : 0.68
  const buffer = context.createBuffer(1, Math.round(rate * duration), rate)
  const samples = buffer.getChannelData(0)
  if (cue === 'crunch') {
    for (const [start, level, tone] of [[0, 0.4, 0.72], [0.035, 0.34, 0.61], [0.073, 0.26, 0.5],
      [0.13, 0.18, 0.22], [0.315, 0.23, 0.23], [0.359, 0.19, 0.15], [0.418, 0.12, 0.28]]) {
      let pulp = 0, crack = 1
      const first = Math.round(start * rate)
      for (let i = first; i < (start + 0.11) * rate; i++) {
        const t = (i - first) / rate
        if (Math.random() < 0.012) crack = Math.exp(-20 * t)
        crack *= 0.989
        pulp += tone * (Math.random() * 2 - 1 - pulp)
        const snap = Math.sin(2 * Math.PI * t * (590 * tone + 135)) * Math.exp(-166 * t)
        samples[i] += level * (0.34 * snap + pulp * (crack + 0.22 * Math.exp(-22 * t)))
      }
    }
  } else {
    let breath = 0, low = 0, band = 0
    for (let i = 0; i < samples.length; i++) {
      const t = i / rate
      const fade = 1 - t / duration
      const flutter = 0.5 + 0.5 * Math.sin(2 * Math.PI * t * (25 - 10 * t) + 0.37 * Math.sin(54 * t))
      const noise = Math.random() * 2 - 1
      breath += 0.24 * (noise - breath)
      const resonance = 2 * Math.PI * (130 + 232 * fade) / rate
      low += resonance * band
      band += resonance * (noise - low - 0.26 * band)
      const snort = 0.28 * breath * (0.72 + flutter) + 0.58 * low * (0.1 + flutter)
      samples[i] = Math.min(1, t * 22) * fade * Math.tanh(snort)
    }
  }
  return buffer
}

function play(context: AudioContext, camera: Camera, { world, height }: Terrain, locomotive?: Object3D) {
  const { gardenBirds, marketVoices, scenery } = world.config
  const volume = new GainNode(context, { gain: 0 })
  volume.connect(context.destination)
  const voices = new Map<Recording, Voice[]>()
  const pending = new Set<Recording>()
  let retired = false

  async function load(name: Recording, group: Voice[]) {
    if (pending.has(name) || group[0].source.buffer) return
    pending.add(name)
    try {
      const clip = recording(context, name)
      const buffer = clip instanceof AudioBuffer ? clip : await clip
      if (retired) return
      for (const { source, phase } of group) {
        source.buffer = buffer
        source.start(context.currentTime, phase * buffer.duration)
      }
    } catch (error) {
      if (!retired) console.warn('Unable to play ' + name, error)
    } finally {
      pending.delete(name)
    }
  }

  function loop(name: Recording, near: number, far: number, level = 1, phase = 0) {
    const source = new AudioBufferSourceNode(context, { loop: true })
    const gain = new GainNode(context, { gain: level })
    const panner = new PannerNode(context, { distanceModel: 'linear', refDistance: near, maxDistance: far })
    source.connect(gain).connect(panner).connect(volume)
    const group = voices.get(name) ?? []
    group.push({ source, panner, gain, phase })
    voices.set(name, group)
    function locate(x: number, y: number, z: number) {
      panner.positionX.value = x
      panner.positionY.value = y
      panner.positionZ.value = z
    }
    function pace(speed: number, maxRate = 1.16) {
      const rate = Math.min(maxRate, Math.max(0.84, speed))
      source.playbackRate.value = rate
      const target = Math.min(1, speed)
      if (target !== level) {
        gain.gain.setTargetAtTime(target, context.currentTime, 0.035)
        level = target
      }
    }
    return { locate, pace }
  }

  if (gardenBirds) {
    const { garden, near, far, height: perch } = gardenBirds
    const { points } = byId(world.gardens, garden)
    const x = points.reduce((sum, p) => sum + p[0], 0) / points.length
    const z = points.reduce((sum, p) => sum + p[1], 0) / points.length
    loop('garden', near, far).locate(x, height(x, z) + perch, z)
  }
  if (marketVoices) {
    for (const [i, { at: [x, z], height: voiceHeight, near, far }] of marketVoices.entries())
      loop('market', near, far, 1, i / marketVoices.length).locate(x, height(x, z) + voiceHeight, z)
  } else if (scenery.stalls.length) {
    const { points } = byId(world.roads, scenery.marketRoad)
    const stalls = points.slice(1, 5)
    for (const [i, [x, z]] of stalls.entries())
      loop('market', 12, 48, 1, i / stalls.length).locate(x, height(x, z) + 1.5, z)
  }
  const horse = loop('hooves', 3, 8, 0)
  function railway(engine: Object3D) {
    const exhaust = loop('steam', 18, 175, 0)
    const whistle = loop('whistle', 22, 420)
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
    horse.pace(rideSpeed / 5, 1.16 + Math.min(0.25, Math.max(0, rideSpeed - 15.25) * 0.025))
    train?.(dt)
  }
  function react(cue: Reaction) {
    const source = new AudioBufferSourceNode(context, { buffer: horseReaction(context, cue) })
    source.connect(volume)
    source.start()
  }
  function resume() {
    const ready = context.resume()
    for (const [name, group] of voices) void load(name, group)
    return ready
  }
  function fade(target: number) {
    const now = context.currentTime
    const gain = volume.gain
    const level = gain.value
    gain.cancelScheduledValues(now)
    gain.setValueAtTime(level, now)
    gain.linearRampToValueAtTime(target, now + fadeSeconds)
  }
  function disconnect() {
    for (const group of voices.values()) {
      for (const { source, gain, panner } of group) {
        if (source.buffer) source.stop()
        source.disconnect()
        gain.disconnect()
        panner.disconnect()
      }
    }
    volume.disconnect()
  }
  function dispose() {
    retired = true
    if (context.state !== 'running') return disconnect()
    fade(0)
    setTimeout(disconnect, fadeSeconds * 1000)
  }
  fade(1)
  return { resume, listen, react, dispose }
}

export function soundscape(camera: Camera, terrain: Terrain, locomotive?: Object3D) {
  let toggle: HTMLInputElement | undefined
  let mix: ReturnType<typeof play> | undefined
  let activity = true
  function listen(dt: number, rideSpeed: number) {
    if (activity && toggle?.checked) mix?.listen(dt, rideSpeed)
  }
  function react(cue: Reaction) {
    if (activity && toggle?.checked && !document.hidden) mix?.react(cue)
  }
  function sync() {
    if (!toggle || !sharedContext) return
    if (!activity || !toggle.checked || document.hidden) return sharedContext.suspend()
    mix ??= play(sharedContext, camera, terrain, locomotive)
    listen(0, 0)
    return mix.resume()
  }
  function setActivity(visible: boolean) {
    if (activity === visible) return
    activity = visible
    return sync()
  }
  function connect(input: HTMLInputElement, signal: AbortSignal) {
    input.disabled = !window.AudioContext || terrain.world.config.silent === true
    input.checked = enabled && !input.disabled
    if (input.disabled) return
    toggle = input
    const gestures = ['pointerdown', 'pointerup', 'keydown', 'click']
    function unlock(event?: Event) {
      if (event?.type === 'pointerdown' && event instanceof PointerEvent && event.pointerType !== 'mouse') return
      if (event?.target instanceof Element && event.target.closest('#speaker, #sound-option')) return
      for (const type of gestures) window.removeEventListener(type, unlock, true)
      if (input.checked) sharedContext ??= new AudioContext({ sampleRate: 24000 })
      void sync()
    }
    input.addEventListener('change', () => {
      enabled = input.checked
      savePreference('br7-sound', enabled ? '1' : '0')
      unlock()
    }, { signal })
    document.addEventListener('visibilitychange', sync, { signal })
    signal.addEventListener('abort', dispose, { once: true })
    if (enabled && !sharedContext) {
      for (const type of gestures) window.addEventListener(type, unlock, { signal, capture: true })
    } else void sync()
  }
  function dispose() {
    toggle = undefined
    activity = true
    mix?.dispose()
    mix = undefined
  }
  return { listen, react, connect, setActivity, dispose }
}
