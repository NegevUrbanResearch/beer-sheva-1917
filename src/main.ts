import * as T from 'three'
import { createRenderer, createEraLayer, type EraLayer } from './scene'
import { mountLighting } from './lighting'
import { endings, type Turbo } from './mount'
import { strideRate } from './gaits'
import { eras, type View } from './world'
import { streets } from '../data/streets.json'
import streetUrl from '../data/streets.json?url'
import { album } from './album'
import { destinations, mapView, townMap, type Place } from './map'
import { civicGarden } from './garden'
import { eraLabel, initLanguage, onLanguageChange, placeText, t } from './i18n'
import { walkthrough } from './walkthrough'
import { aerial } from './evolution'
import { guidedTour } from './tour'

const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
const loading = document.querySelector<HTMLElement>('#loading')!
const loadingText = loading.querySelector<HTMLElement>('.loader-text')!
const loadingBar = loading.querySelector<HTMLElement>('[role="progressbar"]')!
const walkthroughDialog = document.querySelector<HTMLDialogElement>('#walkthrough')!
const menu = document.querySelector<HTMLDialogElement>('#menu')!
const hint = document.querySelector<HTMLElement>('#hint')!
const $ = (id: string) => document.getElementById(id)!

type Time = 'day' | 'golden' | 'night'

function setLoaderProgress(fraction: number) {
  const pct = Math.round(T.MathUtils.clamp(fraction, 0, 1) * 100)
  loadingBar.style.setProperty('--progress', pct + '%')
  loadingBar.setAttribute('aria-valuenow', String(pct))
}

function showLoader(fraction = 0) {
  loading.classList.remove('failed')
  loadingText.textContent = t('loading')
  setLoaderProgress(fraction)
  loading.hidden = false
  if (menu.open && typeof loading.showPopover === 'function' && !loading.hasAttribute('popover')) {
    loading.setAttribute('popover', 'manual')
    try { loading.showPopover() } catch { /* already open */ }
  }
}

function hideLoader() {
  if (loading.hasAttribute('popover')) {
    try { loading.hidePopover() } catch { /* not open */ }
    loading.removeAttribute('popover')
  }
  loading.hidden = true
}

function paint() {
  if (structural || capture) return Promise.resolve()
  return new Promise<void>(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)))
}

export async function warmLayer(
  layer: EraLayer,
  graphics: ReturnType<typeof createRenderer>,
  time: Time,
  step: (fraction: number) => Promise<void>,
) {
  if (structural || capture) {
    await step(1)
    return
  }
  layer.sky(layer.camera)
  layer.animate(0)
  await layer.lighting.warm?.(time)
  await step(0.95)
  graphics.post.offscreen(() => graphics.renderer.render(layer.scene, layer.camera))
  await step(1)
}

const modes = {
  walk: { eye: 1.68, speed: 2.05, fast: 6.1, hint: 'walkHint' },
  ride: { eye: 2.25, speed: 2.05 * 2.5, fast: 6.1 * 2.5, hint: 'rideHint' },
  fly: { eye: 1.68, speed: 27, fast: 104, hint: 'flyHint' },
} as const
const turboPace = { speed: 10, fast: 25 }
type Mode = keyof typeof modes

const params = new URLSearchParams(location.search)
const structural = params.has('structural')
const capture = params.has('capture')
const showPerf = params.has('perf')
let resolutionScale = 1
let resolutionSteps = 0

const perfHud = showPerf ? (() => {
  const el = document.createElement('div')
  el.dir = 'ltr'
  el.style.cssText = [
    'position:fixed',
    'bottom:6px',
    'left:50%',
    'transform:translateX(-50%)',
    'z-index:9999',
    'pointer-events:none',
    'padding:2px 8px',
    'border-radius:999px',
    'background:rgba(12,18,16,0.78)',
    'color:#e8f2ec',
    'font:11px/1.3 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace',
    'letter-spacing:0.01em',
    'white-space:nowrap',
  ].join(';')
  el.textContent = '-- FPS'
  document.body.append(el)
  return el
})() : undefined

function median(values: number[]) {
  const sorted = values.slice().sort((a, b) => a - b)
  const mid = sorted.length >> 1
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) * 0.5
}

function baseDensity(w: number, h: number) {
  return Math.min(devicePixelRatio, 2, Math.sqrt(3_700_000 / Math.max(1, w * h)))
}

function targetDensity(w: number, h: number) {
  const base = baseDensity(w, h)
  return base * Math.max(resolutionScale, Math.min(1, 1 / base))
}

type Pose = { x: number; z: number; agl: number; yaw: number; pitch: number; mode: Mode; turbo: Turbo }

