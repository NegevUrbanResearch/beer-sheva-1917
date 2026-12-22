import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import * as T from 'three'
import { railPaths, railway } from '../src/railway.ts'
import { train } from '../src/train.ts'
import { terrainHeight } from '../src/world.ts'

const world = JSON.parse(await readFile('public/world.json', 'utf8'))
const survey = world.tracks
world.tracks = railPaths(survey)
const data = await readFile('public/ground.bin')
const height = terrainHeight(world.axis, new Int16Array(data.buffer, data.byteOffset, data.length / 2))
const scene = new T.Scene()
const earth = new T.MeshBasicMaterial()
const { floor, main, route } = railway(scene, world, height, earth)

const tiles = new Map()
const cell = x => Math.floor(x / 3)
for (const mesh of scene.children) {
  const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry
  const positions = geometry.attributes.position
  const transform = new T.Matrix4()
  const point = i => new T.Vector3().fromBufferAttribute(positions, i).applyMatrix4(transform)
  for (let j = 0; j < (mesh.count ?? 1); j++) {
    if (mesh.isInstancedMesh) mesh.getMatrixAt(j, transform)
    for (let i = 0; i < positions.count; i += 3) {
      const triangle = new T.Triangle(point(i), point(i + 1), point(i + 2))
      if (Math.abs(triangle.getNormal(new T.Vector3()).y) < 0.98) continue
      const { a, b, c } = triangle
      for (let x = cell(Math.min(a.x, b.x, c.x)); x <= cell(Math.max(a.x, b.x, c.x)); x++) {
        for (let z = cell(Math.min(a.z, b.z, c.z)); z <= cell(Math.max(a.z, b.z, c.z)); z++) {
          const key = x + ',' + z
          if (!tiles.has(key)) tiles.set(key, [])
          tiles.get(key).push({ triangle, beam: mesh.isInstancedMesh })
        }
      }
    }
  }
}

const ray = new T.Ray(new T.Vector3(), new T.Vector3(0, -1, 0))
const hit = new T.Vector3()
function top(x, z, surfaceOnly = false) {
  ray.origin.set(x, 100, z)
  let y = -Infinity
  for (const { triangle: { a, b, c }, beam } of tiles.get(cell(x) + ',' + cell(z)) ?? []) {
    if (surfaceOnly && beam) continue
    if (ray.intersectTriangle(a, b, c, false, hit)) y = Math.max(y, hit.y)
  }
  return y
}

for (const [name, points] of Object.entries(world.tracks)) {
  for (const [x, z] of survey[name])
    assert.ok(points.some(([a, b]) => a === x && b === z), name + ' survey control')
  if (name !== 'main') {
    const vectors = points.slice(1).map(([x, z], i) => new T.Vector2(x - points[i][0], z - points[i][1]))
    const bend = Math.max(...vectors.slice(1).map((v, i) => v.angleTo(vectors[i])))
    assert.ok(T.MathUtils.radToDeg(bend) < 5, name + ' has a kink')
    console.log(name, 'maximum bend (degrees)', T.MathUtils.radToDeg(bend).toFixed(2))
  }
  let previous = floor(...points[0], Infinity)
  let sections = 0, sleepers = 0
  for (let i = 1; i < points.length; i++) {
    const [x0, z0] = points[i - 1]
    const dx = points[i][0] - x0, dz = points[i][1] - z0
    const length = Math.hypot(dx, dz)
    for (let s = 0.25; s < length; s += 0.5) {
      const x = x0 + dx * s / length, z = z0 + dz * s / length
      const where = name + ' segment ' + i + ' at ' + s + ' m'
      const walk = floor(x, z, previous)
      const bed = top(x, z, true)
      assert.ok(bed > height(x, z), 'Buried or missing ballast on ' + where)
      const surface = top(x, z)
      assert.ok(Math.abs(walk - surface) < 0.14, 'Walking surface on ' + where)
      assert.ok(Math.abs(previous - walk) < 0.17, 'Step on ' + where)
      const tie = surface - bed
      if (tie > 0.08 && tie < 0.12) sleepers++
      for (const sign of [-1, 1]) {
        const spread = name === 'main' && Math.min(s, length - s) < 2.5 ? 4 : 0
        let rail = -Infinity
        for (let j = -spread; j <= spread; j++) {
          const side = sign * 0.56 + j * 0.04
          const u = x - side * dz / length, v = z + side * dx / length
          rail = Math.max(rail, top(u, v))
          assert.ok(bed > height(u, v), 'Buried track on ' + where)
        }
        assert.ok(Math.abs(rail - bed - 0.22) < 0.015, 'Rail height on ' + where)
      }
      previous = walk
      sections++
    }
  }
  assert.ok(sleepers > sections / 5, 'Missing sleepers on ' + name)
  console.log(name, sections, 'track sections checked')
}

const yardBuildings = ['station-0', 'shed-4', 'shed-5', 'shed-6'].map(id =>
  world.buildings.find(b => b.id === id))
