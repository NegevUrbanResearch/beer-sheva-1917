import { z } from 'zod'

const point = z.tuple([z.number(), z.number()])
const segment = z.tuple([point, point])
const placement = z.object({ at: point, angle: z.number() })
const goods = z.enum(['grain', 'cafe', 'fruit', 'rugs', 'crates', 'potter', 'bundles', 'rolls', 'produce', 'scales'])
const color = z.string().regex(/^#[a-f0-9]{6}$/i)
export const model = z.string().regex(/^[a-zA-Z0-9_/-]+\.glb$/)
const outfit = z.object({
  coat: z.enum(['robe', 'cloak', 'vest', 'shirt', 'uniform-shorts', 'uniform-trousers', 'suit', 'dress', 'patterned-dress']),
  hat: z.enum(['fez', 'turban', 'keffiyeh', 'pith', 'felt', 'headscarf', 'service-cap']),
  hair: z.enum(['beard', 'mustache', 'shaven']),
  hairColor: color, cloth: color, trousers: color, sash: color, skin: color, linen: color,
  carry: z.enum(['parcel', 'jug']).optional(),
})
const actor = z.object({ outfit: z.string(), at: point }).and(z.discriminatedUnion('clip', [
  z.object({ clip: z.literal('walk'), to: point }),
  z.object({ clip: z.literal('talk'), facing: point }),
  z.object({ clip: z.enum(['sit', 'idle', 'work']), yaw: z.number() }),
]))

export const scenerySchema = z.object({
  seed: z.int(),
  goodsShed: z.string(),
  trestle: z.string(),
  clothShop: z.string().optional(),
  ottomanFlag: z.boolean().optional(),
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
    gardener: point.optional(),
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
  carriage: placement.optional(),
  lorry: placement.extend({ model }).optional(),
  saloon: placement.extend({ model }).optional(),
  donkey: placement.optional(),
  square: z.object({
    walls: z.array(segment),
    stalls: z.array(placement.extend({ kind: goods, shade: color.optional() })),
    donkeys: z.array(placement),
    sheep: z.array(placement),
    sheepModel: model,
  }).optional(),
  stalls: z.array(z.object({
    kind: goods,
    building: z.string(), offset: z.number(),
    yard: z.object({ depth: z.number(), turn: z.int().min(0).max(3) }).optional(),
  })),
  outfits: z.record(z.string(), outfit),
  groups: z.array(z.object({ district: z.string(), people: z.array(actor).min(1) })),
}).refine(({ outfits, groups }) => groups.every(group => group.people.every(person => {
  const target = person.clip === 'walk' ? person.to : person.clip === 'talk' ? person.facing : undefined
  return Object.hasOwn(outfits, person.outfit) &&
    (!target || target[0] !== person.at[0] || target[1] !== person.at[1])
})), 'Unknown wardrobe or zero-length direction')

export type Scenery = z.infer<typeof scenerySchema>

export function byId<T extends { id: string }>(items: T[], id: string): T {
  const match = items.find(item => item.id === id)
  if (!match) throw Error(`Missing era feature: ${id}`)
  return match
}