function explore(renderer: T.WebGLRenderer, layer: EraLayer, options: {
  signal: AbortSignal; pose?: Pose; intro?: boolean; eras: string[]; select: (id: string) => Promise<boolean>
}) {
  const { camera, daily, terrain, sky, solid, floor, animate, trains, sound } = layer
  const { signal } = options
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const { height, world } = terrain
  const toggle = document.querySelector<HTMLInputElement>('#sound')!
  const speaker = $('speaker')
  for (const section of document.querySelectorAll<HTMLElement>('[data-era]'))
    section.hidden = section.dataset.era !== world.era
  $('sound-option').hidden = Boolean(world.config.silent)
  $('sound-help').hidden = Boolean(world.config.silent)
  speaker.addEventListener('click', () => toggle.click(), { signal })
  toggle.addEventListener('change', () => speaker.setAttribute('aria-pressed', String(toggle.checked)), { signal })
  $('train-help').hidden = !trains
  let photo: View | undefined
  let viewDirty = true
  const lighting = structural || capture ? undefined : mountLighting(signal, () => { viewDirty = true })
  const changes = lighting && aerial(layer, signal, () => { viewDirty = true })
  $('journeys').hidden = !changes
  $('map-evolution').hidden = !changes
  function renderFrame(dt: number) {
    layer.lighting.renderFrame(
      lighting?.time ?? 'day', structural || capture || !!photo, !reduced.matches, dt, structural || capture,
    )
  }
  let currentDensity = 1
  function projectPhoto(view: View) {
    const { width, height, caption, fov } = view
    if (capture) {
      currentDensity = Math.max(1, 2048 / width)
      renderer.setDrawingBufferSize(width, height + caption, currentDensity)
      camera.fov = fov
      camera.setViewOffset(width, height, 0, 0, width, height + caption)
      return
    }
    const scan = $('archive').getBoundingClientRect()
    const imageHeight = scan.height * height / (height + caption)
    const focal = imageHeight / (2 * Math.tan(T.MathUtils.degToRad(fov / 2)))
    const w = canvas.clientWidth, h = canvas.clientHeight
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(h / (2 * focal)))
    camera.setViewOffset(w, h, (w - scan.width) / 2 - scan.left, (h - imageHeight) / 2 - scan.top, w, h)
  }
  function resize() {
    viewDirty = true
    const w = canvas.clientWidth, h = canvas.clientHeight
    currentDensity = targetDensity(w, h)
    if (canvas.width !== Math.floor(w * currentDensity) || canvas.height !== Math.floor(h * currentDensity))
      renderer.setDrawingBufferSize(w, h, currentDensity)
    if (photo) return projectPhoto(photo)
    camera.aspect = w / h
    camera.fov = T.MathUtils.clamp(65 / Math.sqrt(camera.aspect), 65, 76)
    camera.updateProjectionMatrix()
  }
  addEventListener('resize', resize, { signal })
  resize()
  const mini = document.querySelector<HTMLCanvasElement>('#map')!
  let map = mapView(world, mini, streets, trains?.locomotive.position)
  const places = destinations(world)
  const atlas = townMap(world, places, trains?.locomotive.position, flyTo, { ...options, signal })
  let trackTrain: (() => void) | undefined
  const unfollow = $('unfollow')
  const orbit = new T.Vector2()
  let destination: Place | undefined
  const garden = civicGarden(world)
  const p = new T.Vector3()
  let horse: ReturnType<typeof layer.ridingHorse> | undefined
  const turboButton = $('turbo')
  let turbo: Turbo = options.pose?.turbo ?? { phase: 'off', time: 0, ridden: 0 }
  let mode: Mode = options.pose?.mode ?? 'walk'
  let eye: number = modes.walk.eye
  let stride = 0
  const keys = new Set<string>()
  const stick = new T.Vector2()
  const velocity = new T.Vector3()
  let yaw = 0,
    pitch = 0,
    hideAt = 0
  function clearObstacle() {
    if (!solid(p.x, p.z)) return
    for (let d = 1; d <= 65; d++)
      for (let a = 0; a < 6.28; a += 0.28) {
        const x = p.x + d * Math.cos(a), z = p.z + d * Math.sin(a)
        if (!solid(x, z)) {
          p.x = x
          p.z = z
          return
        }
      }
  }
  function setTurbo(phase: Turbo['phase']) {
    turbo = { phase, time: 0, ridden: 0 }
    turboButton.toggleAttribute('data-animating', phase !== 'off')
    turboButton.setAttribute('aria-pressed', String(phase === 'offer'))
    viewDirty = true
  }
  function toggleTurbo() {
    if (mode !== 'ride' || transition) return
    if (turbo.phase !== 'offer') setTurbo('offer')
    else setTurbo(turbo.ridden >= 12 ? 'bite' : 'withdraw')
  }
  function updateTurbo(dt: number, speed: number) {
    const { phase, time } = turbo
    if (phase === 'off') return
    turbo.time += dt
    if (phase === 'offer') {
      if (speed > 0.1) turbo.ridden += dt
      return
    }
    const { cue, duration, sound: reaction } = endings[phase]
    if (time < cue && turbo.time >= cue) {
      sound.react(reaction)
      viewDirty = true
    }
    if (turbo.time >= duration) setTurbo('off')
  }
  function setMode(next: Mode, easeHeight = false) {
    const feet = p.y - eye
    if (!easeHeight || mode === 'fly' || reduced.matches) eye = modes[next].eye
    if (next === 'ride' && !structural) horse = layer.ridingHorse()
    if (mode !== next) setTurbo('off')
    turboButton.hidden = next !== 'ride'
    viewDirty = true
    mode = next
    velocity.set(0, 0, 0)
    if (mode !== 'fly') {
      changes?.set(false)
      clearObstacle()
      p.y = floor(p.x, p.z, feet) + eye
      pitch = T.MathUtils.clamp(pitch, -0.29, 0.38)
    }
    for (const id of Object.keys(modes)) $(id).setAttribute('aria-pressed', String(mode === id))
    $('vertical').hidden = mode !== 'fly'
    hint.textContent = t(modes[mode].hint)
    hint.style.opacity = '1'
    hideAt = performance.now() + 7800
  }
  function bearing({ at, target }: Place) {
    return Math.atan2(at[0] - target[0], at[1] - target[1])
  }
  function visit(place: Place) {
    const { at, altitude, tilt } = place
    if (place.train) trains?.show(place.train, reduced.matches)
    const next = altitude ? 'fly' : mode === 'ride' ? 'ride' : 'walk'
    eye = modes[next].eye
    p.set(at[0], height(...at) + (altitude ?? eye), at[1])
    yaw = bearing(place)
    pitch = tilt
    setMode(next)
    destination = place
    menu.close()
    canvas.focus()
  }
  function pauseTravel() {
    stop()
    finish()
    sound.listen(0, 0)
    if (document.pointerLockElement) document.exitPointerLock()
  }
  const sections = { atlas: 'atlas', about: 'help' } as const
  function open(section: keyof typeof sections) {
    pauseTravel()
    for (const id of Object.keys(sections)) $(id).hidden = id !== section
    menu.className = section
    menu.setAttribute('aria-label', t(sections[section]))
    menu.showModal()
    menu.scrollTop = 0
    if (section === 'atlas') trackTrain = atlas.draw(p.x, p.z, yaw)
  }
  $('open-map').onclick = () => open('atlas')
  addEventListener('resize', () => {
    if (menu.open && !$('atlas').hidden) trackTrain = atlas.draw(p.x, p.z, yaw)
  }, { signal })
  function trainView(dt: number) {
    orbit.x += dt * 1.68 * (down('ArrowLeft') - down('ArrowRight') - stick.x)
    orbit.y += dt * 1.35 * (down('ArrowDown') - down('ArrowUp') + stick.y)
    orbit.y = T.MathUtils.clamp(orbit.y, -0.14, 1.37)
    if (!trains) return
    const { locomotive } = trains
    const engine = locomotive.position
    const distance = camera.aspect < 1 ? 24 : 16
    const radius = distance * Math.cos(orbit.y)
    const angle = Math.atan2(10, 12) + orbit.x
    p.set(radius * Math.sin(angle), 0, radius * Math.cos(angle)).applyQuaternion(locomotive.quaternion).add(engine)
    p.y = Math.max(engine.y + 1.6 + distance * Math.sin(orbit.y), height(p.x, p.z) + 1.8)
    yaw = Math.atan2(p.x - engine.x, p.z - engine.z)
    pitch = Math.atan2(engine.y + 1.6 - p.y, Math.hypot(p.x - engine.x, p.z - engine.z))
  }
  function follow(active: boolean) {
    if (active && !trains) return
    if (active) {
      changes?.set(false)
      setMode('fly')
    }
    unfollow.hidden = !active
    $('follow').querySelector('span')!.textContent = t(active ? 'stop' : 'follow')
    for (const button of document.querySelectorAll<HTMLButtonElement>('nav .modes button, #photos, #list button, .landmark'))
      button.disabled = active
    $('vertical').hidden = active || mode !== 'fly'
    if (active) {
      destination = undefined
      orbit.set(0, camera.aspect < 1 ? 0.23 : 0.33)
      hint.textContent = t('trainHint')
      menu.close()
    } else {
      hint.textContent = t(modes[mode].hint)
    }
    if (!menu.open) canvas.focus()
  }
  $('train-pin').onclick = () => follow(true)
  $('follow').onclick = () => follow(Boolean(unfollow.hidden))
  unfollow.onclick = () => follow(false)
  $('help').onclick = () => open('about')
  turboButton.onclick = toggleTurbo
  turboButton.onpointerdown = event => {
    if (event.pointerType === 'touch' && !event.isPrimary) toggleTurbo()
  }
  menu.onclick = (e) => {
    if (e.target !== menu) return
    const box = menu.getBoundingClientRect()
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
      menu.close()
  }
  for (const id of ['walk', 'ride', 'fly'] as const) {
    $(id).onclick = () => {
      finish()
      setMode(id, true)
      canvas.focus()
    }
  }
  function stop() {
    keys.clear()
    velocity.set(0, 0, 0)
    centerPad()
  }
  function centerPad() {
    stick.set(0, 0)
    $('stick').firstElementChild?.removeAttribute('style')
  }
  addEventListener('blur', stop, { signal })
  addEventListener('keydown', (e) => {
    if (!$('tour').hidden || document.body.inert || e.ctrlKey || e.metaKey || e.altKey) return
    if (photo) {
      if (e.code !== 'Escape' && !/^Key[WASD]$/.test(e.code)) return
      e.preventDefault()
      if (e.code !== 'Escape') keys.add(e.code)
      photos.explore()
      return
    }
    if (menu.open || document.querySelector('#walkthrough[open]')) return
    if (e.key === 'Escape' && !$('air-story').hidden) {
      $('air-story').querySelector('button')?.click()
      return
    }
    if (!unfollow.hidden) {
      if (e.code === 'Escape' || /^Key[WASD]$/.test(e.code)) follow(false)
      else if (/^Key[FREQ]$/.test(e.code)) return
    }
    if (e.code === 'KeyM' && !e.repeat) open('atlas')
    if (e.code === 'KeyH' && !e.repeat) document.body.classList.toggle('clean')
    if (e.code === 'KeyT' && !e.repeat) toggleTurbo()
    if (!/^(Key[WASDFREQ]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)) return
    e.preventDefault()
    finish()
    if (e.code === 'KeyF' && !e.repeat) setMode(mode === 'fly' ? 'walk' : 'fly')
    if (e.code === 'KeyR' && !e.repeat) setMode(mode === 'ride' ? 'walk' : 'ride', true)
    keys.add(e.code)
  }, { signal })
  addEventListener('keyup', (e) => keys.delete(e.code), { signal })
  canvas.ontouchstart = e => e.preventDefault()
  canvas.onpointerdown = (e) => {
    if (photo) return
    finish()
    if (!document.pointerLockElement) canvas.setPointerCapture(e.pointerId)
  }
  canvas.ondblclick = () => {
    if (photo) return
    if (!document.pointerLockElement && matchMedia('(pointer:fine)').matches) {
      canvas.requestPointerLock?.().catch(() => {
        hint.textContent = t('lookHint')
        hint.style.opacity = '1'
        hideAt = performance.now() + 3000
      })
    }
  }
  canvas.onpointermove = (e) => {
    if (photo) return
    if (!canvas.hasPointerCapture(e.pointerId) && document.pointerLockElement !== canvas) return
    const sensitivity = e.pointerType === 'touch' ? 0.005 : 0.003
    if (!unfollow.hidden) {
      orbit.x -= e.movementX * sensitivity
      orbit.y += e.movementY * sensitivity
      return
    }
    yaw -= e.movementX * sensitivity
    pitch = T.MathUtils.clamp(pitch - e.movementY * sensitivity, -1.53, 1.53)
  }
  const pad = $('stick')
  pad.onpointerdown = (e) => {
    finish()
    pad.setPointerCapture(e.pointerId)
  }
  pad.onpointermove = (e) => {
    if (!pad.hasPointerCapture(e.pointerId)) return
    const rect = pad.getBoundingClientRect()
    stick
      .set(e.clientX - rect.left - rect.width / 2, e.clientY - rect.top - rect.height / 2)
      .divideScalar(40)
      .clampLength(0, 1)
    pad.querySelector('i')!.style.transform = 'translate(' + stick.x * 40 + 'px,' + stick.y * 40 + 'px)'
  }
  pad.onlostpointercapture = centerPad
  for (const [i, button] of Array.from($('vertical').querySelectorAll('button')).entries()) {
    const code = i ? 'KeyQ' : 'KeyE'
    button.onpointerdown = (e) => {
      finish()
      button.setPointerCapture(e.pointerId)
      keys.add(code)
    }
    button.onlostpointercapture = () => keys.delete(code)
  }
  const down = (code: string) => Number(keys.has(code))
  const step = new T.Vector3()
  function move(dt: number) {
    yaw += dt * 1.68 * (down('ArrowLeft') - down('ArrowRight'))
    pitch = T.MathUtils.clamp(pitch + dt * 1.35 * (down('ArrowUp') - down('ArrowDown')), -1.53, 1.53)
    const flying = mode === 'fly'
    const pace = down('ShiftLeft') || down('ShiftRight') ? 'fast' : 'speed'
    const speed = turbo.phase === 'offer'
      ? T.MathUtils.lerp(modes.ride[pace], turboPace[pace], T.MathUtils.smoothstep(turbo.time, 0.25, 0.85))
      : modes[mode][pace]
    const f = down('KeyW') - down('KeyS') - stick.y,
      r = down('KeyD') - down('KeyA') + stick.x
    const forward = flying ? f * Math.cos(pitch) : f
    step
      .set(
        r * Math.cos(yaw) - forward * Math.sin(yaw),
        flying ? down('KeyE') - down('KeyQ') + f * Math.sin(pitch) : 0,
        -r * Math.sin(yaw) - forward * Math.cos(yaw),
      )
      .clampLength(0, 1)
      .multiplyScalar(speed)
    velocity.lerp(step, 1 - Math.exp(-dt * 12))
    if (flying) {
      p.x = T.MathUtils.clamp(p.x + dt * velocity.x, -2000, 2000)
      p.z = T.MathUtils.clamp(p.z + dt * velocity.z, -2000, 2000)
      p.y = T.MathUtils.clamp(p.y + dt * velocity.y, height(p.x, p.z) + eye, 1350)
      return
    }
    const steps = mode === 'ride' ? Math.max(1, Math.ceil(dt * velocity.length() / 0.35)) : 1
    for (let i = 0; i < steps; i++) groundStep(dt / steps)
  }
  function groundStep(dt: number) {
    const x = T.MathUtils.clamp(p.x + dt * velocity.x, -2000, 2000)
    const z = T.MathUtils.clamp(p.z + dt * velocity.z, -2000, 2000)
    const fromX = p.x, fromZ = p.z
    if (!solid(x, z)) {
      p.x = x
      p.z = z
    } else {
      const slide = garden.slide(p.x, p.z, x - p.x, z - p.z)
      if (slide) {
        if (!solid(...slide)) [p.x, p.z] = slide
      } else if (!solid(x, p.z)) p.x = x
      else if (!solid(p.x, z)) p.z = z
    }
    const ground = floor(p.x, p.z, p.y - eye)
    let target = modes[mode].eye
    if (mode === 'ride' && !reduced.matches && dt > 0) {
      const distance = Math.hypot(p.x - fromX, p.z - fromZ)
      stride += dt * strideRate(distance / dt)
      target += Math.sin(stride) * 0.045 * Math.min(1, distance / (dt * 4))
    }
    eye = reduced.matches || Math.abs(eye - target) < 0.0001 ? target : T.MathUtils.damp(eye, target, 10, dt)
    p.y = ground + eye
  }
  let transition: ((dt: number) => void) | undefined
  function travel(place: Place, seconds: number, sample: (t: number) => void) {
    menu.close()
    canvas.focus()
    if (reduced.matches) return visit(place)
    destination = undefined
    canvas.setAttribute('aria-busy', 'true')
    let elapsed = 0
    transition = dt => {
      elapsed += dt
      if (elapsed < seconds) sample(elapsed / seconds)
      else {
        transition = undefined
        visit(place)
      }
    }
  }
  function flyTo(place: Place) {
    const start = p.clone()
    const startYaw = yaw, startPitch = pitch
    const [x, z] = place.at
    const ground = height(x, z)
    const endY = place.altitude
      ? ground + place.altitude
      : floor(x, z, ground) + (mode === 'ride' ? modes.ride.eye : modes.walk.eye)
    const range = Math.hypot(x - p.x, z - p.z)
    const turn = bearing(place) - yaw
    const delta = Math.atan2(Math.sin(turn), Math.cos(turn))
    const { lerp, smoothstep } = T.MathUtils
    if (range < 120) {
      const lift = 15 + range / 12
      travel(place, 1.15 + range / 180, t => {
        const across = smoothstep(t, 0, 1)
        const arc = Math.sin(Math.PI * t) ** 2
        p.set(lerp(start.x, x, across), lerp(start.y, endY, across) + lift * arc, lerp(start.z, z, across))
        yaw = startYaw + delta * across
        pitch = lerp(startPitch, place.tilt, across) - 0.48 * arc
      })
      return
    }
    const peak = Math.max(start.y, endY) + T.MathUtils.clamp(range * 0.24, 55, 440)
    travel(place, 2.4 + Math.min(range / 1100, 1.6), t => {
      const across = smoothstep(t, 0.18, 0.82)
      const up = smoothstep(t, 0, 0.38), down = smoothstep(t, 0.62, 1)
      p.set(lerp(start.x, x, across), lerp(lerp(start.y, peak, up), endY, down), lerp(start.z, z, across))
      yaw = startYaw + delta * smoothstep(t, 0.08, 0.92)
      pitch = lerp(lerp(startPitch, -1.12, up), place.tilt, down)
    })
  }
  function finish() {
    transition?.(Infinity)
  }
  reduced.addEventListener('change', () => {
    viewDirty = true
    if (reduced.matches) finish()
    else wake()
  }, { signal })
  const pose = options.pose
  const visitButton = $('visit')
  const featured = pose?.mode === 'fly' && !menu.open && !changes?.enabled && $('tour').hidden
    ? places.find(place => place.id === 'garden') : undefined
  visitButton.hidden = !featured
  visitButton.onclick = featured ? () => flyTo(featured) : null
  follow(false)
  if (pose) {
    p.set(pose.x, 0, pose.z)
    p.y = height(p.x, p.z) + pose.agl
    yaw = pose.yaw
    setMode(pose.mode)
    pitch = pose.pitch
  } else visit(places[0])
  camera.position.copy(p)
  camera.rotation.set(pitch, yaw, 0, 'YXZ')
  sound.connect(toggle, signal)
  speaker.hidden = toggle.disabled
  speaker.setAttribute('aria-pressed', String(toggle.checked))
  const landing = p.clone(), startYaw = yaw
  function sampleIntro(progress: number) {
    const t = (1 + Math.cos(Math.PI * progress)) * 0.5
    yaw = T.MathUtils.lerp(startYaw, Math.atan2(-590, -180), t)
    const range = Math.hypot(590, 180) * t * t
    p.set(landing.x + range * Math.sin(yaw), landing.y + 445 * t ** 2.4, landing.z + range * Math.cos(yaw))
    pitch = places[0].tilt - 0.77 * t
  }
  function reportView(position: T.Vector3, heading: number, tilt: number) {
    const { x, y, z } = position
    const values = [x, y, z, heading, tilt, y - height(x, z)]
    canvas.dataset.view = JSON.stringify(values.map(v => +v.toFixed(3)))
  }

  function setPhoto(view?: View) {
    if (!structural) {
      if (view?.stageTrain) trains?.stageStation()
      else if (photo?.stageTrain) trains?.advance(0)
      daily.visible = !view?.hideActivity
    }
    sound.setActivity(daily.visible)
    photo = view
    if (view) changes?.set(false)
    changes?.update(false)
    // Album navigation writes its own URL snapshot after locking the camera.
    if (lighting) queueMicrotask(lighting.syncUrl)
  }
  function lockPhoto(view: View) {
    projectPhoto(view)
    if (photo === view) {
      viewDirty = true
      return
    }
    setPhoto(view)
    if (horse) horse.root.visible = false
    const { position, pitch, yaw, roll } = view
    camera.position.fromArray(position)
    camera.rotation.set(pitch, yaw, roll, 'YXZ')
    sound.listen(0, 0)
    sky(camera)
    if (daily.visible) animate(0)
    renderFrame(0)
    reportView(camera.position, yaw, pitch)
    viewDirty = false
  }

  function releasePhoto(explore: boolean) {
    if (explore) {
      destination = undefined
      p.copy(camera.position)
      yaw = camera.rotation.y
      pitch = camera.rotation.x
      setMode('fly')
    }
    setPhoto()
    camera.clearViewOffset()
    resize()
  }
  const photos = album(canvas, world.cameras, signal, pauseTravel, lockPhoto, releasePhoto)
  if (options.intro && !pose && !reduced.matches && !photo) {
    destination = undefined
    sampleIntro(0)
    travel(places[0], 5.4, sampleIntro)
    camera.position.copy(p)
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
  }
  function destinationName() {
    if (featured && !visitButton.hidden) {
      if (pose && !transition && mode === 'fly' && p.x === pose.x && p.z === pose.z &&
        yaw === pose.yaw && pitch === pose.pitch && Math.abs(p.y - height(p.x, p.z) - pose.agl) < 0.01)
        return placeText(world.era, featured).name
      visitButton.hidden = true
    }
    return destination && placeText(world.era, destination).name
  }
  function redrawMaps() {
    if (signal.aborted) return
    map(p.x, p.z, yaw, p.y - height(p.x, p.z), true, destinationName())
    if (menu.open && !$('atlas').hidden) trackTrain = atlas.draw(p.x, p.z, yaw)
  }
  onLanguageChange(() => {
    hint.textContent = t(unfollow.hidden ? modes[mode].hint : 'trainHint')
    $('follow').querySelector('span')!.textContent = t(unfollow.hidden ? 'follow' : 'stop')
    menu.setAttribute('aria-label', t($('atlas').hidden ? 'help' : 'atlas'))
    map = mapView(world, mini, streets, trains?.locomotive.position)
    atlas.translate()
    redrawMaps()
    document.fonts.ready.then(redrawMaps)
  }, signal)
  document.fonts.ready.then(redrawMaps)
  let last = performance.now(),
    lastMap = 0,
    mapDirty = true
  let adaptStart = 0,
    adaptLast = 0
  const adaptIntervals: number[] = []
  let perfStart = 0,
    perfLast = 0,
    perfCalls = 0
  const perfIntervals: number[] = []
  function resetAdapt() {
    adaptStart = 0
    adaptLast = 0
    adaptIntervals.length = 0
  }
  function drawWithStats(dt: number) {
    if (!perfHud) return renderFrame(dt)
    const previous = renderer.info.autoReset
    renderer.info.autoReset = false
    renderer.info.reset()
    try {
      renderFrame(dt)
      perfCalls = renderer.info.render.calls
    } finally {
      renderer.info.autoReset = previous
    }
  }
  function recordPerf(now: number) {
    if (!perfHud) return
    if (!perfStart) perfStart = now
    if (perfLast) perfIntervals.push(now - perfLast)
    perfLast = now
    const span = now - perfStart
    if (span < 500 || !perfIntervals.length) return
    const p50 = median(perfIntervals)
    const fps = p50 > 0 ? Math.round(1000 / p50) : 0
    perfHud.textContent =
      `${fps} FPS · ${p50.toFixed(1)} ms · ${perfCalls} calls · ${canvas.width}×${canvas.height} · ${currentDensity.toFixed(2)}`
    perfStart = now
    perfIntervals.length = 0
  }
  function recordAdapt(now: number) {
    if (structural || capture || photo || loading.hidden === false || transition || document.body.inert || resolutionSteps >= 3) {
      resetAdapt()
      return
    }
    if (!adaptStart) adaptStart = now
    if (adaptLast) adaptIntervals.push(now - adaptLast)
    adaptLast = now
    if (now - adaptStart < 2000 || adaptIntervals.length < 5) return
    const p50 = median(adaptIntervals)
    adaptStart = now
    adaptIntervals.length = 0
    if (p50 <= 25) return
    const base = baseDensity(canvas.clientWidth, canvas.clientHeight)
    const minScale = Math.min(1, 1 / base)
    const nextScale = Math.max(resolutionScale * 0.85, minScale)
    if (nextScale < resolutionScale - 1e-4) {
      resolutionScale = nextScale
      resolutionSteps++
      resize()
    }
  }
  let scheduled = 0
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(scheduled)
    if (horse) horse.root.visible = false
    stop()
  }, { once: true })
  function paused() {
    return document.hidden || walkthroughDialog.open || (menu.open && (!trackTrain || reduced.matches || structural))
  }
  function wake() {
    last = performance.now()
    resetAdapt()
    perfLast = 0
    if (scheduled || paused()) return
    scheduled = requestAnimationFrame(frame)
  }
  menu.addEventListener('close', () => {
    if (!menu.open || $('atlas').hidden) {
      trackTrain = undefined
      document.querySelector<HTMLCanvasElement>('#plan canvas')!.width = 0
      viewDirty = true
    }
    wake()
  }, { signal })
  walkthroughDialog.addEventListener('close', wake, { signal })
  document.addEventListener('visibilitychange', wake, { signal })
  function frame(now: number) {
    if (paused()) {
      resetAdapt()
      perfLast = 0
      scheduled = 0
      return
    }
    const dt = T.MathUtils.clamp((now - last) / 1000, 0, 0.08)
    last = now
    const live = !reduced.matches && !structural && !capture
    if (live && !photo?.stageTrain) trains?.advance(dt)
    if (photo) {
      resetAdapt()
      sound.listen(dt, 0)
      if (viewDirty) sky(camera)
      const active = daily.visible && (live || viewDirty) && animate(live ? dt : 0)
      if (viewDirty || active) {
        drawWithStats(dt)
        recordPerf(now)
      }
      viewDirty = false
      scheduled = requestAnimationFrame(frame)
      return
    }
    if (menu.open) {
      resetAdapt()
      perfLast = 0
      sound.listen(dt, 0)
      trackTrain?.()
      scheduled = requestAnimationFrame(frame)
      return
    }
    const fromX = p.x, fromZ = p.z
    const mountedStep = mode === 'ride' && !transition
    if (!document.body.inert) {
      if (transition) transition(dt)
      else if (!unfollow.hidden) trainView(dt)
      else move(dt)
    }
    const rideSpeed = mountedStep && dt ? Math.hypot(p.x - fromX, p.z - fromZ) / dt : 0
    if (mountedStep) updateTurbo(dt, rideSpeed)
    const moving = viewDirty || !camera.position.equals(p) || camera.rotation.x !== pitch || camera.rotation.y !== yaw
    const refreshMap = viewDirty
    if (moving) {
      camera.position.copy(p)
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
      sky(camera)
      changes?.update(mode === 'fly' && p.y - height(p.x, p.z) > 28 && !transition && !!unfollow.hidden)
      viewDirty = false
      mapDirty = true
    }
    const riding = mode === 'ride' && !transition
    sound.listen(dt, rideSpeed, riding)
    if (horse) {
      horse.root.visible = riding
      if (riding) horse.update(dt, stride, rideSpeed, yaw, reduced.matches, turbo)
    }
    if (moving || live) {
      if (daily.visible) animate(live ? dt : 0)
      drawWithStats(dt)
      recordPerf(now)
      recordAdapt(now)
    } else {
      resetAdapt()
      perfLast = 0
    }
    if ((live || mapDirty) && (now - lastMap > 80 || refreshMap)) {
      const agl = p.y - height(p.x, p.z)
      if (destination && mapDirty) {
        const [x, z] = destination.at
        if (Math.hypot(p.x - x, p.z - z, agl - (destination.altitude ?? eye)) > 1) destination = undefined
      }
      map(p.x, p.z, yaw, agl, mapDirty, destinationName())
      if (mapDirty) {
        reportView(p, yaw, pitch)
        if (!transition) canvas.removeAttribute('aria-busy')
        mapDirty = false
      }
      lastMap = now
    }
    if (now > hideAt && hint.style.opacity !== '0') hint.style.opacity = '0'
    scheduled = requestAnimationFrame(frame)
  }
  $('exit-changes').addEventListener('click', () => {
    changes?.set(false)
    canvas.focus()
  }, { signal })
  $('view-changes').addEventListener('click', () => {
    if (!changes) return
    pauseTravel()
    menu.close()
    follow(false)
    visitButton.hidden = true
    const overview = places.find(place => place.id === 'overview')
    changes.set(true)
    if (overview && (mode !== 'fly' || p.y - height(p.x, p.z) <= 28)) flyTo(overview)
  }, { signal })
  if (pose && menu.open) {
    sky(camera)
    if (daily.visible) animate(0)
    renderFrame(0)
    reportView(p, yaw, pitch)
    redrawMaps()
  } else if (!pose && !menu.open && !photo) {
    sky(camera)
    if (daily.visible) animate(0)
    renderFrame(0)
    reportView(p, yaw, pitch)
    redrawMaps()
  }
  if (pose && !menu.open) frame(last)
  else wake()
  return {
    get time() { return lighting?.time ?? 'day' },
    snapshot() {
      // WebGL discards the drawing buffer after composition. Copy in the same task as the draw.
      const overlay = document.createElement('canvas')
      overlay.id = 'era-fade'
      overlay.setAttribute('aria-hidden', 'true')
      overlay.width = canvas.width
      overlay.height = canvas.height
      renderFrame(0)
      overlay.getContext('2d')!.drawImage(canvas, 0, 0)
      canvas.after(overlay)
      return overlay
    },
    pose(): Pose {
      stop()
      return { x: p.x, z: p.z, agl: p.y - height(p.x, p.z), yaw, pitch, mode, turbo: { ...turbo } }
    },
    guide(id: string, view?: Partial<Place>) {
      const place = places.find(site => site.id === id)
      if (!place) return false
      changes?.set(false)
      visitButton.hidden = true
      stop()
      follow(false)
      setMode('fly')
      flyTo({ ...place, ...view })
      return true
    },
    finish,
  }
}