function clearance({ x, z }, { at, bearing, width, depth }) {
  const c = Math.cos(bearing), s = Math.sin(bearing)
  const dx = x - at[0], dz = z - at[1]
  const along = Math.max(0, Math.abs(dx * c + dz * s) - width / 2)
  const cross = Math.max(0, Math.abs(dz * c - dx * s) - depth / 2)
  return Math.hypot(along, cross)
}
const platform = world.tracks.platform
for (const joint of [platform[0], platform.at(-1)]) {
  const index = world.tracks.main.findIndex(([x, z]) => x === joint[0] && z === joint[1])
  assert.ok(index > 0 && index < world.tracks.main.length - 1, 'Platform joins main')
  const branch = joint === platform[0] ? platform[1] : platform.at(-2)
  const approach = world.tracks.main[index + (joint === platform[0] ? -1 : 1)]
  const before = new T.Vector2(...joint).sub(new T.Vector2(...approach))
  const after = new T.Vector2(...branch).sub(new T.Vector2(...joint))
  assert.ok(T.MathUtils.radToDeg(before.angleTo(after)) < 5, 'Smooth platform turnout')
}
const gaps = yardBuildings.map(() => Infinity)
let previousBed
for (let s = -128; s <= 165; s += 0.25) {
  const p = route.at(route.station + s)
  if (previousBed) assert.ok(Math.abs(p.y - previousBed.y) < 0.02501 * 0.25, 'Passenger route grade at ' + s)
  previousBed = p
  for (const [i, b] of yardBuildings.entries()) gaps[i] = Math.min(gaps[i], clearance(p, b))
  for (const side of [-0.56, 0.56]) {
    const rail = route.at(route.station + s, side)
    assert.ok(Math.abs(top(rail.x, rail.z) - rail.y - 0.221) < 0.015, 'Passenger route on rails at ' + s)
  }
}
for (const [i, b] of yardBuildings.entries()) {
  assert.ok(gaps[i] > 3, b.id + ' platform track clearance')
  console.log(b.id, 'centerline to footprint (m)', gaps[i].toFixed(2))
}
for (const offset of [-12, 0, 12]) {
  const center = route.at(route.station + offset)
  const wall = clearance(center, { ...yardBuildings[0], depth: 10 })
  assert.ok(wall >= 3.3 && wall <= 4, 'Centerline to modeled 10 m wide station')
  for (let d = 2; d < 10; d += 0.25) {
    const { x, z } = route.at(route.station + offset, -d)
    const bed = top(x, z, true)
    assert.ok(bed > height(x, z), 'Missing packed gravel between tracks')
    assert.ok(Math.abs(floor(x, z, height(x, z)) - bed) < 0.03, 'Gravel walking height at ' + d)
  }
}

const slopes = scene.children.filter(mesh => mesh.material === earth)
const probe = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0))
for (const { at, id, offset, length } of world.crossings) {
  const ground = height(...at)
  assert.equal(floor(...at, ground), ground, id + ' below')
  assert.ok(floor(...at, 20) > ground + 3, id + ' above')
  for (const end of [-1, 1]) {
    for (const side of [-1, 1]) {
      for (const distance of [2, 3, 4, 6, 8, 10, 12]) {
        const { x, z } = main.at(offset + end * (length / 2 + 3), side * distance)
        probe.ray.origin.set(x, 100, z)
        const [hit] = probe.intersectObjects(slopes, false)
        const terrain = height(x, z)
        const visible = Math.max(terrain, hit?.point.y ?? -Infinity)
        const error = Math.abs(floor(x, z, terrain) - visible)
        assert.ok(error < 0.14, `${id} fill differs from walking height by ${error} m at ${x},${z}`)
      }
    }
  }
}

const rollingStock = new T.Group()
const { update, locomotive, crossingTime, stageStation } = train(rollingStock, route)
const wheels = rollingStock.getObjectByName('wheelsets')
const boxcars = rollingStock.getObjectByName('boxcars')
function instance(mesh, index) {
  const matrix = new T.Matrix4()
  mesh.getMatrixAt(index, matrix)
  return matrix
}
const approach = locomotive.position.clone()
update(7)
const stopped = locomotive.position.clone()
const parked = instance(wheels, 0)
assert.ok(approach.distanceTo(stopped) > 15, 'Train approaches the station')
assert.ok(clearance(stopped, yardBuildings[0]) < 4, 'Stop beside passenger platform')
assert.ok(clearance(new T.Vector3().setFromMatrixPosition(instance(boxcars, 1)), yardBuildings[0]) < 4,
  'Boxcars stop at the passenger platform')
update(16)
assert.ok(stopped.equals(locomotive.position) && parked.equals(instance(wheels, 0)), 'Station dwell')
update(18)
assert.ok(stopped.distanceTo(locomotive.position) > 0.4, 'Departure from rest')
assert.ok(new T.Vector3().setFromMatrixColumn(parked, 0)
  .angleTo(new T.Vector3().setFromMatrixColumn(instance(wheels, 0), 0)) > 1, 'Driving wheels turn')
