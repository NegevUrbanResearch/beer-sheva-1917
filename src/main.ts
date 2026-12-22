import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { streets } from '../data/streets.json'
import streetUrl from '../data/streets.json?url'
import { album } from './album'
import { load } from './world'
import { landscape } from './landscape'
import { structures } from './structures'
import { planting } from './planting'
import { railPaths, railway } from './railway'
import { destinations, mapView } from './map'
import { civicGarden } from './garden'
import { gardenSound } from './sound'

const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
const loading = document.querySelector<HTMLElement>('#loading')!
const menu = document.querySelector<HTMLDialogElement>('#menu')!
const hint = document.querySelector<HTMLElement>('#hint')!
const $ = (id: string) => document.getElementById(id)!

async function start() {
  $('street-data').setAttribute('href', streetUrl)
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    logarithmicDepthBuffer: true,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const camera = new T.PerspectiveCamera(65, 1, 0.14, 9700)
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
  const scene = new T.Scene()
  const loader = new GLTFLoader()
  const [terrain, annex, gardener, fountain, cloth] = await Promise.all([
    load(),
    loader.loadAsync('./annex.glb'),
    loader.loadAsync('./gardener.glb'),
    loader.loadAsync('./fountain.glb'),
    loader.loadAsync('./cloth.glb'),
  ])
  const { height, world } = terrain
  world.tracks = railPaths(world.tracks)
  const { sky, groundMaterial } = landscape(scene, terrain)
  const wall = structures(scene, terrain, annex.scene, cloth.scene)
  const obstacle = planting(scene, terrain, gardener.scene, fountain.scene, cloth.scene.position)
  const listen = gardenSound(camera, terrain)
  const floor = railway(scene, world, height, groundMaterial)
  if (new URLSearchParams(location.search).has('structural')) {
    renderer.shadowMap.enabled = false
    scene.background = new T.Color(0xf4f7fa)
    scene.fog = null
    gardener.scene.visible = cloth.scene.visible = false
    const plain = new T.MeshLambertMaterial({ side: T.DoubleSide, color: 0xcccccc })
    const colored = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
    scene.traverse(object => {
      if (object.name === 'sky' || object.name === 'vegetation') object.visible = false
      if (object instanceof T.Mesh) object.material = object.geometry.hasAttribute('color') ? colored : plain
    })
  }
  const map = mapView(world, document.querySelector<HTMLCanvasElement>('#map')!, streets)
  const places = destinations(world)
  const garden = civicGarden(world)
  const p = camera.position
  const eye = 1.68
  const keys = new Set<string>()
  const stick = new T.Vector2()
  const velocity = new T.Vector3()
  let yaw = 0,
    pitch = 0,
    flying = false,
    intro = 1,
    hideAt = 0
  const solid = (x: number, z: number) => wall(x, z) || obstacle(x, z)
  function mode(fly: boolean) {
    intro = 1
    flying = fly
    velocity.set(0, 0, 0)
    if (!fly) {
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
      p.y = floor(p.x, p.z, p.y - eye) + eye
      pitch = T.MathUtils.clamp(pitch, -0.29, 0.38)
    }
    $('walk').setAttribute('aria-pressed', String(!fly))
    $('fly').setAttribute('aria-pressed', String(fly))
    $('vertical').hidden = !fly
    hint.textContent = fly
      ? 'WASD  Move     Q / E  Down / up     Shift  Faster'
      : 'WASD  Move     Drag  Look     F  Fly'
    hint.style.opacity = '1'
    hideAt = performance.now() + 7800
  }
  function visit(place: (typeof places)[number]) {
    const { at, target, altitude, tilt } = place
    p.set(at[0], height(...at) + (altitude ?? eye), at[1])
    yaw = Math.atan2(at[0] - target[0], at[1] - target[1])
    pitch = tilt
    mode(!!altitude)
    menu.close()
    canvas.focus()
  }
  for (const place of places) {
    const button = document.createElement('button')
    const description = document.createElement('small')
    description.textContent = place.description
    button.append(place.name, description)
    button.onclick = () => visit(place)
    $('list').append(button)
  }
  function open(section: 'destinations' | 'about' | 'album') {
    stop()
    finish()
    for (const id of ['destinations', 'about', 'album']) $(id).hidden = id !== section
    menu.classList.toggle('photos', section === 'album')
    menu.showModal()
  }
  $('places').onclick = () => open('destinations')
  $('help').onclick = () => open('about')
  menu.onclick = (e) => {
    if (e.target !== menu) return
    const box = menu.getBoundingClientRect()
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
      menu.close()
  }
  $('walk').onclick = () => {
    finish()
    mode(false)
    canvas.focus()
  }
  $('fly').onclick = () => {
    finish()
    mode(true)
    canvas.focus()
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
    if (e.code === 'KeyH' && !e.repeat) document.body.classList.toggle('clean')
    if (!/^(Key[WASDFEQ]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)) return
    e.preventDefault()
    finish()
    if (e.code === 'KeyF' && !e.repeat) mode(!flying)
    keys.add(e.code)
  })
  addEventListener('keyup', (e) => keys.delete(e.code))
  canvas.onpointerdown = (e) => {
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
    const speed = down('ShiftLeft') || down('ShiftRight') ? (flying ? 104 : 6.1) : flying ? 27 : 2.05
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
    const x = T.MathUtils.clamp(p.x + dt * velocity.x, -2000, 2000)
    const z = T.MathUtils.clamp(p.z + dt * velocity.z, -2000, 2000)
    if (flying || !solid(x, z)) {
      p.x = x
      p.z = z
    } else {
      const slide = garden.slide(p.x, p.z, x - p.x, z - p.z)
      if (slide) {
        if (!solid(...slide)) [p.x, p.z] = slide
      } else if (!solid(x, p.z)) p.x = x
      else if (!solid(p.x, z)) p.z = z
    }
    p.y = flying
      ? T.MathUtils.clamp(p.y + dt * velocity.y, height(p.x, p.z) + eye, 1350)
      : floor(p.x, p.z, p.y - eye) + eye
  }
  visit(places[0])
  const landing = p.clone(),
    startYaw = yaw
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  if (!reduced.matches) intro = 0
  const fabric = cloth.scene.children[0]
  if (!(fabric instanceof T.Mesh) || !fabric.morphTargetInfluences) throw Error('Missing cloth animation')
  const weights = fabric.morphTargetInfluences
  const { Breeze, Look, Lift } = fabric.morphTargetDictionary!
  let elapsed = 0
  function inspectCloth(dt: number) {
    const distance = p.distanceTo(cloth.scene.position)
    const previous = elapsed
    if (distance > 11 || reduced.matches) elapsed = 0
    else if (distance < 7 || elapsed > 0) elapsed = Math.min(6, elapsed + dt)
    if (previous === elapsed) return false
    const gust = Math.min(1, elapsed / 3.4)
    const ease = (start: number, end: number) => T.MathUtils.smoothstep(elapsed, start, end)
    weights[Breeze] = gust === 1 ? 0 : Math.sin(gust * Math.PI) ** 2 * (0.69 + 0.31 * Math.sin(21 * gust))
    weights[Look] = ease(1.4, 2.6) - ease(4.9, 6)
    weights[Lift] = ease(2.1, 3.5) - ease(4.2, 5.7)
    return true
  }
  function finish() {
    if (intro === 1) return
    intro = 1
    visit(places[0])
  }
  function approach(dt: number) {
    intro = Math.min(1, intro + dt / 5.4)
    const t = (1 + Math.cos(Math.PI * intro)) * 0.5
    yaw = T.MathUtils.lerp(startYaw, Math.atan2(-590, -180), t)
    const range = Math.hypot(590, 180) * t * t
    p.set(landing.x + range * Math.sin(yaw), landing.y + 445 * t ** 2.4, landing.z + range * Math.cos(yaw))
    pitch = places[0].tilt - 0.77 * t
  }
  album(
    renderer,
    scene,
    sky,
    resize,
    () => open('album'),
    (view) => {
      p.fromArray(view.position)
      yaw = view.yaw
      pitch = view.pitch
      mode(true)
      menu.close()
      canvas.focus()
    },
  )
  const previous = new T.Vector3()
  let last = performance.now(),
    lastMap = 0,
    mapDirty = true
  function frame(now: number) {
    const dt = T.MathUtils.clamp((now - last) / 1000, 0, 0.08)
    last = now
    if (!menu.open) {
      if (intro < 1) approach(dt)
      else move(dt)
    }
    const moving = resized || !previous.equals(p) || camera.rotation.x !== pitch || camera.rotation.y !== yaw
    const handlingCloth = !menu.open && inspectCloth(dt)
    if (moving) {
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
      listen()
      sky(camera)
      previous.copy(p)
      resized = false
      mapDirty = true
    }
    if (moving || handlingCloth) renderer.render(scene, camera)
    if (mapDirty && now - lastMap > 80) {
      mapDirty = false
      const agl = p.y - height(p.x, p.z)
      map(p.x, p.z, yaw, agl)
      canvas.dataset.view = JSON.stringify([p.x, p.y, p.z, yaw, pitch, agl].map((v) => +v.toFixed(3)))
      lastMap = now
    }
    if (now > hideAt && hint.style.opacity !== '0') hint.style.opacity = '0'
    requestAnimationFrame(frame)
  }
  loading.hidden = true
  requestAnimationFrame(frame)
}

start().catch((error) => {
  loading.textContent = 'Unable to load the town. Check WebGL and reload the page.'
  console.error(error)
})
