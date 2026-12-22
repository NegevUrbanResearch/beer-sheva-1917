import * as T from 'three'
import { Batch } from './structures'
import { trees } from './trees'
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
  const { tree, shrub, draw } = trees(height)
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
    const x = (a + c) / 2,
      z = (b + d) / 2
    const angle = Math.atan2(b - v, a - u)
    const cos = Math.cos(angle),
      sin = Math.sin(angle)
    // Narrow stone boundaries leave gaps on the cross paths and at the corners.
    for (const sign of [-1, 1]) {
      for (let i = -24; i <= 24; i++) {
        if (Math.abs(i) < 2) continue
        for (const [dx, dz, angleOffset] of [
          [i, sign * 24.4, 0],
          [sign * 25.4, i, Math.PI / 2],
        ]) {
          const a = x + dx * cos - dz * sin,
            b = z + dx * sin + dz * cos
          wood.add(0xbdab8b, a, height(a, b) - 0.06, b, 0.995, 0.36, 0.22, angle + angleOffset)
          if (i % 4 === 0) wood.add(0x775438, a, height(a, b) + 0.47, b, 0.095, 0.79, 0.095, angle)
        }
      }
    }
    // Leave the axial paths and the circular walk on the March aerial open.
    for (let i = -4; i <= 4; i++)
      for (let j = -4; j <= 4; j++) {
        if (i === 0 || j === 0 || Math.abs(Math.hypot(i, j) - 3) < 0.55) continue
        const dx = i * 5.1 + rng() - 0.5,
          dz = j * 4.9 + rng() - 0.5
        tree(
          x + dx * cos - dz * sin,
          z + dx * sin + dz * cos,
          1.28 + rng() * 1.96 + (j < -1 && i > 1 ? 1.25 : 0),
        )
      }
    for (let i = -9; i <= 9; i++)
      for (let j = -9; j <= 9; j++) {
        if (i === 0 || j === 0 || rng() < 0.2) continue
        const dx = i * 2.51 + rng() * 0.7 - 0.35,
          dz = j * 2.47 + rng() * 0.7 - 0.35
        const radius = Math.hypot(dx, dz)
        if (radius < 4.4 || Math.abs(radius - 14.5) < 2.1) continue
        shrub(x + dx * cos - dz * sin, z + dx * sin + dz * cos, 0.52 + rng() ** 1.7 * 0.98)
      }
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
        2.71 + rng() * 1.22,
        angle,
      )
    }
  }
  // The young trees in J02503 stand just off the carriageway on the garden side.
  const gardenStreet = world.roads.find((r) => r.id === 'garden-street')!
  const [gx, gz] = gardenStreet.points[2],
    [px, pz] = gardenStreet.points[3]
  const bearing = Math.atan2(pz - gz, px - gx)
  const edge = gardenStreet.width / 2 + 0.5
  for (const distance of [-22, -16, -10, 10, 15, 20, 25, 30, 32.5, 39, 44, 49, 54, 59]) {
    tree(
      gx + Math.cos(bearing) * distance - Math.sin(bearing) * edge,
      gz + Math.sin(bearing) * distance + Math.cos(bearing) * edge,
      2.61 + rng() * 1.04,
      bearing,
    )
  }

  const mosque = world.buildings.find((b) => b.kind === 'mosque')!
  const cos = Math.cos(mosque.bearing),
    sin = Math.sin(mosque.bearing)
  function court(u: number, v: number): Point {
    return [mosque.at[0] + u * cos - v * sin, mosque.at[1] + u * sin + v * cos]
  }
  for (const [left, right] of [
    [-11, 1],
    [10, 20],
  ]) {
    for (let i = left; i < right; i++) {
      const [a, b] = court(i + 0.5, 14.4)
      wood.add(i % 3 ? 0xc1ab88 : 0xb29c79, a, height(a, b) - 0.04, b, 0.99, 0.32, 0.29, mosque.bearing)
    }
    for (const edge of [left, right]) {
      for (let i = 0; i < 6; i++) {
        const [a, b] = court(edge, 8.75 + i)
        wood.add(0xc1ab88, a, height(a, b) - 0.04, b, 0.29, 0.32, 0.99, mosque.bearing)
      }
    }
  }
  // P01668.004 shows low beds along the court and young trees across the foreground.
  for (const u of [-9, -6.8, -4.6, -2.4, -0.2, 11.7, 14.1, 16.5]) {
    shrub(...court(u, 10.4 + rng()), 0.62 + rng() * 0.65)
    shrub(...court(u - 0.45, 12.5 + rng()), 0.45 + rng() * 0.41)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 4; j++) {
        const u = side * (12.4 + i * 4.15) + rng() * 0.6
        const v = 16.9 + j * 4.13 + rng() * 0.6
        if (side === 1 && v + u * 0.74 > 31.5) continue
        tree(...court(u, v), 1.51 + rng() * 0.96)
        shrub(...court(u + 0.8, v + 1.05), 0.38 + rng() * 0.42)
      }
  }
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 5; j++) {
      const u = -24.5 + i * 3.96 + rng() * 0.72
      const v = 34.2 + j * 2.85 + rng() * 0.73
      if (v + u * 0.74 > 32) continue
      tree(...court(u, v), 1.27 + rng() * 1.34)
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
  return draw(scene)
}