assert.ok(boxcars.count >= 3 && boxcars.count <= 4)
stageStation()
const scan = JSON.parse(await readFile('data/cameras.json', 'utf8')).find(view => view.id === 'station')
const camera = new T.PerspectiveCamera(scan.fov, scan.width / scan.height)
camera.position.fromArray(scan.position)
camera.rotation.set(scan.pitch, scan.yaw, scan.roll, 'YXZ')
camera.updateMatrixWorld()
const vertices = locomotive.geometry.getAttribute('position')
const cab = new T.Box2()
for (let i = 0; i < vertices.count; i++) {
  const vertex = new T.Vector3().fromBufferAttribute(vertices, i)
  if (vertex.x < 3 || vertex.y < 3.2) continue
  const { x, y } = locomotive.localToWorld(vertex).project(camera)
  cab.expandByPoint(new T.Vector2((x + 1) * scan.width / 2, (1 - y) * scan.height / 2))
}
console.log('Station cab roof (scan px)', cab.min.x.toFixed(1), cab.max.x.toFixed(1), cab.min.y.toFixed(1))
assert.ok(Math.abs(cab.min.x - 232) < 20 && Math.abs(cab.min.y - 274) < 10,
  'Cab roof at LOC 13709-00142')
update(10)
assert.ok(stopped.equals(locomotive.position), 'Timetable resumes after photo staging')
for (const { id, offset, at } of world.crossings) {
  const t = crossingTime(offset)
  update(t)
  assert.ok(Math.hypot(locomotive.position.x - at[0], locomotive.position.z - at[1]) < 0.1, id + ' center')
  for (let i = 0; i < boxcars.count; ++i) {
    const car = new T.Vector3().setFromMatrixPosition(instance(boxcars, i))
    assert.ok(car.distanceTo(main.at(offset - 7.5 * (i + 1), 0, 0.221)) < 0.05, id + ' trailing car on rails')
  }
  console.log(id, 'train crossing (s)', t.toFixed(2))
}

const previousTrain = approach.clone()
let reversed = false
for (let t = 0.25; t <= 780; t += 0.25) {
  update(t)
  const nearestCar = new T.Vector3().setFromMatrixPosition(instance(boxcars, 0))
  const coupling = locomotive.worldToLocal(nearestCar)
  assert.ok(Math.abs(coupling.x + 7.5) < 0.45, 'Boxcars stay at the chimney end at ' + t)
  assert.ok(previousTrain.distanceTo(locomotive.position) < 3, 'Continuous route at ' + t)
  if (locomotive.position.z < previousTrain.z) reversed = true
  previousTrain.copy(locomotive.position)
}
assert.ok(reversed, 'Train makes the return trip')

for (const [name, x, z] of [['station gravel', -670, -332], ['loading dock', -278, -60]]) {
  const ground = height(x, z)
  const y = top(x, z)
  if (name === 'station gravel') assert.ok(y > ground && y < ground + 0.2, 'Flush station forecourt')
  else assert.ok(y > ground + 0.2, name + ' surface')
  assert.ok(Math.abs(floor(x, z, ground) - y) < 0.03, name + ' walking height')
}

const profiles = []
for (const [road, x, z] of [
  ['Jerusalem', -1038.156, -491.135],
  ['aerodrome', -34.94, -108.674],
  ['cemetery', 134.441, -54.525],
  ['Hebron', 839.46, 360.93],
  ['well road', 951.685, 616.009],
]) {
  const planks = top(x, z)
  assert.ok(Math.abs(planks - top(x, z, true) - 0.2) < 0.015, road + ' crossing')
  assert.ok(Math.abs(floor(x, z, height(x, z)) - planks) < 0.02, road + ' walking height')

  const { points } = world.roads.find(r => r.id === road)
  const center = new T.Vector2(x, z)
  const segments = points.slice(1).map((p, i) => {
    const a = new T.Vector2(...points[i])
    const delta = new T.Vector2(...p).sub(a)
    const t = T.MathUtils.clamp(center.clone().sub(a).dot(delta) / delta.lengthSq(), 0, 1)
    return { distance: a.addScaledVector(delta, t).distanceTo(center), axis: delta.normalize() }
  })
  const { axis } = segments.sort((a, b) => a.distance - b.distance)[0]
  const section = []
  for (let i = -120; i <= 120; i++) {
    const s = i / 10
    const p = center.clone().addScaledVector(axis, s)
    const terrain = height(p.x, p.y)
    const mesh = Math.max(terrain, top(p.x, p.y))
    const walking = floor(p.x, p.y, terrain)
    section.push({ s, terrain, mesh, walking })
  }
  const approach = section.filter(({ s }) => Math.abs(s) >= 2)
  const error = approach.reduce((sum, p) => sum + Math.abs(p.walking - p.mesh), 0) / approach.length
  console.log(road, 'mean ramp height error (mm)', (1000 * error).toFixed(2))
  assert.ok(error < 0.005, road + ' ramp meets walking surface')
  profiles.push({ road, section, error })
}
if (process.argv[2]) await writeFile(process.argv[2], JSON.stringify(profiles))
