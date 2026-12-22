import * as T from 'three'
import { town } from './scene'
import { streets } from '../data/streets.json'
import streetUrl from '../data/streets.json?url'
import { album } from './album'
import { destinations, mapView, townMap, type Place } from './map'
import { civicGarden } from './garden'
import { gardenSound } from './sound'

const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
const loading = document.querySelector<HTMLElement>('#loading')!
const menu = document.querySelector<HTMLDialogElement>('#menu')!
const hint = document.querySelector<HTMLElement>('#hint')!
const $ = (id: string) => document.getElementById(id)!

const modes = {
  walk: { eye: 1.68, speed: 2.05, fast: 6.1, hint: 'WASD  Move     Drag  Look     R  Ride     F  Fly' },
  ride: { eye: 2.25, speed: 2.05 * 2.5, fast: 6.1 * 2.5, hint: 'WASD  Ride     Shift  Faster     R  Dismount' },
  fly: { eye: 1.68, speed: 27, fast: 104, hint: 'WASD  Move     Q / E  Down / up     F  Land' },
}
type Mode = keyof typeof modes

async function start() {
  $('street-data').setAttribute('href', streetUrl)
  const structural = new URLSearchParams(location.search).has('structural')
  const {
    renderer, camera, scene, daily, terrain, sky, solid, floor,
    animate, showTrain, advanceTrain, locomotive,
  } = await town(canvas, structural)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const { height, world } = terrain
  const listen = gardenSound(camera, terrain)
  let resized = true
  function resize() {
    resized = true
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5, 1850 / innerWidth))
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    camera.fov = T.MathUtils.clamp(65 / Math.sqrt(camera.aspect), 65, 76)
    camera.updateProjectionMatrix()
  }
  addEventListener('resize', resize)
  resize()
  const map = mapView(world, document.querySelector<HTMLCanvasElement>('#map')!, streets, locomotive.position)
  const places = destinations(world)
  const drawMap = townMap(world, places, locomotive.position, flyTo)
  let trackTrain: (() => void) | undefined
  const unfollow = $('unfollow')
  const garden = civicGarden(world)
  const p = camera.position
  let mode: Mode = 'walk'
  let eye = modes.walk.eye
  let stride = 0
  const keys = new Set<string>()
  const stick = new T.Vector2()
  const velocity = new T.Vector3()
  let yaw = 0,
    pitch = 0,
    hideAt = 0
  function setMode(next: Mode, mount = false) {
    unfollow.hidden = true
    const feet = p.y - eye
    if (!mount || mode === 'fly' || reduced.matches) eye = modes[next].eye
    mode = next
    velocity.set(0, 0, 0)
    if (mode !== 'fly') {
      if (solid(p.x, p.z)) {
        search: for (let d = 1; d <= 65; d++)
          for (let a = 0; a < 6.28; a += 0.28) {
            const x = p.x + d * Math.cos(a),
              z = p.z + d * Math.sin(a)
            if (!solid(x, z)) {
              p.x = x
              p.z = z
              break search
            }
          }
      }
      p.y = floor(p.x, p.z, feet) + eye
      pitch = T.MathUtils.clamp(pitch, -0.29, 0.38)
    }
    for (const id of Object.keys(modes)) $(id).setAttribute('aria-pressed', String(mode === id))
    $('vertical').hidden = mode !== 'fly'
    hint.textContent = modes[mode].hint
    hint.style.opacity = '1'
    hideAt = performance.now() + 7800
  }
  function bearing({ at, target }: Place) {
    return Math.atan2(at[0] - target[0], at[1] - target[1])
  }
  function visit(place: Place, stageTrain = false) {
    const { at, altitude, tilt } = place
    if (stageTrain && place.train) showTrain(place.train, reduced.matches)
    eye = modes.walk.eye
    p.set(at[0], height(...at) + (altitude ?? eye), at[1])
    yaw = bearing(place)
    pitch = tilt
    setMode(altitude ? 'fly' : 'walk')
    menu.close()
    canvas.focus()
  }
  for (const place of places) {
    const button = document.createElement('button')
    const image = new Image()
    image.alt = ''
    image.fetchPriority = 'low'
    image.src = './places/' + place.id + '.jpg'
    const label = document.createElement('span')
    const description = document.createElement('small')
    description.textContent = place.description
    label.append(place.name, description)
    button.append(image, label)
    button.onclick = () => visit(place, true)
    $('list').append(button)
  }
  const sections = { atlas: 'Town map', destinations: 'Places', album: 'Photos', about: 'Controls and sources' }
  function open(section: keyof typeof sections) {
    stop()
    finish()
    for (const id of Object.keys(sections)) $(id).hidden = id !== section
    menu.className = section === 'album' ? 'photos' : section
    menu.setAttribute('aria-label', sections[section])
    menu.showModal()
    menu.scrollTop = 0
    if (section === 'atlas') trackTrain = drawMap(p.x, p.z, yaw)
  }
  $('open-map').onclick = () => open('atlas')
  addEventListener('resize', () => {
    if (menu.open && trackTrain) trackTrain = drawMap(p.x, p.z, yaw)
  })
  function trainView() {
    const engine = locomotive.position
    const distance = camera.aspect < 1 ? 1.5 : 1
    p.set(10 * distance, 0, 12 * distance).applyQuaternion(locomotive.quaternion).add(engine)
    p.y = Math.max(engine.y + 7, height(p.x, p.z) + 5)
    yaw = Math.atan2(p.x - engine.x, p.z - engine.z) + 0.12
    pitch = Math.atan2(engine.y + 1.6 - p.y, Math.hypot(p.x - engine.x, p.z - engine.z))
  }
  function goToTrain(follow: boolean) {
    setMode('fly')
    unfollow.hidden = !follow
    trainView()
    menu.close()
    canvas.focus()
  }
  $('jump').onclick = $('train-pin').onclick = () => goToTrain(false)
  $('follow').onclick = () => goToTrain(true)
  unfollow.onclick = () => {
    unfollow.hidden = true
    canvas.focus()
  }
  $('places').onclick = () => open('destinations')
  $('help').onclick = () => open('about')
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
  addEventListener('blur', stop)
  addEventListener('keydown', (e) => {
    if (menu.open || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.code === 'Escape') unfollow.hidden = true
    if (e.code === 'KeyM' && !e.repeat) open('atlas')
    if (e.code === 'KeyH' && !e.repeat) document.body.classList.toggle('clean')
    if (!/^(Key[WASDFREQ]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)) return
    e.preventDefault()
    unfollow.hidden = true
    finish()
    if (e.code === 'KeyF' && !e.repeat) setMode(mode === 'fly' ? 'walk' : 'fly')
    if (e.code === 'KeyR' && !e.repeat) setMode(mode === 'ride' ? 'walk' : 'ride', true)
    keys.add(e.code)
  })
  addEventListener('keyup', (e) => keys.delete(e.code))
  canvas.onpointerdown = (e) => {
    unfollow.hidden = true
    finish()
    if (!document.pointerLockElement) canvas.setPointerCapture(e.pointerId)
  }
  canvas.ondblclick = () => {
    if (!document.pointerLockElement && matchMedia('(pointer:fine)').matches) {
      canvas.requestPointerLock?.().catch(() => {
        hint.textContent = 'Drag to look around'
        hint.style.opacity = '1'
        hideAt = performance.now() + 3000
      })
    }
  }
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId) && document.pointerLockElement !== canvas) return
    const sensitivity = e.pointerType === 'touch' ? 0.005 : 0.003
    yaw -= e.movementX * sensitivity
    pitch = T.MathUtils.clamp(pitch - e.movementY * sensitivity, -1.53, 1.53)
  }
  const pad = $('stick')
  pad.onpointerdown = (e) => {
    unfollow.hidden = true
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
      unfollow.hidden = true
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
    const speed = down('ShiftLeft') || down('ShiftRight') ? modes[mode].fast : modes[mode].speed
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
      stride += distance * 2.4
      target += Math.sin(stride) * 0.045 * Math.min(1, distance / (dt * 4))
    }
    eye = reduced.matches || Math.abs(eye - target) < 0.0001 ? target : T.MathUtils.damp(eye, target, 10, dt)
    p.y = ground + eye
  }
  let transition: ((dt: number) => void) | undefined
  function travel(place: Place, seconds: number, sample: (t: number) => void) {
    unfollow.hidden = true
    menu.close()
    canvas.focus()
    if (reduced.matches) return visit(place)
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
    const endY = floor(x, z, height(x, z)) + modes.walk.eye
    const range = Math.hypot(x - p.x, z - p.z)
    const peak = Math.max(start.y, endY) + T.MathUtils.clamp(range * 0.24, 55, 440)
    const turn = bearing(place) - yaw
    const delta = Math.atan2(Math.sin(turn), Math.cos(turn))
    const { lerp, smoothstep } = T.MathUtils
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
  reduced.onchange = () => {
    if (reduced.matches) finish()
    else wake()
  }
  visit(places[0])
  if (!reduced.matches) {
    const landing = p.clone(), startYaw = yaw
    travel(places[0], 5.4, progress => {
      const t = (1 + Math.cos(Math.PI * progress)) * 0.5
      yaw = T.MathUtils.lerp(startYaw, Math.atan2(-590, -180), t)
      const range = Math.hypot(590, 180) * t * t
      p.set(landing.x + range * Math.sin(yaw), landing.y + 445 * t ** 2.4, landing.z + range * Math.cos(yaw))
      pitch = places[0].tilt - 0.77 * t
    })
  }
  album(
    renderer,
    scene,
    daily,
    sky,
    resize,
    () => open('album'),
    (view) => {
      p.fromArray(view.position)
      yaw = view.yaw
      pitch = view.pitch
      setMode('fly')
      menu.close()
      canvas.focus()
    },
  )
  const previous = new T.Vector3()
  let last = performance.now(),
    lastMap = 0,
    mapDirty = true
  let scheduled = false
  function paused() {
    return document.hidden || (menu.open && (!trackTrain || reduced.matches || structural))
  }
  function wake() {
    last = performance.now()
    if (scheduled || paused()) return
    scheduled = true
    requestAnimationFrame(frame)
  }
  menu.addEventListener('close', () => {
    if (trackTrain && (!menu.open || $('atlas').hidden)) {
      trackTrain = undefined
      document.querySelector<HTMLCanvasElement>('#plan canvas')!.width = 0
      resized = true
    }
    wake()
  })
  document.addEventListener('visibilitychange', wake)
  function frame(now: number) {
    if (paused()) {
      scheduled = false
      return
    }
    const dt = T.MathUtils.clamp((now - last) / 1000, 0, 0.08)
    last = now
    const live = !reduced.matches && !structural
    if (live) advanceTrain(dt)
    if (menu.open) {
      trackTrain?.()
      requestAnimationFrame(frame)
      return
    }
    if (transition) transition(dt)
    else if (!unfollow.hidden) trainView()
    else move(dt)
    const moving = resized || !previous.equals(p) || camera.rotation.x !== pitch || camera.rotation.y !== yaw
    if (moving) {
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
      listen()
      sky(camera)
      previous.copy(p)
      resized = false
      mapDirty = true
    }
    const animated = live && animate(dt)
    if (moving || animated) renderer.render(scene, camera)
    if ((live || mapDirty) && now - lastMap > 80) {
      const agl = p.y - height(p.x, p.z)
      map(p.x, p.z, yaw, agl, mapDirty)
      if (mapDirty) {
        canvas.dataset.view = JSON.stringify([p.x, p.y, p.z, yaw, pitch, agl].map((v) => +v.toFixed(3)))
        mapDirty = false
      }
      lastMap = now
    }
    if (now > hideAt && hint.style.opacity !== '0') hint.style.opacity = '0'
    requestAnimationFrame(frame)
  }
  loading.hidden = true
  wake()
}

start().catch((error) => {
  loading.textContent = 'Unable to load the town. Check WebGL and reload the page.'
  console.error(error)
})
