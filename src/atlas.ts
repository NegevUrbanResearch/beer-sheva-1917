import { z } from 'zod'

const n = z.number()
const positive = n.positive()
const point = z.tuple([n, n])
const place = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string(),
  description: z.string(),
  at: point,
  target: point,
  tilt: n,
  altitude: positive.optional(),
  train: z.enum(['station', 'bridge']).optional(),
  pin: z.object({ name: z.string(), at: point, dx: n, dy: n }).optional(),
})
const buildingLabel = z.object({
  name: z.string(),
  radius: positive.optional(),
  priorityRadius: positive.optional(),
})
const fence = z.object({
  kind: z.enum(['gate', 'cut', 'field']),
  bays: positive.int(),
  from: point,
  to: point,
  inset: n.nonnegative(),
})

export const atlasSchema = z.object({
  places: z.array(place).min(1),
  labels: z.object({
    town: z.string(),
    district: z.string(),
    districtCenter: point,
    districtRadius: positive,
    region: z.string(),
    garden: z.string(),
    orchard: z.string(),
    wells: z.string(),
    crossings: z.string(),
    market: z.string(),
    verge: n.nonnegative(),
    buildings: z.record(z.string(), buildingLabel),
    landmarks: z.record(z.string(), z.object({ name: z.string(), reach: positive })),
  }),
  garden: z.object({
    corners: z.array(point).min(3),
    gates: z.array(point),
    basinRadius: positive,
    pathRadius: positive,
    railHeight: positive.optional(),
    innerEdging: positive.optional(),
    innerShrubScale: positive.optional(),
    approaches: z.array(z.tuple([n, n, n, n])),
    fences: z.array(fence),
  }),
})
