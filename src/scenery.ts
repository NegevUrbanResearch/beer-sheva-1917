import { z } from 'zod'

const point = z.tuple([z.number(), z.number()])
const segment = z.tuple([point, point])
const color = z.string().regex(/^#[a-f0-9]{6}$/i)
const activity = z.object({
  kind: z.enum(['walk', 'talk']),
  from: point,
  to: point,
}).refine(({ from, to }) => from[0] !== to[0] || from[1] !== to[1], 'Coincident pedestrian positions')

export const scenerySchema = z.object({
  seed: z.int(),
  goodsShed: z.string(),
  trestle: z.string(),
  clothShop: z.string(),
  counterOffset: z.number(),
  gardenHouse: z.string().optional(),
  railwayHouse: z.string().optional(),
  mosque: z.string(),
  annex: z.object({
    x: z.number(), z: z.number(), width: z.number().positive(), depth: z.number().positive(),
    roomWidth: z.number().positive(), wallDepth: z.number().positive(),
  }),
  enclosure: z.object({
    building: z.string(),
    gate: point,
    front: z.number(),
    walls: z.array(z.tuple([z.number(), z.number(), z.number(), z.number(), z.boolean()])),
  }).optional(),
  garden: z.object({
    gardener: point,
    curbs: z.array(segment),
    nursery: point,
    treeRow: z.array(z.number()),
    border: z.array(z.discriminatedUnion('kind', [
      z.object({ kind: z.literal('tree'), at: point, height: z.number().positive() }),
      z.object({ kind: z.literal('hedge'), x: z.number(), from: z.number(), to: z.number() }),
    ])),
    curb: z.object({ x: z.number(), from: z.number(), to: z.number(), trees: z.array(z.number()) }),
  }),
  treeRows: z.array(z.object({
    road: z.string(), segment: z.int().nonnegative(), along: z.array(z.number()), across: z.array(z.number()),
    height: z.number().positive(), variation: z.number().nonnegative(),
  })),
  marketRoad: z.string(),
  wiredSegments: z.int().nonnegative(),
  verges: z.array(z.string()),
  courtBeds: z.array(point),
  courtShrubs: z.array(z.number()),
  carriage: z.object({ at: point, angle: z.number() }).optional(),
  stalls: z.array(z.object({
    kind: z.enum(['grain', 'cafe', 'fruit']), building: z.string(), offset: z.number(),
  })),
  outfits: z.array(z.tuple([color, color, color])).min(1),
  groups: z.array(z.array(activity).min(1)),
})

export type Scenery = z.infer<typeof scenerySchema>

export function byId<T extends { id: string }>(items: T[], id: string): T {
  const match = items.find(item => item.id === id)
  if (!match) throw Error(`Missing era feature: ${id}`)
  return match
}
