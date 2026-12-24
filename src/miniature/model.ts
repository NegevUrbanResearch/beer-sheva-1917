import { worlds } from 'virtual:miniature'
import { origin } from '../eraColors'

export type Point = [number, number]
export const mix = (a: number, b: number, amount: number) => a + (b - a) * amount
export const clamp = (n: number) => Math.max(0, Math.min(1, n))
export function ease(n: number) {
  const t = clamp(n)
  return t * t * (3 - 2 * t)
}

function seed(x: number, z: number) {
  const n = Math.sin(x * 32.413 + z * 17.2) * 7321.86
  return n - Math.floor(n)
}

function tint(color: string, amount: number) {
  return '#' + [1, 3, 5].map(i =>
    Math.round(parseInt(color.slice(i, i + 2), 16) * amount).toString(16).padStart(2, '0')).join('')
}

const heights: Record<string, number> = {
  mosque: 10, residence: 9, station: 11, palace: 12, fort: 9, waterTower: 11, shed: 3, ruin: 1.8, gabled: 8, shop: 4,
}

type Footprint = typeof worlds[number]['buildings'][number]

function building([id, kind, x, z, width, depth, angle, parts, form]: Footprint, era: number) {
  const c = Math.cos(angle), s = Math.sin(angle)
  const position = (u: number, v: number): Point => [x + u * c - v * s, z + u * s + v * c]
  const random = seed(x, z)
  const height = heights[kind] ?? 4.3 + random * 2.5
  const tile = !parts && (form === 'tiled' || ['station', 'gabled', 'residence'].includes(kind))
  const blocks = parts ?? [[0, 0, width, depth]]
  const pieces = blocks.map(([u, v, w, d, wall, h]) => ({
    corners: [position(u - w / 2, v - d / 2), position(u + w / 2, v - d / 2),
      position(u + w / 2, v + d / 2), position(u - w / 2, v + d / 2)],
    ridge: tile ? [position(u - w * .36, v), position(u + w * .36, v)] : undefined,
    height: wall ? 1.4 : h ?? height,
  }))
  const radial = Math.hypot(x + 365, z - 162)
  const order = [radial * .77 + (x + z) * .18, z * .76 - x * .25,
    Math.atan2(z - 275, x + 270) * 125 + radial * .52][era]
  const color = origin(id)
  return { x, z, kind, era, until: era + 1, order, random, rank: 0, pieces,
    color, dark: tint(color, .53), light: tint(color, .75) }
}

export type Building = ReturnType<typeof building>

function route(points: Point[]) {
  let length = 0
  const distances = points.map(([x, z], i) => {
    if (i) length += Math.hypot(x - points[i - 1][0], z - points[i - 1][1])
    return length
  })
  function at(distance: number): Point {
    const i = distances.findIndex(d => d >= distance)
    if (i < 0) return points[points.length - 1]
    if (!i) return points[0]
    const [x, z] = points[i - 1], [u, v] = points[i]
    const f = (distance - distances[i - 1]) / (distances[i] - distances[i - 1])
    return [mix(x, u, f), mix(z, v, f)]
  }
  return { points, distances, length, at }
}

export const track = route(worlds[0].track)
export const channel = worlds[0].channel
export const buildings: Building[] = []
const existing = new Map<string, Building>()

export const layers = worlds.map((world, era) => {
  const previous = worlds[era - 1]
  const additions: Building[] = []
  for (const footprint of world.buildings) {
    const id = footprint[0]
    const prior = existing.get(id)
    if (prior && prior.until === era) {
      prior.until++
      continue
    }
    const b = building(footprint, era)
    existing.set(id, b)
    additions.push(b)
    buildings.push(b)
  }
  additions.sort((a, b) => a.order - b.order)
  additions.forEach((b, i) => {
    b.rank = .975 * i / Math.max(1, additions.length - 1) + .025 * b.random
  })
  additions.sort((a, b) => a.rank - b.rank)
  const roads = world.roads.map(({ id, points, width }) => ({
    ...route(points), width: Math.max(4, Math.min(8, width * .78)),
    delay: previous?.roads.some(r => r.id === id) ? -1 : .14 * seed(...points[0]),
  }))
  const trees = world.trees.map(([species, x, z, height]) => ({
    x, z, height, cypress: species === 'cypress',
    delay: previous?.trees.some(([, u, v]) => x === u && z === v) ? -1 : .21 + seed(x, z) * .39,
  }))
  return { additions, roads, trees, gardens: world.gardens }
})

buildings.sort((a, b) => a.z + a.x * .11 - (b.z + b.x * .11))
