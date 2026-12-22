import type { Point, World } from './world'

export function civicGarden(world: World) {
  const [a, b, , d] = world.gardens.find(g => g.kind === 'garden')!.points
  const x = (b[0] + d[0]) / 2
  const z = (b[1] + d[1]) / 2
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  const cos = Math.cos(angle), sin = Math.sin(angle)
  const basinRadius = 2.6

  function point(u: number, v: number): Point {
    return [x + u * cos - v * sin, z + u * sin + v * cos]
  }

  function local(a: number, b: number): Point {
    return [(a - x) * cos + (b - z) * sin, (b - z) * cos - (a - x) * sin]
  }

  const corners: Point[] = [
    [-22.4, -22.7], [25.4, -22.7], [27.5, 0], [25.4, 23.8],
    [-10.4, 23.8], [-25.4, 8.8], [-25.4, 0],
  ]
  const [near, east, fountain, far, cutStart, cutEnd, palace] = corners
  const gates: Point[] = [[0, near[1]], fountain, [0, far[1]], palace]
  const planes = corners.map(([u, v], i) => {
    const [r, t] = corners[(i + 1) % corners.length]
    const length = Math.hypot(r - u, t - v)
    const nx = (t - v) / length, nz = (u - r) / length
    return [nx, nz, -nx * u - nz * v]
  })
  function outside(u: number, v: number) {
    let distance = -Infinity
    for (const [nx, nz, offset] of planes) distance = Math.max(distance, nx * u + nz * v + offset)
    return distance
  }

  function run(from: Point, to: Point, bays: number, kind: 'gate' | 'cut' | 'field' = 'gate', inset = 0) {
    const [a, b] = point(...from)
    const [r, t] = point(...to)
    const length = Math.hypot(r - a, t - b)
    const ux = (r - a) / length, uz = (t - b) / length
    const at = (s: number): Point => [a + ux * s, b + uz * s]
    function nearest(px: number, pz: number) {
      return Math.max(inset, Math.min(length, (px - a) * ux + (pz - b) * uz))
    }
    function blocks(px: number, pz: number) {
      const along = nearest(px, pz)
      return Math.hypot(px - a - along * ux, pz - b - along * uz) < 0.43
    }
    return { kind, bays, from, to, at, blocks, nearest, length, ux, uz }
  }
  const fieldCorner: Point = [-47.2, -26.6]
  const fences = [
    run([-1.7, near[1]], near, 7), run([1.7, near[1]], east, 8),
    run([27.25, -2.7], east, 4), run([27.34, 1.8], far, 5),
    run([1.7, far[1]], far, 7), run([-1.7, far[1]], cutStart, 3),
    run([palace[0], 1.7], cutEnd, 2, 'gate', 0.2), run([-25.18, -1.7], near, 7, 'gate', 0.2),
    run(cutStart, cutEnd, 6, 'cut'),
    run(fieldCorner, [-47.2, -1.4], 7, 'field'),
    run([-47.2, 2.2], [-47.2, 15.8], 4, 'field'),
    run(fieldCorner, [-65.2, -26.6], 5, 'field'),
  ]

  function slide(a: number, b: number, dx: number, dz: number): Point | undefined {
    const radius = Math.hypot(a - x, b - z)
    if (radius < basinRadius + 1) {
      const tangent = ((a - x) * dz - (b - z) * dx) / (radius * radius)
      return [a - (b - z) * tangent, b + (a - x) * tangent]
    }
    for (const { blocks, at, nearest } of fences) {
      if (!blocks(a + dx, b + dz)) continue
      const [x, z] = at(nearest(a, b))
      const nx = a - x, nz = b - z
      const inward = (nx * dx + nz * dz) / (nx * nx + nz * nz)
      return [a + dx - nx * inward, b + dz - nz * inward]
    }
  }

  return { x, z, angle, corners, gates, planes, outside, fences, basinRadius, point, local, slide }
}
