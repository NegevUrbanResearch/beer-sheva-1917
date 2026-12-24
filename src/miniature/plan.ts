import { tegartPlan } from '../tegartPlan.ts'
import type { World } from '../world'

type Block = [u: number, v: number, width: number, depth: number, wall?: boolean, height?: number]
type Site = [id: string, kind: string, x: number, z: number, width: number, depth: number,
  bearing: number, parts: Block[] | null, form: string]

export function miniaturePlan(world: World) {
  const buildings = world.buildings.map<Site>(b => {
    const parts = b.inferredForm === 'courtyard'
      ? b.court.parts.map<Block>(p => [p.u, p.v, p.width, p.depth, p.kind === 'wall'])
      : null
    return [b.id, b.kind, ...b.at, b.width, b.depth, b.bearing, parts, b.inferredForm ?? '']
  })
  const fort = world.config.tegart
  if (fort) {
    const { blocks, towers } = tegartPlan(fort)
    const parts = blocks.map<Block>(block => [...block])
    for (const [u, v, size] of towers) parts.push([u, v, size, size, false, 16])
    buildings.push(['late-fort', 'fort', ...fort.at, fort.width, fort.depth, fort.bearing, parts, ''])
  }
  return {
    buildings,
    roads: world.roads.map(({ id, points, width }) => ({ id, points, width })),
    gardens: world.gardens.map(garden => garden.points),
    trees: world.inferredTrees,
    track: world.era === '1917' ? world.tracks.main : [],
    channel: world.era === '1917' ? world.channels[0] : [],
  }
}
