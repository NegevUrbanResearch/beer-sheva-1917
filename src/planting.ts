import * as T from 'three'
import { Batch } from './structures'
import { random, type Point, type Terrain } from './world'

function leaves() {
  const rng = random(132)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')!
  for (let i = 0; i < 71; i++) {
    const a = rng() * Math.PI * 2,
      r = Math.sqrt(rng()) * 98
    const x = 128 + r * Math.cos(a),
      y = 128 + r * Math.sin(a)
    for (let j = 0; j < 31; j++) {
      const light = 48 + rng() * 39 + (128 - y) * 0.1
      ctx.fillStyle = 'hsl(74 21% ' + light + '%)'
      ctx.beginPath()
      ctx.ellipse(
        x + rng() * 37 - 18,
        y + rng() * 37 - 18,
        1 + rng() * 2,
        3 + rng() * 4,
        rng() * Math.PI,
        0,
        7,
      )
      ctx.fill()
    }
  }
  const map = new T.CanvasTexture(canvas)
  return new T.MeshLambertMaterial({ map, side: T.DoubleSide, alphaTest: 0.39 })
}

function inside(x: number, z: number, points: Point[]) {
  let inPlot = false
  for (const [i, [a, b]] of points.entries()) {
    const [c, d] = points[(i + 1) % points.length]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) inPlot = !inPlot
  }
  return inPlot
}

