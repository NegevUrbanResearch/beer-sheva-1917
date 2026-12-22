import * as T from 'three'
import { bankDetails } from './banks'
import { civicGarden } from './garden'
import { streetDistance } from './map'
import type { Line } from './railway'
import { Batch } from './structures'
import { trees } from './trees'
import { random, type Point, type Terrain } from './world'

function inside(x: number, z: number, points: Point[]) {
  let inPlot = false
  for (const [i, [a, b]] of points.entries()) {
    const [c, d] = points[(i + 1) % points.length]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) inPlot = !inPlot
  }
  return inPlot
}

export function planting(scene: T.Scene, { world, height }: Terrain, gardener: T.Group, fountain: T.Group, counter: T.Vector3, main: Line) {
  const rng = random(604)
  const beds = random(884)
  const wood = new Batch()
  const pebble = new T.IcosahedronGeometry(0.5)
  const stones = new Batch(pebble)
  const roadGravel = new Map<string, Batch>()
  const plants = trees(height)
  const { tree, shrub, tuft, rosette, contact, draw } = plants
  contact(counter.x, height(counter.x, counter.z), counter.z, 2.3)
  const barriers: ((x: number, z: number) => boolean)[] = []
  for (const { kind, points } of world.gardens) {
    if (kind === 'orchard') {
      const xs = points.map((p) => p[0]),
        zs = points.map((p) => p[1])
      for (let x = Math.min(...xs); x < Math.max(...xs); x += 9)
        for (let z = Math.min(...zs); z < Math.max(...zs); z += 8)
          if (inside(x, z, points)) tree(x + rng(), z + rng(), 3 + rng() * 1.6)
      continue
    }
    const { x, z, angle, point: garden, local, outside, fences, basinRadius } = civicGarden(world)
    barriers.push((a, b) => Math.hypot(a - x, b - z) < basinRadius + 0.4 ||
      fences.some(fence => fence.blocks(a, b)))
    const [footX, footZ] = garden(1.9, -15.9)
    const ground = height(footX, footZ)
    gardener.position.set(footX, ground, footZ)
    gardener.rotation.y = -angle
    const center = height(x, z)
    fountain.position.set(x, center, z)
    fountain.rotation.y = Math.PI / 2 - angle
    for (const model of [gardener, fountain]) {
      model.traverse((mesh) => {
        mesh.castShadow = mesh.receiveShadow = true
      })
      scene.add(model)
    }
    contact(x, center, z, 7.5)
    contact(footX, ground, footZ, 1.15)
    const posts = new Set<Point>()
    for (const { kind, bays, from, to, at, length, ux, uz } of fences) {
      const bearing = Math.atan2(uz, ux)
      const field = kind === 'field'
      const span = length / bays
      const top = field ? 1.07 : 1.55
      const levels = field ? [0.34, 0.67, 0.98] : [0.31, 0.68, 1.05, 1.39]
      function beam(start: number, end: number, low: number, high: number, size: number, color: number) {
        const [a, b] = at(start), [c, d] = at(end)
        const y = height(a, b) + low, h = height(c, d) + high
        wood.add(color, (a + c) / 2, (h + y) / 2, (b + d) / 2,
          Math.hypot(end - start, h - y), size, size, bearing, Math.atan2(h - y, end - start))
      }
      for (let i = 0; i <= bays; i++) {
        const s = i * span
        const [a, b] = at(s)
        if (i) {
          for (const level of levels) beam(s - span, s, level, level, 0.009, 0x807461)
        }
        const end = i === 0 ? from : i === bays ? to : undefined
        if (end && posts.has(end)) continue
        if (end) posts.add(end)
        const width = end ? 0.072 : 0.05
        const h = top + (end ? 0.07 : 0.035 * Math.sin(i * 7))
        wood.add(field ? 0x917a5d : 0xeadbc1, a, height(a, b) + h / 2, b, width, h, width, bearing)
      }
      const brace = field ? 0.84 : 1.22
      const paint = field ? 0x887457 : 0xe3d2b6
      beam(0, brace, top - 0.17, 0.04, 0.052, paint)
      beam(length - brace, length, 0.04, top - 0.17, 0.052, paint)
      if (kind === 'gate') {
        for (let i = 0; i < 3; i++) {
          const [a, b] = at(-0.1 - i * 0.2)
          wood.add(i === 1 ? 0xad9473 : 0xc6b18f, a, height(a, b) + 0.045, b, 0.193, 0.32, 0.22, bearing)
        }
      }
    }
    function curb(start: Point, end: Point, edging = false) {
      const [a, b] = garden(...start), [c, d] = garden(...end)
      const bearing = Math.atan2(d - b, c - a)
      const length = Math.hypot(c - a, d - b)
      const count = Math.round(length / 0.66)
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count
        const u = a + t * (c - a), v = b + t * (d - b)
        const h = (edging ? 0.063 : 0.105) + 0.014 * Math.sin(i * 8)
        wood.add(i % 4 ? 0xe2d2b3 : 0xd3bd9b, u, height(u, v) + h - 0.15, v,
          length / count - 0.012, 0.3, edging ? 0.11 : 0.21, bearing)
      }
    }
    curb([-25, -25], [27, -25])
    curb([-25, -25], [-26.9, -9])
    curb([27, -25], [30, -2])
    curb([30, 1.8], [28.7, 26])
    curb([28.7, 26], [3, 26])
    function bedEdge(p: Point): Point {
      const [u, v] = local(...p)
      return [u * 0.96, v * 0.96]
    }
    for (const { from, to, kind } of fences) {
      if (kind !== 'field') curb(bedEdge(from), bedEdge(to), true)
    }
    for (let i = -7; i <= 7; i++) {
      if (i !== 0) tree(...garden(i * 3.15, -24.55), 2.65 + 0.28 * Math.sin(7 * i), angle)
    }
    const nursery = random(351)
    for (let i = 0; i < 8; i++) {
      const u = -4 + i * 3.75
      for (let j = 0; j < 9; j++) {
        if (j === 4 || i === 3 || nursery() < 0.14) continue
        shrub(...garden(u + nursery() * 0.6, 47 + j * 2.25), 0.53 + nursery() * 0.85)
      }
    }
    for (let i = -23; i <= 6; i++) {
      const [a, b] = garden(-32.7, i)
      wood.add(0xcab493, a, height(a, b) - 0.05, b, 0.99, 0.29, 0.25, angle + Math.PI / 2)
      if ([-22, -18, -14, -10, -3, 3].includes(i)) tree(...garden(-32.2, i), 2.1 + nursery() * 0.47, angle)
    }
    for (const u of [-8, 8, 14, 20]) tree(...garden(u, 26.8), 2.6 + nursery() * 0.5, angle)
    tree(...garden(-52, 9), 6.4)
    for (let v = -24; v < 15; v += 2) {
      if (Math.abs(v) > 2) shrub(...garden(-47.7, v), 0.32 + nursery() * 0.55)
    }
    tree(...garden(-31, 6), 4.2)
    const outerBed = (u: number, v: number) => u < -8 && v < -4 && Math.hypot(u, v) > 16
    for (let i = -4; i <= 4; i++)
      for (let j = -4; j <= 4; j++) {
        if (i === 0 || j === 0 || Math.abs(Math.hypot(i, j) - 3) < 0.55) continue
        const dx = i * 5.1 + rng() - 0.5,
          dz = j * 4.9 + rng() - 0.5
        const h = 1.28 + rng() * 1.96 + (j < -1 && i > 1 ? 1.25 : 0)
        if (outside(dx, dz) > -1) continue
        if (outerBed(dx, dz)) rosette(...garden(dx, dz), 0.32)
        else tree(...garden(dx, dz), Math.hypot(dx, dz) < 12 ? h * 0.78 : h)
      }
    for (let i = -9; i <= 9; i++)
      for (let j = -9; j <= 9; j++) {
        if (i === 0 || j === 0 || rng() < 0.2) continue
        const dx = i * 2.51 + rng() * 0.7 - 0.35,
          dz = j * 2.47 + rng() * 0.7 - 0.35
        const radius = Math.hypot(dx, dz)
        if (outside(dx, dz) > -1.2 || radius < 5.7 || Math.abs(radius - 14.5) < 2.1) continue
        const room = Math.min(Math.abs(dx), Math.abs(dz), Math.abs(radius - 14.5)) - 1.25
        const h = 0.62 + rng() ** 1.42 * 1.25
        if (outerBed(dx, dz)) {
          shrub(...garden(dx, dz), h * 0.29, room)
          continue
        }
        shrub(...garden(dx, dz), h, room)
        if (beds() < 0.72) {
          const offset = Math.sign(dx) * (0.64 + beds() * 0.54)
          if (Math.abs(Math.hypot(dx + offset, dz) - 14.5) >= 2)
            shrub(...garden(dx + offset, dz), 0.39 + beds() * 0.46)
        }
      }
    const border = random(243)
    for (const side of [-1, 1]) {
      for (let i = -23; i <= 23; i++) {
        if (Math.abs(i) < 6 || Math.abs(Math.abs(i) - 14.5) < 2) continue
        const inset = side * (1.65 + border() * 0.24)
        if (border() < 0.64) rosette(...garden(i + border() * 0.42, inset), 0.27 + border() * 0.39)
        if (border() < 0.64) rosette(...garden(inset, i + border() * 0.42), 0.24 + border() * 0.46)
      }
    }
    for (const radius of [12.5, 16.5]) {
      const count = Math.round((2 * Math.PI * radius) / 1.27)
      for (let i = 0; i < count; i++) {
        const t = (i * 2 * Math.PI) / count
        const dx = Math.cos(t) * radius,
          dz = Math.sin(t) * radius
        if (Math.min(Math.abs(dx), Math.abs(dz)) > 2 && beds() > 0.1)
          shrub(...garden(dx, dz), 0.38 + beds() * 0.41)
      }
    }
  }
  const street = world.roads.find((r) => r.id === 'civic-street')!
  const [x0, z0] = street.points[0],
    [x1, z1] = street.points[1]
  const angle = Math.atan2(z1 - z0, x1 - x0)
  for (let s = 142; s < 318; s += 9) {
    for (const edge of [-1, 1]) {
      if (edge === 1 && s < 235) continue
      if (s < 184 || Math.abs(s - 244) < 8 || Math.abs(s - 312) < 10) continue
      tree(
        x0 + s * Math.cos(angle) - edge * 7.8 * Math.sin(angle),
        z0 + s * Math.sin(angle) + edge * 7.8 * Math.cos(angle),
        2.71 + rng() * 1.22,
        angle,
      )
    }
  }
  const gardenStreet = world.roads.find((r) => r.id === 'garden-street')!
  const [gx, gz] = gardenStreet.points[2],
    [px, pz] = gardenStreet.points[3]
  const bearing = Math.atan2(pz - gz, px - gx)
  const edge = gardenStreet.width / 2 + 1.7
  for (const distance of [-22, -16, -10, 10, 14.5, 19, 23.5, 28, 31.8, 37.05, 44, 49, 54, 59]) {
    tree(
      gx + Math.cos(bearing) * distance - Math.sin(bearing) * edge,
      gz + Math.sin(bearing) * distance + Math.cos(bearing) * edge,
      2.61 + rng() * 1.04,
      bearing,
    )
  }

  const market = world.roads.find((r) => r.id === 'market-road')!
  for (let i = 0; i < 4; i++) {
    const [x, z] = market.points[i]
    const [a, b] = market.points[i + 1]
    const angle = Math.atan2(b - z, a - x)
    const length = Math.hypot(a - x, b - z)
    const c = Math.cos(angle), s = Math.sin(angle)
    const edge = market.width / 2
    for (const sign of [-1, 1]) {
      const count = Math.round(length - 18)
      for (let j = 0; j < count; j++) {
        const t = 9 + (j + 0.5) * (length - 18) / count
        const u = x + t * c - sign * s * edge
        const v = z + t * s + sign * c * edge
        wood.add(j % 5 ? 0xcab493 : 0xbca785, u, height(u, v) - 0.04, v, (length - 18) / count - 0.02, 0.32, 0.31, angle)
      }
    }
    if (i === 0) continue
    const u = x + 12 * c, v = z + 12 * s
    const span = edge + 0.42
    const left = height(u + s * span, v - c * span)
    const right = height(u - s * span, v + c * span)
    for (const sign of [-1, 1]) {
      const px = u - sign * s * span, pz = v + sign * c * span
      const base = sign === 1 ? right : left
      wood.add(0x524232, px, base + 2.85, pz, 0.14, 6.1, 0.14, angle)
      barriers.push((a, b) => (a - px) ** 2 + (b - pz) ** 2 < 0.19)
      for (const level of [5.15, 5.59]) {
        wood.add(0x49382c, px, base + level, pz, 0.61, 0.064, 0.065, angle)
        wood.add(0xc6c1aa, px + 0.21 * c, base + level + 0.07, pz + 0.21 * s, 0.084, 0.13, 0.084, angle)
      }
    }
    const cable = (t: number) => left + t * (right - left) - 1.36 * t * (1 - t)
    for (let j = 0; j < 10; j++) {
      const y0 = cable(j / 10), y1 = cable((j + 1) / 10)
      const cross = span * ((j + 0.5) / 5 - 1)
      for (const level of [5.28, 5.72])
        wood.add(0x453930, u + 0.21 * c - cross * s, level + (y0 + y1) / 2, v + 0.21 * s + cross * c,
          Math.hypot(span / 5, y1 - y0), 0.018, 0.018, angle + Math.PI / 2, Math.atan2(y1 - y0, span / 5))
    }
  }

  const mosque = world.buildings.find((b) => b.kind === 'mosque')!
  const cos = Math.cos(mosque.bearing),
    sin = Math.sin(mosque.bearing)
  function court(u: number, v: number): Point {
    return [mosque.at[0] + u * cos - v * sin, mosque.at[1] + u * sin + v * cos]
  }
  for (const [left, right] of [
    [-9, 3],
    [10, 22],
  ]) {
    for (let i = left; i < right; i++) {
      const [a, b] = court(i + 0.5, 14.4)
      wood.add(i % 3 ? 0xc1ab88 : 0xb29c79, a, height(a, b) - 0.04, b, 0.99, 0.32, 0.29, mosque.bearing)
    }
    for (const edge of [left, right]) {
      for (let i = 0; i < 6; i++) {
        const [a, b] = court(edge, 8.75 + i)
        wood.add(0xc1ab88, a, height(a, b) - 0.04, b, 0.29, 0.32, 0.99, mosque.bearing)
      }
    }
  }
  for (const u of [-7.8, -5.5, -3.2, -0.9, 1.4, 11.7, 14.1, 16.5, 18.8, 20.9]) {
    shrub(...court(u, 10.4 + rng()), 0.79 + rng() * 0.88)
    shrub(...court(u - 0.45, 12.5 + rng()), 0.51 + rng() * 0.5)
    shrub(...court(u - 0.98, 11.6 + beds()), 0.44 + beds() * 0.43)
  }
  const seedlings = random(394)
  for (const [plot, [a, b, c, d]] of world.cultivation.entries()) {
    for (let i = 0; i < 24; i++)
      for (let j = 0; j < 108; j++) {
        const r = (i + 0.5) / 24,
          t = (j + 0.5) / 108
        if (
          Math.abs(r - 0.5) < 0.032 ||
          Math.abs(t - 1 / 3) < 0.022 ||
          Math.abs(t - 2 / 3) < 0.022 ||
          rng() < 0.13
        )
          continue
        const u = (1 - r) * (1 - t),
          v = r * (1 - t)
        const sparse = plot === 0 && t < 0.32
        const x = u * a[0] + v * b[0] + r * t * c[0] + (1 - r) * t * d[0] + (sparse ? seedlings() * 0.64 - 0.32 : 0)
        const z = u * a[1] + v * b[1] + r * t * c[1] + (1 - r) * t * d[1] + (sparse ? seedlings() * 0.64 - 0.32 : 0)
        const y = height(x, z)
        const color = rng() < 0.5 ? 0x9d9d52 : 0x74823c
        const scale = sparse ? 0.32 + seedlings() * 0.4 : 1
        tuft(new T.Vector3(x, y + 0.16 * scale, z), 1.12 * scale, (0.65 + rng() * 0.22) * scale, color)
      }
  }
  for (const line of world.channels) {
    for (let i = 1; i < line.length; i++) {
      const [a, b, w] = line[i - 1],
        [c, d] = line[i]
      for (let j = 0; j < 90; j++) {
        const t = rng(),
          x = a + t * (c - a) + (rng() - 0.5) * w,
          z = b + t * (d - b) + (rng() - 0.5) * w
        const h = 0.04 + rng() ** 3 * 0.41
        stones.add(0x998566, x, height(x, z), z, h * 2.1, h, h * 1.3, rng() * 6)
        if (rng() < 0.12) tuft(new T.Vector3(x, height(x, z) + 0.13, z), 1.2, 0.78, 0x9b914a)
      }
    }
  }
  function verge(id: string, x: number, z: number) {
    if (Math.hypot(x - mosque.at[0], z - mosque.at[1]) > 150) return
    if (world.roads.some((road) => road.id !== id && streetDistance(road.points, x, z) < road.width / 2 + 0.7))
      return
    for (let j = 0; j < 12; j++) {
      const u = x + beds() * 1.6 - 0.8, v = z + beds() * 1.6 - 0.8
      const size = 0.035 + beds() ** 3 * 0.15
      stones.add(j % 3 ? 0xa48662 : 0xd3b485, u, height(u, v), v, size, size * 0.61, size * 1.46, beds() * 6)
    }
    if (beds() < 0.55) {
      const h = 0.09 + beds() * 0.24
      tuft(new T.Vector3(x, height(x, z) + h * 0.24, z), h * 2, h, 0x949246)
    }
  }
  for (const { id, points, width } of world.roads) {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        [c, d] = points[i],
        length = Math.hypot(c - a, d - b)
      if (['civic-street', 'garden-street', 'palace-lane', 'courthouse-lane', 'market-road'].includes(id)) {
        for (let k = 0; k < length * 0.43; k++) {
          const t = beds()
          const s = (k % 2 ? -1 : 1) * (width / 2 + beds() * 1.1 - 0.3) / length
          verge(id, a + t * (c - a) - s * (d - b), b + t * (d - b) + s * (c - a))
        }
      }
      for (let j = 0; j < length * 0.85; j++) {
        const t = rng(),
          s = ((rng() - 0.5) * width) / length,
          x = a + t * (c - a) - s * (d - b),
          z = b + t * (d - b) + s * (c - a)
        const h = 0.018 + rng() ** 3 * 0.08
        const tile = `${Math.floor(x / 256)},${Math.floor(z / 256)}`
        if (!roadGravel.has(tile)) roadGravel.set(tile, new Batch(pebble))
        roadGravel.get(tile)!.add(j % 2 ? 0xb39871 : 0x988168, x, height(x, z), z, h * 1.8, h * 0.61, h, rng() * 6)
      }
    }
  }
  for (const [species, x, z, h] of world.inferredTrees) plants[species](x, z, h)
  bankDetails(scene, world, height, main, plants)
  wood.draw(scene)
  stones.draw(scene, false)
  const gravel = Array.from(roadGravel.values(), batch => batch.draw(scene, false))
  for (const tile of gravel) tile.computeBoundingSphere()
  const trunk = draw(scene)
  const person = gardener.position
  const obstacle = (x: number, z: number) =>
    barriers.some((blocked) => blocked(x, z)) || Math.hypot(x - person.x, z - person.z) < 0.78 || trunk(x, z)
  return { obstacle, gravel }
}
