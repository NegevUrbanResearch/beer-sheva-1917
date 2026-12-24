import type { World } from './world'

type Plan = NonNullable<World['config']['tegart']>

export function tegartPlan({ width, depth }: Plan) {
  const w = width / 2, d = depth / 2
  const towers = [
    [3 - w, d - 3, 8.3],
    [w - 4, 4 - d, 9.6],
  ] as const
  const rear = [
    [w + 10, d - 8, 20, 7],
    [w + 24.5, d + 3, 9, 29],
    [14.5, d + 17.5, width + 29, 9],
    [4 - w, d + 6.5, 8, 13],
  ] as const
  const passage = 2.15, wing = 9
  const blocks = [
    [-(w + passage) / 2, -d + wing / 2, w - passage, wing],
    [(w + passage) / 2, -d + wing / 2, w - passage, wing],
    [-w + wing / 2, 0, wing, depth - 2 * wing],
    [w - wing / 2, 0, wing, depth - 2 * wing],
    [0, d - wing / 2, width, wing],
    ...rear,
  ] as const
  return { passage, wing, towers, rear, blocks }
}