export function planting(scene: T.Scene, { world, height }: Terrain) {
  const rng = random(604)
  const wood = new Batch(),
    foliage = new Batch(new T.PlaneGeometry(), leaves())
  const stones = new Batch(new T.DodecahedronGeometry(0.5))
  const trunks: Point[] = []
  function tree(x: number, z: number, h: number, guard = false) {
    const y = height(x, z)
    trunks.push([x, z])
    wood.add(0x64432c, x, y + h * 0.25, z, 0.19, h * 0.63, 0.19)
    const color = [0x9eaa63, 0x708044, 0x808046, 0xa1af63][Math.floor(rng() * 4)]
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4
      const dx = Math.cos(a) * h * 0.14,
        dz = Math.sin(a) * h * 0.14
      wood.add(0x705032, x + dx * 0.5, y + h * 0.49, z + dz * 0.5, 0.075, h * 0.34, 0.075, a, -0.48)
      for (let k = 0; k < 4; k++) {
        foliage.add(
          color,
          x + dx,
          y + (0.64 + rng() * 0.17) * h,
          z + dz,
          h * 0.7,
          h * 0.69,
          1,
          a + k * 0.8,
          rng() * 0.6,
          rng() * 2 - 1,
        )
      }
    }
    if (guard) {
      for (const sign of [-1, 1]) {
        for (const s of [-1, 1])
          wood.add(0x735437, x + sign * 0.36, y + 0.73, z + s * 0.36, 0.057, 1.55, 0.057)
        for (const level of [0.35, 0.92, 1.42]) {
          wood.add(0x967557, x + sign * 0.36, y + level, z, 0.048, 0.075, 0.8)
          wood.add(0x967557, x, y + level, z + sign * 0.36, 0.8, 0.075, 0.048)
        }
      }
    }
  }
  for (const { kind, points } of world.gardens) {
    if (kind === 'orchard') {
      const xs = points.map((p) => p[0]),
        zs = points.map((p) => p[1])
      for (let x = Math.min(...xs); x < Math.max(...xs); x += 9)
        for (let z = Math.min(...zs); z < Math.max(...zs); z += 8)
          if (inside(x, z, points)) tree(x + rng(), z + rng(), 3 + rng() * 1.6)
      continue
    }
    const [u, v] = points[0],
      [a, b] = points[1],
      [c, d] = points[3]
    for (let i = 1; i <= 9; i++)
      for (let j = 1; j <= 9; j++) {
        const r = Math.hypot(i - 5, j - 5)
        if (i === 5 || j === 5 || Math.abs(r - 3) < 0.55) continue
        tree(
          u + ((a - u) * i + (c - u) * j) * 0.1,
          v + ((b - v) * i + (d - v) * j) * 0.1,
          2.2 + rng() * 2.8,
        )
      }
    const x = (a + c) / 2,
      z = (b + d) / 2
    for (let i = 0; i < 30; i++) {
      const t = (i * Math.PI) / 15
      wood.add(
        0xc7ad85,
        x + 2.66 * Math.sin(t),
        height(x, z) + 0.17,
        z - 2.66 * Math.cos(t),
        0.57,
        0.64,
        0.33,
        t,
      )
    }
  }
  const street = world.roads.find((r) => r.id === 'civic-street')!
  const [x0, z0] = street.points[0],
    [x1, z1] = street.points[1]
  const angle = Math.atan2(z1 - z0, x1 - x0)
  for (let s = 142; s < 318; s += 9) {
    for (const edge of [-1, 1]) {
      if (Math.abs(s - 174) < 6 || Math.abs(s - 244) < 8 || Math.abs(s - 312) < 10) continue
      tree(
        x0 + s * Math.cos(angle) - edge * 7.8 * Math.sin(angle),
        z0 + s * Math.sin(angle) + edge * 7.8 * Math.cos(angle),
        3.52 + rng() * 2.12,
        true,
      )
    }
  }
  for (const [a, b, c, d] of world.cultivation) {
    for (let i = 0; i < 24; i++)
      for (let j = 0; j < 108; j++) {
        const r = (i + 0.5) / 24,
          t = (j + 0.5) / 108
        if (
          Math.abs(r - 0.5) < 0.032 ||
          Math.abs(t - 1 / 3) < 0.022 ||
          Math.abs(t - 2 / 3) < 0.022 ||
          rng() < 0.13
        )
          continue
        const u = (1 - r) * (1 - t),
          v = r * (1 - t)
        const x = u * a[0] + v * b[0] + r * t * c[0] + (1 - r) * t * d[0]
        const z = u * a[1] + v * b[1] + r * t * c[1] + (1 - r) * t * d[1]
        const y = height(x, z)
        const color = rng() < 0.5 ? 0x9d9d52 : 0x74823c
        for (let k = 0; k < 3; k++) foliage.add(color, x, y + 0.16, z, 1.33, 0.53 + rng() * 0.22, 1, k)
      }
  }
  for (const line of world.channels) {
    for (let i = 1; i < line.length; i++) {
      const [a, b, w] = line[i - 1],
        [c, d] = line[i]
      for (let j = 0; j < 90; j++) {
        const t = rng(),
          x = a + t * (c - a) + (rng() - 0.5) * w,
          z = b + t * (d - b) + (rng() - 0.5) * w
        const h = 0.04 + rng() ** 3 * 0.41
        stones.add(0x998566, x, height(x, z), z, h * 2.1, h, h * 1.3, rng() * 6)
        if (rng() < 0.12)
          for (let k = 0; k < 3; k++) foliage.add(0x9b914a, x, height(x, z) + 0.13, z, 1.2, 0.78, 1, k)
      }
    }
  }
  for (const { points, width } of world.roads) {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        [c, d] = points[i],
        length = Math.hypot(c - a, d - b)
      for (let j = 0; j < length * 0.85; j++) {
        const t = rng(),
          s = ((rng() - 0.5) * width) / length,
          x = a + t * (c - a) - s * (d - b),
          z = b + t * (d - b) + s * (c - a)
        const h = 0.018 + rng() ** 3 * 0.08
        stones.add(j % 2 ? 0xb39871 : 0x988168, x, height(x, z), z, h * 1.8, h * 0.61, h, rng() * 6)
      }
    }
  }
  foliage.draw(scene)
  wood.draw(scene)
  stones.draw(scene, false)
  return (x: number, z: number) => trunks.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < 0.29)
}
