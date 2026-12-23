import type { Point, World } from './world'

function stoneEnclosure(corners: Point[], gates: Point[]) {
  const runs: World['config']['atlas']['garden']['fences'] = []
  for (const [i, start] of corners.entries()) {
    const end = corners[(i + 1) % corners.length]
    const [u, v] = start
    const du = end[0] - u, dv = end[1] - v
    const length = Math.hypot(du, dv)
    const gate = gates.find(([x, z]) =>
      Math.hypot(x - u, z - v) + Math.hypot(x - end[0], z - end[1]) < length + 0.001)
    const wall = (from: Point, to: Point) =>
      runs.push({ from, to, inset: 0, bays: 1, kind: 'cut' })
    if (gate) {
      const edge = (s: number): Point => [gate[0] + s * du / length, gate[1] + s * dv / length]
      wall(start, edge(-2))
      wall(edge(2), end)
    } else wall(start, end)
  }
  return runs
}

export function civicGarden(world: World) {
  const { corners, gates, basinRadius, pathRadius, fences: rails, railHeight } = world.config.atlas.garden
  const runs = world.config.models.fountain ? rails : stoneEnclosure(corners, gates)
  const plot = world.gardens.find(g => g.kind === 'garden')
  if (!plot || plot.points.length < 4) throw Error('Garden plot needs four corners')
  const [a, b, , d] = plot.points
  const x = (b[0] + d[0]) / 2
  const z = (b[1] + d[1]) / 2
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  const cos = Math.cos(angle), sin = Math.sin(angle)

  function point(u: number, v: number): Point {
    return [x + u * cos - v * sin, z + u * sin + v * cos]
  }

  function local(a: number, b: number): Point {
    return [(a - x) * cos + (b - z) * sin, (b - z) * cos - (a - x) * sin]
  }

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

  const fences = runs.map(({ from, to, bays, kind, inset }) => {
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
    const rails = kind === 'field' ? undefined : railHeight
    return { kind, bays, from, to, at, blocks, nearest, length, ux, uz, rails }
  })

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

  return { x, z, angle, corners, gates, planes, outside, fences, basinRadius, pathRadius, point, local, slide }
}
