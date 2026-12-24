import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { load, type Terrain, type World } from './world'
import { byId } from './scenery'
import { soundscape } from './sound'
import { createPostPipeline, lightEra } from './lighting'
import { capturePass, diagnosticMode } from './capture_passes'
import { landscape } from './landscape'
import { policeStation } from './tegart'
import { structures } from './structures'
import { planting } from './planting'
import { railPaths, railway, type PassengerRoute } from './railway'
import { carriage } from './carriage'
import { pedestrians } from './pedestrians'
import { street } from './street'
import { train } from './train'
import { mount } from './mount'

function poses(group: T.Group) {
  const figure = group.children[0]
  if (!(figure instanceof T.Mesh) || !figure.morphTargetInfluences || !figure.morphTargetDictionary)
    throw Error('Missing figure animation')
  return { weights: figure.morphTargetInfluences, pose: figure.morphTargetDictionary }
}

function gardenWork(group: T.Group) {
  const { weights, pose: { Draw, Raise } } = poses(group)
  return (seconds: number) => {
    const t = seconds % 4.8
    const draw = T.MathUtils.smoothstep(t, 0, 2)
    const lift = T.MathUtils.smoothstep(t, 2, 3.2)
    weights[Draw] = draw - lift
    weights[Raise] = lift - T.MathUtils.smoothstep(t, 3.2, 4.8)
  }
}

function clothShop(group: T.Group) {
  const { weights, pose: { Breeze, Look, Lift } } = poses(group)
  let elapsed = 0
  return (dt: number, distance: number) => {
    if (distance > 15) elapsed = 0
    else if (distance < 11 || elapsed > 0) elapsed = (elapsed + dt) % 9
    const gust = Math.min(1, elapsed / 3.4)
    const ease = (start: number, end: number) => T.MathUtils.smoothstep(elapsed, start, end)
    weights[Breeze] = gust === 1 ? 0 : Math.sin(gust * Math.PI) ** 2 * (0.69 + 0.31 * Math.sin(21 * gust))
    weights[Look] = ease(1.4, 2.6) - ease(4.9, 6)
    weights[Lift] = ease(2.1, 3.5) - ease(4.2, 5.7)
  }
}

function service(parent: T.Group, route: PassengerRoute, world: World) {
  if (!world.config.train) return
  const bridge = byId(world.crossings, world.config.train.bridge)
  const { locomotive, update, crossingTime, stageStation } = train(parent, route)
  let time = 0
  function show(place: 'station' | 'bridge', still: boolean) {
    time = place === 'station' ? (still ? 10 : 0) : crossingTime(bridge.offset) - (still ? 0 : 3)
    update(time)
  }
  function advance(dt: number) {
    time += dt
    update(time)
  }
  return { locomotive, show, advance, stageStation }
}

function probeReversedDepth() {
  const probe = document.createElement('canvas')
  const gl = probe.getContext('webgl2')
  const supported = Boolean(gl?.getExtension('EXT_clip_control'))
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  return supported
}

export function createRenderer(canvas: HTMLCanvasElement, structural = false, capture = false) {
  const mode = capture ? diagnosticMode() : undefined
  const reversedDepth = !capture && probeReversedDepth()
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: capture,
    antialias: capture ? !mode : structural,
    preserveDrawingBuffer: capture,
    reversedDepthBuffer: reversedDepth,
    logarithmicDepthBuffer: !reversedDepth,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = !structural && !mode
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.toneMapping = structural || mode ? T.NoToneMapping : T.AgXToneMapping
  return { renderer, mode, reversedDepth, post: createPostPipeline(renderer) }
}

export type EraLayer = Awaited<ReturnType<typeof createEraLayer>>

