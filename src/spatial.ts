export function streetDistance(points: number[][], x: number, z: number) {
  let nearest = Infinity
  for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1]
    const dx = points[i][0] - a, dz = points[i][1] - b
    const length2 = dx * dx + dz * dz
    const t = length2 ? Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / length2)) : 0
    nearest = Math.min(nearest, Math.hypot(x - a - t * dx, z - b - t * dz))
  }
  return nearest
}
