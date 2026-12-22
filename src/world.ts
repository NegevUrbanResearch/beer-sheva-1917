import { z } from 'zod'
import * as T from 'three'

const point = z.tuple([z.number(), z.number()])
const line = z.array(point).min(2)
const positive = z.number().positive()
const building = z.object({
  id: z.string(),
  kind: z.enum([
    'mosque',
    'residence',
    'gabled',
    'palace',
    'station',
    'waterTower',
    'block',
    'shop',
    'house',
    'hospital',
    'ruin',
    'shed',
    'hangar',
  ]),
  at: point,
  width: positive,
  depth: positive,
  bearing: z.number(),
}).and(z.discriminatedUnion('inferredForm', [
  z.object({
    inferredForm: z.literal('courtyard'),
    court: z.object({
      gate: positive,
      front: positive,
      parts: z.array(z.object({
        kind: z.enum(['wing', 'rear', 'wall']),
        u: z.number(), v: z.number(), width: positive, depth: positive,
      })),
    }),
  }),
  z.object({ inferredForm: z.literal('shopfront'), arched: z.boolean() }),
  z.object({ inferredForm: z.enum(['tiled', 'twoStorey', 'institution']).optional() }),
]))
const schema = z.object({
  extent: positive,
  sun: z.tuple([z.number(), positive, z.number()]),
  axis: z.array(z.number()).min(2),
  buildings: z.array(building),
  inferredTrees: z.array(z.tuple([z.enum(['palm', 'cypress', 'tamarisk']), z.number(), z.number(), positive])),
  roads: z.array(z.object({ id: z.string(), width: positive, points: line })),
  tracks: z.object({ main: line, platform: line, turn: line, loop: line, goods: line, east: line }),
  wells: z.array(point),
  cultivation: z.array(line),
  channels: z.array(z.array(z.tuple([z.number(), z.number(), positive]))),
  gardens: z.array(z.object({ kind: z.enum(['garden', 'orchard']), points: line })),
  crossings: z.array(
    z.object({ id: z.string(), at: point, length: positive, offset: positive, spans: positive.int() }),
  ),
})

export type World = z.infer<typeof schema>
export type Building = z.infer<typeof building>
export type Point = z.infer<typeof point>
export type Height = (x: number, z: number) => number
export const goodsShed = 'shed-17'

export async function load() {
  const [json, binary, surface, landforms] = await Promise.all([
    fetch('./world.json').then((r) => r.json()),
    fetch('./ground.bin').then((r) => r.arrayBuffer()),
    new T.TextureLoader().loadAsync('./surface.png'),
    new T.TextureLoader().loadAsync('./landforms.png'),
  ])
  const world = schema.parse(json)
  const heights = new Int16Array(binary)
  return { world, height: terrainHeight(world.axis, heights), surface, landforms, heights }
}

export function terrainHeight(axis: number[], heights: Int16Array): Height {
  const n = axis.length
  if (heights.length !== n * n) throw Error('Elevation grid size mismatch')
  function cell(p: number) {
    let lo = 0,
      hi = n - 1
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1
      if (axis[m] > p) hi = m
      else lo = m
    }
    return lo
  }
  function height(x: number, z: number) {
    const i = cell(x),
      j = cell(z)
    const u = (x - axis[i]) / (axis[i + 1] - axis[i]),
      v = (z - axis[j]) / (axis[j + 1] - axis[j])
    const k = j * n + i
    return (
      (u + v <= 1
        ? heights[k] * (1 - u - v) + heights[k + 1] * u + heights[k + n] * v
        : heights[k + n + 1] * (u + v - 1) + heights[k + 1] * (1 - v) + heights[k + n] * (1 - u)) / 100
    )
  }
  return height
}

export type Terrain = Awaited<ReturnType<typeof load>>

export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
