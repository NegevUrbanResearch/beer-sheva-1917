import { type Camera, MathUtils, type Object3D, Vector3 } from 'three'
import { gait } from './gaits'
import { readPreference, savePreference } from './i18n'
import { byId } from './scenery'
import type { Terrain } from './world'

type Loop = 'garden' | 'market' | 'hooves' | 'trot' | 'canter' | 'gallop' | 'turbo' | 'breath' | 'steam' | 'whistle'
type Reaction = 'snort' | 'crunch'
type Recording = Loop | Reaction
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

function play(context: AudioContext, camera: Camera, { world, height }: Terrain, locomotive?: Object3D) {
  const { gardenBirds, marketVoices, scenery } = world.config
  const volume = new GainNode(context, { gain: 0 })
  volume.connect(context.destination)
  const voices = new Map<Loop, Voice[]>()
  const pending = new Set<Loop>()
  let retired = false

  async function load(name: Loop, group: Voice[]) {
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

  function loop(name: Loop, near: number, far: number, level = 1, phase = 0) {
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
    function mix(target: number, rate = 1) {
      source.playbackRate.value = rate
      if (target !== level) {
        gain.gain.setTargetAtTime(target, context.currentTime, 0.035)
        level = target
      }
    }
    return { locate, mix }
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
  const walk = loop('hooves', 3, 8, 0)
  const trot = loop('trot', 3, 8, 0)
  const canter = loop('canter', 3, 8, 0)
  const gallop = loop('gallop', 3, 8, 0)
  const turbo = loop('turbo', 3, 8, 0)
  const breath = loop('breath', 3, 8, 0)
  const horse = [walk, trot, canter, gallop, turbo, breath]
  let mounted = false
  function ride(speed: number, riding: boolean) {
    if (riding && !mounted) {
      recording(context, 'snort')
      recording(context, 'crunch')
    }
    mounted = riding
    const { x, y, z } = camera.position
    for (const voice of horse) voice.locate(x, y - 2, z)
    const levels = gait(speed)
    walk.mix(levels.walk)
    trot.mix(levels.trot)
    canter.mix(levels.canter)
    gallop.mix(levels.gallop)
    turbo.mix(levels.turbo)
    breath.mix(levels.breath)
  }
  function railway(engine: Object3D) {
    const exhaust = loop('steam', 18, 175, 0)
    const whistle = loop('whistle', 22, 420)
    const previous = engine.position.clone()
    return (dt: number) => {
      const { x, y, z } = engine.position
      exhaust.locate(x, y + 2, z)
      whistle.locate(x, y + 3, z)
      const pace = dt ? previous.distanceTo(engine.position) / (dt * 7) : 0
      exhaust.mix(Math.min(1, pace), MathUtils.clamp(pace, 0.84, 1.16))
      previous.copy(engine.position)
    }
  }
  const train = locomotive && railway(locomotive)
  const forward = new Vector3(), up = new Vector3()
  function listen(dt: number, rideSpeed: number, riding: boolean) {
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
    ride(rideSpeed, riding)
    train?.(dt)
  }
  let reaction: { source: AudioBufferSourceNode; gain: GainNode } | undefined
  function silenceReaction() {
    if (!reaction) return
    const { source, gain } = reaction
    source.onended = null
    source.stop()
    source.disconnect()
    gain.disconnect()
    reaction = undefined
  }
  function react(cue: Reaction) {
    const buffer = recordings.get(cue)
    if (!(buffer instanceof AudioBuffer) || context.state !== 'running') return
    silenceReaction()
    const source = new AudioBufferSourceNode(context, { buffer })
    const gain = new GainNode(context, { gain: cue === 'snort' ? 0.65 : 1 })
    reaction = { source, gain }
    source.onended = silenceReaction
    source.connect(gain).connect(volume)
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
    silenceReaction()
    if (context.state !== 'running') return disconnect()
    fade(0)
    setTimeout(disconnect, fadeSeconds * 1000)
  }
  fade(1)
  return { resume, listen, react, silenceReaction, dispose }
}

export function soundscape(camera: Camera, terrain: Terrain, locomotive?: Object3D) {
  let toggle: HTMLInputElement | undefined
  let mix: ReturnType<typeof play> | undefined
  let activity = true
  function listen(dt: number, rideSpeed: number, riding = false) {
    if (activity && toggle?.checked) mix?.listen(dt, rideSpeed, riding)
  }
  function react(cue: Reaction) {
    if (activity && toggle?.checked && !document.hidden) mix?.react(cue)
  }
  function sync() {
    if (!toggle || !sharedContext) return
    if (!activity || !toggle.checked || document.hidden) {
      mix?.silenceReaction()
      return sharedContext.suspend()
    }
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