async function start() {
  initLanguage()
  $('street-data').setAttribute('href', streetUrl)
  const graphics = createRenderer(canvas, structural, capture)
  const catalog = await eras()
  const available = catalog.filter(item => item.available)
  const initial = available.find(item => item.id === params.get('era')) ?? available[0]
  if (!initial) throw Error('No available town')
  const timeline = $('timeline')
  let current: EraLayer | undefined
  let controls: ReturnType<typeof explore> | undefined
  const years = available.map(item => item.id)

  const requestedTime = params.get('time')
  const initialTime: Time = requestedTime === 'golden' || requestedTime === 'night' ? requestedTime : 'day'
  const cache = new Map<string, EraLayer>()
  const warmed = new Set<string>()
  const pending = new Map<string, Promise<EraLayer>>()
  const warming = new Map<string, Promise<void>>()
  const foreground = new Set<string>()
  const progress = new Map<string, number>()
  const wakeQueue = new Set<() => void>()
  const historical = years.filter(id => ['1917', '1930', '1948'].includes(id))
  let activeSession: AbortController | undefined
  let closed = false

  const quiet = () => foreground.size === 0 && (walkthroughDialog.open || menu.open || document.hidden)

  function wakeAllQuiet() {
    for (const check of Array.from(wakeQueue)) check()
  }

  function idle(id?: string) {
    return new Promise<void>(resolve => {
      let done = false
      let timer: ReturnType<typeof setTimeout> | undefined
      let ric: number | undefined
      const finish = () => {
        if (done) return
        done = true
        if (timer !== undefined) clearTimeout(timer)
        if (ric !== undefined && window.cancelIdleCallback) window.cancelIdleCallback(ric)
        if (id) wakeQueue.delete(check)
        resolve()
      }
      const check = () => {
        if (closed || (id && foreground.has(id))) finish()
      }
      if (id) wakeQueue.add(check)
      if (window.requestIdleCallback) ric = window.requestIdleCallback(finish, { timeout: 1000 })
      else timer = setTimeout(finish, 32)
    })
  }

  function waitQuietOrForeground(id: string) {
    if (closed || foreground.has(id) || quiet()) return Promise.resolve()
    return new Promise<void>(resolve => {
      const listeners = new AbortController()
      const { signal } = listeners
      const timer = setInterval(check, 200)
      function check() {
        if (closed || foreground.has(id) || quiet()) {
          clearInterval(timer)
          listeners.abort()
          resolve()
        }
      }
      walkthroughDialog.addEventListener('close', check, { signal })
      menu.addEventListener('close', check, { signal })
      document.addEventListener('visibilitychange', check, { signal })
      wakeQueue.add(check)
      signal.addEventListener('abort', () => wakeQueue.delete(check), { once: true })
    })
  }

  function makeStep(id: string) {
    return async (fraction: number) => {
      progress.set(id, fraction)
      if (foreground.has(id)) {
        setLoaderProgress(fraction)
        await paint()
        return
      }
      await waitQuietOrForeground(id)
      if (closed) return
      if (foreground.has(id)) {
        setLoaderProgress(fraction)
        await paint()
        return
      }
      await idle(id)
      if (closed) return
      if (foreground.has(id)) {
        setLoaderProgress(fraction)
        await paint()
        return
      }
      await waitQuietOrForeground(id)
      if (foreground.has(id)) {
        setLoaderProgress(fraction)
        await paint()
      }
    }
  }

  function markWarmed(id: string) {
    if (!historical.includes(id) || warmed.has(id)) return
    warmed.add(id)
    canvas.dataset.warmEras = Array.from(warmed).join(',')
  }

  function acquire(id: string) {
    const existing = pending.get(id)
    if (existing) return existing
    const request = createEraLayer(graphics, id, makeStep(id)).then(layer => {
      if (closed) layer.dispose()
      else if (historical.includes(id)) cache.set(id, layer)
      return layer
    }).finally(() => pending.delete(id))
    pending.set(id, request)
    return request
  }

  function warmEra(id: string, layer: EraLayer) {
    if (warmed.has(id)) return Promise.resolve()
    const existing = warming.get(id)
    if (existing) return existing
    if (current && current !== layer) {
      layer.camera.copy(current.camera, false)
      layer.camera.clearViewOffset()
    }
    const task = warmLayer(layer, graphics, controls?.time ?? initialTime, makeStep(id)).then(() => {
      if (!closed) markWarmed(id)
    }).finally(() => warming.delete(id))
    warming.set(id, task)
    return task
  }

  async function prewarm() {
    const remaining = historical.filter(id => id !== initial.id)
    for (const id of remaining) {
      if (closed) return
      if (warmed.has(id)) continue
      try {
        await waitQuietOrForeground(id)
        if (closed) return
        if (warmed.has(id)) continue
        const layer = await acquire(id)
        if (closed || current === layer) continue
        await warmEra(id, layer)
      } catch (error) {
        console.warn('Unable to prewarm era ' + id, error)
      }
    }
  }

  function shutdown() {
    if (closed) return
    closed = true
    activeSession?.abort()
    if (current && !cache.has(current.terrain.world.era)) current.dispose()
    for (const layer of cache.values()) layer.dispose()
    cache.clear()
    graphics.post.release()
    graphics.renderer.dispose()
  }
  addEventListener('pagehide', shutdown)
  addEventListener('beforeunload', shutdown)
  addEventListener('pageshow', event => {
    if (event.persisted && closed) location.reload()
  })

  async function select(id: string): Promise<boolean> {
    const era = available.find(item => item.id === id)
    if (closed || !era || document.body.inert) return false
    if (current?.terrain.world.era === id) return true
    const focus = menu.open ? document.activeElement : null
    const first = !current
    let next = cache.get(id)
    const needsLoad = !next || (!structural && !capture && !warmed.has(id))
    if (needsLoad) {
      document.body.inert = true
      menu.inert = menu.open
      foreground.add(id)
      wakeAllQuiet()
      showLoader(progress.get(id) ?? 0)
      try {
        if (!next) {
          next = await acquire(id)
          if (closed) return false
        }
        if (!structural && !capture && !warmed.has(id)) {
          await warmEra(id, next)
          if (closed) return false
        }
      } catch (error) {
        if (!current) throw error
        hideLoader()
        hint.textContent = t('switchFailed')
        hint.style.opacity = '1'
        console.error(error)
        return false
      } finally {
        foreground.delete(id)
        wakeAllQuiet()
        menu.inert = false
        document.body.inert = false
      }
    }
    if (!next) return false
    const pose = controls?.pose()
    const overlay = !first && !capture && !structural && !matchMedia('(prefers-reduced-motion: reduce)').matches
      ? controls?.snapshot() : undefined
    activeSession?.abort()
    if (current && !cache.has(current.terrain.world.era)) current.dispose()
    activeSession = new AbortController()
    const { signal } = activeSession
    current = next
    const url = new URL(location.href)
    if (!first) url.searchParams.delete('photo')
    if (era === available[0]) url.searchParams.delete('era')
    else url.searchParams.set('era', era.id)
    history.replaceState(null, '', url)
    const translateTimeline = () => {
      document.title = t('city') + ' · ' + eraLabel(era)
      document.querySelector('#plan canvas')?.setAttribute('aria-label', document.title + ', ' + t('northUp'))
      timeline.replaceChildren(...catalog.map(item => {
        const li = document.createElement('li')
        if (item.available && item !== era) {
          const button = document.createElement('button')
          button.textContent = eraLabel(item)
          button.onclick = () => select(item.id)
          li.append(button)
        } else {
          li.textContent = eraLabel(item)
          if (item === era) li.setAttribute('aria-current', 'date')
          else li.setAttribute('aria-disabled', 'true')
        }
        return li
      }))
    }
    translateTimeline()
    onLanguageChange(translateTimeline, signal)
    controls = explore(graphics.renderer, next, {
      signal, pose, intro: first && !structural && !capture && !params.has('photo'), eras: years, select,
    })
    if (overlay) {
      const fade = overlay.animate({ opacity: [1, 0] }, 250)
      const remove = () => {
        overlay.remove()
        signal.removeEventListener('abort', remove)
      }
      fade.onfinish = remove
      signal.addEventListener('abort', remove, { once: true })
    }
    if (focus instanceof HTMLElement && menu.open) focus.focus({ preventScroll: true })
    if (!first && needsLoad) hideLoader()
    return true
  }
  await select(initial.id)
  const tour = guidedTour(async stop => await select(stop.era) && Boolean(controls?.guide(stop.place, stop.view)), () => {
    controls?.finish()
    canvas.focus()
  })
  walkthrough(menu, params, tour)
  hideLoader()
  if (!structural && !capture && !params.has('photo')) void prewarm()
}

start().catch((error) => {
  loading.hidden = false
  loading.classList.add('failed')
  loadingText.textContent = t('loadFailed')
  console.error(error)
})
