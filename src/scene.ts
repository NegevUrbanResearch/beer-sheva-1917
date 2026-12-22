import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { load } from './world'
import { landscape } from './landscape'
import { structures } from './structures'
import { planting } from './planting'
import { railPaths, railway } from './railway'
import { carriage } from './carriage'
import { street } from './street'
import { train } from './train'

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

export async function town(canvas: HTMLCanvasElement, structural = false, capture = false) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: capture,
    logarithmicDepthBuffer: true,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const camera = new T.PerspectiveCamera(65, 1, 0.14, 9700)
  const scene = new T.Scene()
  const loader = new GLTFLoader()
  const [terrain, annex, gardener, fountain, cloth, coach] = await Promise.all([
    load(),
    loader.loadAsync('./annex.glb'),
    loader.loadAsync('./gardener.glb'),
    loader.loadAsync('./fountain.glb'),
    loader.loadAsync('./cloth.glb'),
    loader.loadAsync('./carriage.glb'),
  ])
  const { height, world } = terrain
  world.tracks = railPaths(world.tracks)
  const { sky: updateLandscape, groundMaterial } = landscape(scene, terrain)
  const wall = structures(scene, terrain, annex.scene, cloth.scene)
  const { floor, main, route } = railway(scene, world, height, groundMaterial)
  const { obstacle, gravel } = planting(scene, terrain, gardener.scene, fountain.scene, cloth.scene.position, main)
  function sky(lens: T.PerspectiveCamera) {
    updateLandscape(lens)
    const reach = 0.18 * canvas.height * lens.projectionMatrix.elements[5]
    for (const tile of gravel)
      tile.visible = lens.view?.enabled || tile.boundingSphere!.distanceToPoint(lens.position) < reach
  }
  const daily = new T.Group()
  daily.add(gardener.scene, cloth.scene)
  const parked = carriage(daily, terrain, coach.scene)
  const residents = street(daily, terrain)
  const service = train(daily, route)
  scene.add(daily)
  if (structural) {
    renderer.shadowMap.enabled = false
    scene.background = new T.Color(0xf4f7fa)
    scene.fog = null
    daily.visible = false
    const plain = new T.MeshLambertMaterial({ side: T.DoubleSide, color: 0xcccccc })
    const colored = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
    scene.traverse(object => {
      if (object.name === 'sky' || object.name === 'vegetation' || object.name === 'ground-detail') object.visible = false
      if (object instanceof T.Mesh) object.material = object.geometry.hasAttribute('color') ? colored : plain
    })
  }
  const solid = (x: number, z: number) => wall(x, z) || obstacle(x, z) || parked(x, z) || residents.blocked(x, z)
  const tend = gardenWork(gardener.scene)
  const inspect = clothShop(cloth.scene)
  const view = new T.Frustum()
  const projection = new T.Matrix4()
  const bounds = new T.Sphere()
  let seconds = 0, railTime = 0
  function showTrain(place: 'station' | 'bridge', still: boolean) {
    const bridge = world.crossings.find(b => b.id === 'south')!
    railTime = place === 'station' ? (still ? 10 : 0) : service.crossingTime(bridge.offset) - (still ? 0 : 3)
    service.update(railTime)
  }
  function inView(position: T.Vector3, radius: number, range: number) {
    return camera.position.distanceToSquared(position) < range * range &&
      view.intersectsSphere(bounds.set(position, radius))
  }
  function advanceTrain(dt: number) {
    railTime += dt
    service.update(railTime)
  }
  function animate(dt: number) {
    seconds += dt
    camera.updateMatrixWorld()
    view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    const nearby = residents.pedestrians.some(mesh => {
      const { center, radius } = mesh.boundingSphere!
      return inView(center, radius, radius + 140)
    })
    if (nearby) residents.update(seconds)
    const walking = nearby && residents.pedestrians.some(mesh =>
      mesh.children.some(person => inView(person.position, 2, 140)))
    const gardening = inView(gardener.scene.position, 2, 75)
    if (gardening) tend(seconds)
    inspect(dt, camera.position.distanceTo(cloth.scene.position))
    return walking || gardening || inView(cloth.scene.position, 2, 15) ||
      inView(service.locomotive.position, 30, 600)
  }
  return {
    renderer, camera, scene, daily, terrain, sky, solid, floor, animate,
    showTrain, advanceTrain, stageStation: service.stageStation, locomotive: service.locomotive,
  }
}