export async function createEraLayer(
  { renderer, post, mode, reversedDepth }: ReturnType<typeof createRenderer>,
  source: string | Terrain,
  step: (fraction: number) => Promise<void> = async () => {},
) {
  const camera = new T.PerspectiveCamera(65, 1, 0.14, 9700)
  const scene = new T.Scene()
  const loader = new GLTFLoader()
  const terrain = typeof source === 'string' ? await load(source) : source
  await step(0.04)
  const { height, world } = terrain
  const { era } = world
  const { models } = world.config
  const model = (path: string) => loader.loadAsync('./' + path)
  const { lorry, saloon, square } = world.config.scenery
  const [annex, gardener, fountain, cloth, coach, donkey, person, truck, car, sheep] = await Promise.all([
    model(models.annex), models.gardener ? model(models.gardener) : undefined,
    models.fountain ? model(models.fountain) : undefined, models.cloth ? model(models.cloth) : undefined,
    world.config.scenery.carriage ? model(models.carriage) : undefined,
    world.config.scenery.donkey || square ? model(models.donkey) : undefined,
    world.config.scenery.groups.length ? model(models.person) : undefined,
    lorry ? model(lorry.model) : undefined,
    saloon ? model(saloon.model) : undefined,
    square ? model(square.sheepModel) : undefined,
  ])
  await step(0.08)
  const materials = new Set<T.Material>()
  function collect(material: T.Material | T.Material[]) {
    if (Array.isArray(material)) material.forEach(m => materials.add(m))
    else materials.add(material)
  }
  for (const glb of [annex, gardener, fountain, cloth, coach, donkey, person, truck, car, sheep]) {
    glb?.scene.traverse(node => {
      if (node instanceof T.Mesh) collect(node.material)
    })
  }
  world.tracks = railPaths(world.tracks)
  await step(0.1)
  const { sky: updateLandscape, groundMaterial, textures } = await landscape(scene, terrain, () => step(0.2))
  const pass = mode && capturePass(mode, scene, terrain)
  pass?.mark('terrain')
  const daily = new T.Group()
  await step(0.36)
  const wall = structures(scene, daily, terrain, annex.scene, cloth?.scene)
  const fort = world.config.tegart && policeStation(scene, height, world.config.tegart)
  pass?.mark('building_wall')
  await step(0.47)
  const { floor, main, route } = railway(scene, world, height, groundMaterial)
  pass?.mark('railway_bridge')
  await step(0.5)
  const { obstacle, gravel } = planting(scene, terrain, gardener?.scene, fountain?.scene, cloth?.scene.position, main)
  pass?.mark('fence_wall')
  function sky(lens: T.PerspectiveCamera) {
    updateLandscape(lens)
    const reach = 0.18 * renderer.domElement.height * lens.projectionMatrix.elements[5]
    for (const tile of gravel)
      tile.visible = lens.view?.enabled || !tile.boundingSphere || tile.boundingSphere.distanceToPoint(lens.position) < reach
  }
  if (gardener) daily.add(gardener.scene)
  if (cloth) daily.add(cloth.scene)
  await step(0.58)
  const parked = carriage(daily, terrain, {
    coach: coach?.scene, donkey: donkey?.scene, truck: truck?.scene, car: car?.scene, sheep: sheep?.scene,
  })
  const stalls = street(daily, terrain)
  const ground = (x: number, z: number) => floor(x, z, height(x, z))
  const residents = person && pedestrians(daily, ground, world.config.scenery, person,
    era === '1930' || era === '1948' ? height : undefined)
  const trains = service(daily, route, world)
  scene.add(daily)
  if (pass) pass.apply(gravel, fountain?.scene, collect)
  else if (!renderer.shadowMap.enabled) {
    scene.background = new T.Color(0xf4f7fa)
    scene.fog = null
    daily.visible = false
    const plain = new T.MeshLambertMaterial({ side: T.DoubleSide, color: 0xcccccc })
    const colored = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
    scene.traverse(object => {
      if (object.name === 'contact' || object.name === 'vegetation' || object.name === 'ground-detail') object.visible = false
      if (object instanceof T.Mesh) {
        collect(object.material)
        object.material = object.geometry.hasAttribute('color') ? colored : plain
      }
    })
  }
  const lighting = lightEra(renderer, post, scene, camera, terrain, reversedDepth)
  const solid = (x: number, z: number) =>
    wall(x, z) || obstacle(x, z) || parked.blocked(x, z) || stalls(x, z) || !!fort?.(x, z)
  const tend = gardener && gardenWork(gardener.scene)
  const inspect = cloth && clothShop(cloth.scene)
  const view = new T.Frustum()
  const projection = new T.Matrix4()
  const bounds = new T.Sphere()
  let seconds = 0
  function inView(position: T.Vector3, radius: number, range: number) {
    return camera.position.distanceToSquared(position) < range * range &&
      view.intersectsSphere(bounds.set(position, radius))
  }
  function animate(dt: number) {
    seconds += dt
    camera.updateMatrixWorld()
    view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    const walking = residents?.(seconds, inView)
    const animals = parked.update(seconds, inView)
    const gardening = gardener && inView(gardener.scene.position, 2, 75)
    if (gardening) tend?.(seconds)
    if (cloth) inspect?.(dt, camera.position.distanceTo(cloth.scene.position))
    return walking || animals || gardening || (cloth && inView(cloth.scene.position, 2, 15)) ||
      (trains !== undefined && inView(trains.locomotive.position, 30, 600))
  }

  const sound = soundscape(camera, terrain, trains?.locomotive)
  let horse: ReturnType<typeof mount> | undefined
  function ridingHorse() {
    if (!horse) {
      horse = mount(camera)
      lighting.setup?.(horse.root)
      camera.add(horse.root)
      scene.add(camera)
    }
    return horse
  }
  let disposed = false
  function dispose() {
    if (disposed) return
    disposed = true
    lighting.dispose?.()
    const maps = new Set<T.Texture>(textures)
    const geometry = new Set<T.BufferGeometry>()
    scene.traverse(object => {
      if (object.customDepthMaterial) collect(object.customDepthMaterial)
      if (object instanceof T.SkinnedMesh) object.skeleton.dispose()
      if (object instanceof T.InstancedMesh) object.dispose()
      if (object instanceof T.Mesh || object instanceof T.Points || object instanceof T.Line) {
        collect(object.material)
        geometry.add(object.geometry)
      }
    })
    for (const material of materials) {
      for (const value of Object.values(material)) if (value instanceof T.Texture) maps.add(value)
      material.dispose()
    }
    for (const texture of maps) {
      texture.dispose()
      if (texture.image instanceof ImageBitmap) texture.image.close()
    }
    for (const buffer of geometry) buffer.dispose()
    scene.clear()
    sound.dispose()
  }
  return {
    camera, scene, daily, terrain, sky, solid, floor, animate, trains, sound, lighting,
    ridingHorse, dispose,
  }
}
