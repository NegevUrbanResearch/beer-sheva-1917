import { z } from 'zod'
import * as T from 'three'
import { atlasSchema } from './atlas.ts'
import { model, scenerySchema } from './scenery.ts'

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
  inferredFacade: z.enum(['round', 'lintel', 'plain']).optional(),
}).and(z.discriminatedUnion('inferredForm', [
  z.object({
    inferredForm: z.literal('courtyard'),
    court: z.object({
      gate: positive,
      front: positive,
      canopy: z.object({ width: positive, depth: positive, v: z.number() }).optional(),
      parts: z.array(z.object({
        kind: z.enum(['wing', 'rear', 'wall', 'shop', 'boundary', 'post']),
        u: z.number(), v: z.number(), width: positive, depth: positive,
      })),
    }),
  }),
  z.object({ inferredForm: z.literal('shopfront'), arched: z.boolean() }),
  z.object({ inferredForm: z.enum(['tiled', 'twoStorey', 'institution']).optional() }),
]))
const eraId = z.string().regex(/^[a-z0-9-]+$/)
const timeline = z.array(z.object({
  id: eraId, label: z.string().min(1), available: z.boolean().optional(),
})).min(1)

const camera = z.object({
  id: z.string(), era: eraId, public: z.literal(true),
  title: z.string(), image: z.string(), credit: z.string(), date: z.string(),
  note: z.string(), source: z.string(), width: positive, height: positive, caption: z.number().nonnegative(),
  position: z.tuple([z.number(), z.number(), z.number()]),
  yaw: z.number(), pitch: z.number(), roll: z.number(), fov: positive,
  hideActivity: z.boolean().optional(), stageTrain: z.boolean().optional(),
})

const schema = z.object({
  era: eraId,
  cameras: z.array(camera),
  config: z.object({
    scenery: scenerySchema,
    atlas: atlasSchema,
    ground: z.object({ town: z.tuple([z.number(), z.number(), positive]), civicPaths: z.boolean() }),
    models: z.object({ annex: model, gardener: model.optional(), fountain: model.optional(), cloth: model.optional(), carriage: model, person: model, donkey: model }),
    tegart: z.object({ at: point, bearing: z.number(), width: positive, depth: positive }).optional(),
    silent: z.boolean().optional(),
    gardenBirds: z.object({ garden: z.string(), height: positive, near: positive, far: positive }).optional(),
    marketVoices: z.array(z.object({ at: point, height: positive, near: positive, far: positive })).optional(),
    railway: z.object({ station: z.string(), lifted: z.boolean().optional(), photo: z.object({ along: positive, bed: z.number() }) }),
    train: z.object({ bridge: z.string() }).optional(),
  }),
  extent: positive,
  sun: z.tuple([z.number(), positive, z.number()]),
  axis: z.array(z.number()).min(2),
  buildings: z.array(building),
  inferredTrees: z.array(z.tuple([z.enum(['palm', 'cypress', 'tamarisk']), z.number(), z.number(), positive])),
  roads: z.array(z.object({ id: z.string(), width: positive, paved: positive.optional(), points: line })),
  tracks: z.object({ main: line, platform: line, turn: line, loop: line, goods: line, east: line }),
  wells: z.array(point),
  cultivation: z.array(line),
  channels: z.array(z.array(z.tuple([z.number(), z.number(), positive]))),
  gardens: z.array(z.object({ id: z.string(), kind: z.enum(['garden', 'orchard']), points: line })),
  crossings: z.array(
    z.object({ id: z.string(), at: point, length: positive, offset: positive, spans: positive.int() }),
  ),
})

export type World = z.infer<typeof schema>
export type Building = z.infer<typeof building>
export type Point = z.infer<typeof point>
export type Height = (x: number, z: number) => number
export type View = z.infer<typeof camera>

async function asset(path: string) {
  const response = await fetch(path)
  if (!response.ok) throw Error(`${path} returned ${response.status}`)
  return response
}

export async function eras() {
  return timeline.parse(await (await asset('./eras/index.json')).json())
}

T.Cache.enabled = true
const binary = new T.FileLoader<ArrayBuffer>().setResponseType('arraybuffer')
const images = new T.ImageLoader()
const snapshots = new Map<string, Promise<World>>()

function eraRoot(era: string) {
  return './eras/' + eraId.parse(era) + '/'
}

export function snapshot(era: string): Promise<World> {
  const path = eraRoot(era) + 'world.json'
  const cached = snapshots.get(path)
  if (cached) return cached
  const pending = asset(path).then(async response => {
    const world = schema.parse(await response.json())
    if (world.era !== era || world.cameras.some(view => view.era !== era)) throw Error('Era mismatch')
    return world
  })
  snapshots.set(path, pending)
  pending.catch(() => snapshots.delete(path))
  return pending
}

function payload(era: string) {
  const root = eraRoot(era)
  return Promise.all([
    snapshot(era),
    binary.loadAsync(root + 'ground.bin'),
    images.loadAsync(root + 'surface.png'),
    images.loadAsync(root + 'landforms.png'),
  ])
}

export function preload(eras: string[]) {
  async function warm(era: string) {
    const { config: { models, scenery } } = await snapshot(era)
    const paths = [...Object.values(models), scenery.lorry?.model, scenery.saloon?.model, scenery.square?.sheepModel]
    await Promise.all([payload(era), ...paths.map(path => path && binary.loadAsync('./' + path))])
  }
  const start = () => Promise.allSettled(eras.map(warm))
  if (window.requestIdleCallback) window.requestIdleCallback(start, { timeout: 2000 })
  else setTimeout(start, 0)
}

export async function load(era: string) {
  const [cachedWorld, grid, surfaceImage, landformsImage] = await payload(era)
  const world = { ...cachedWorld }
  const heights = new Int16Array(grid)
  const surface = new T.Texture(surfaceImage)
  const landforms = new T.Texture(landformsImage)
  surface.needsUpdate = landforms.needsUpdate = true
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
