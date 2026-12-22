import type { Point, World } from './world'

export function civicGarden(world: World) {
  const [a, b, , d] = world.gardens.find(g => g.kind === 'garden')!.points
  const x = (b[0] + d[0]) / 2
  const z = (b[1] + d[1]) / 2
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  const cos = Math.cos(angle), sin = Math.sin(angle)
  const halfWidth = 25.4, halfDepth = 24.4, basinRadius = 2.6
  const cut = 15, diagonal = halfWidth + halfDepth - cut
  const post = 1.7, clearance = 0.43

  function point(u: number, v: number): Point {
    return [x + u * cos - v * sin, z + u * sin + v * cos]
  }

  function local(a: number, b: number): Point {
    return [(a - x) * cos + (b - z) * sin, (b - z) * cos - (a - x) * sin]
  }

  function slide(a: number, b: number, dx: number, dz: number): Point | undefined {
    const [u, v] = local(a, b)
    const radius = Math.hypot(u, v)
    if (radius < basinRadius + 1) {
      const tangent = ((a - x) * dz - (b - z) * dx) / (radius * radius)
      return [a - (b - z) * tangent, b + (a - x) * tangent]
    }
    if (u < cut - halfWidth && v > halfDepth - cut && Math.abs(v - u - diagonal) < 1.5) {
      const step = (dx * (cos - sin) + dz * (sin + cos)) / 2
      return point(u + step, v + step)
    }
    const du = Math.abs(u) - halfWidth, dv = Math.abs(v) - halfDepth
    if (Math.abs(Math.max(du, dv)) > 1) return
    const throughGate = Math.min(Math.abs(u), Math.abs(v)) < post - clearance
    return (du > dv) !== throughGate
      ? point(u, v + dz * cos - dx * sin)
      : point(u + dx * cos + dz * sin, v)
  }

  return { x, z, angle, cut, diagonal, halfWidth, halfDepth, basinRadius, post, clearance, point, local, slide }
}
