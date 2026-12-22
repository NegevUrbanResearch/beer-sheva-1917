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

export function planting(scene: T.Scene, { world, height }: Terrain, gardener: T.Group) {
  const rng = random(604)
  const beds = random(884)
  const wood = new Batch(),
    foliage = new Batch(new T.PlaneGeometry(), leaves())
  const stones = new Batch(new T.IcosahedronGeometry(0.5))
  const { tree, shrub, contact, draw } = trees(height)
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
    function garden(dx: number, dz: number): Point {
      return [x + dx * cos - dz * sin, z + dx * sin + dz * cos]
    }
    const [footX, footZ] = garden(1.9, -15.9)
    const ground = height(footX, footZ)
    gardener.position.set(footX, ground, footZ)
    gardener.rotation.y = -angle
    gardener.traverse((mesh) => {
      mesh.castShadow = mesh.receiveShadow = true
    })
    contact(footX, ground, footZ, 1.15)
    scene.add(gardener)
    function fence(edge: (distance: number) => Point, bearing: number) {
      for (let i = 2; i <= 24; i++) {
        const [a, b] = edge(i)
        const stone = beds() < 0.4 ? 0xb6a082 : 0xc4b08d
        wood.add(stone, a, height(a, b) - 0.06, b, 0.99, 0.35 + beds() * 0.04, 0.22, bearing)
      }
      const span = 22.6 / 6
      for (let i = 0; i <= 6; i++) {
        const d = 1.7 + i * span
        const [a, b] = edge(d)
        const y = height(a, b)
        const post = i % 2 ? 0x77634a : 0x72583f
        wood.add(post, a, y + 0.46, b, 0.096, 0.92 + beds() * 0.09, 0.096, bearing)
        if (!i) continue
        const [m, n] = edge(d - span)
        const last = height(m, n)
        const slope = Math.atan2(y - last, span)
        for (const level of [0.42, 0.8]) {
          wood.add(
            0x65533d,
            (a + m) / 2,
            (y + last) / 2 + level,
            (b + n) / 2,
            span,
            0.014,
            0.014,
            bearing,
            slope,
          )
        }
      }
    }
    for (const sign of [-1, 1]) {
      for (const direction of [-1, 1]) {
        const bearing = direction === 1 ? angle : angle + Math.PI
        fence((d) => garden(direction * d, sign * 24.4), bearing)
        fence((d) => garden(sign * 25.4, direction * d), bearing + Math.PI / 2)
      }
    }
    // Leave the axial paths and the circular walk on the March aerial open.
    for (let i = -4; i <= 4; i++)
      for (let j = -4; j <= 4; j++) {
        if (i === 0 || j === 0 || Math.abs(Math.hypot(i, j) - 3) < 0.55) continue
        const dx = i * 5.1 + rng() - 0.5,
          dz = j * 4.9 + rng() - 0.5
        const h = 1.28 + rng() * 1.96 + (j < -1 && i > 1 ? 1.25 : 0)
        tree(...garden(dx, dz), Math.hypot(dx, dz) < 12 ? h * 0.78 : h)
      }
    for (let i = -9; i <= 9; i++)
      for (let j = -9; j <= 9; j++) {
        if (i === 0 || j === 0 || rng() < 0.2) continue
        const dx = i * 2.51 + rng() * 0.7 - 0.35,
          dz = j * 2.47 + rng() * 0.7 - 0.35
        const radius = Math.hypot(dx, dz)
        if (radius < 4.4 || Math.abs(radius - 14.5) < 2.1) continue
        shrub(...garden(dx, dz), 0.63 + rng() ** 1.7 * 1.03)
        if (beds() < 0.55) {
          const offset = Math.sign(dx) * (0.64 + beds() * 0.54)
          if (Math.abs(Math.hypot(dx + offset, dz) - 14.5) >= 2)
            shrub(...garden(dx + offset, dz), 0.28 + beds() * 0.38)
        }
      }
    for (const radius of [12.5, 16.5]) {
      const count = Math.round((2 * Math.PI * radius) / 1.27)
      for (let i = 0; i < count; i++) {
        const t = (i * 2 * Math.PI) / count
        const dx = Math.cos(t) * radius,
          dz = Math.sin(t) * radius
        if (Math.min(Math.abs(dx), Math.abs(dz)) > 2 && beds() > 0.1)
          shrub(...garden(dx, dz), 0.38 + beds() * 0.41)
      }
    }
    shrub(x, z, 1.58)
    for (let i = 0; i < 9; i++) {
      const t = (i * 2 * Math.PI) / 9
      shrub(...garden(1.61 * Math.cos(t), 1.61 * Math.sin(t)), 0.53 + beds() * 0.49)
    }
    const center = height(x, z)
    for (let i = 0; i < 30; i++) {
      const t = (i * Math.PI) / 15
      const a = x + 2.66 * Math.sin(t)
      const b = z - 2.66 * Math.cos(t)
      wood.add(i % 3 ? 0xb39b77 : 0xa58d69, a, center + 0.125, b, 0.569, 0.52, 0.33, t)
      wood.add(
        i % 4 ? 0xc7ae88 : 0xbea17e,
        a,
        center + 0.436,
        b,
        0.563,
        0.105 + beds() * 0.012,
        0.385,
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
  for (const distance of [-22, -16, -10, 10, 14.5, 19, 23.5, 28, 32.5, 39, 44, 49, 54, 59]) {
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
    [-9, 3],
    [10, 22],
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
  for (const u of [-7.8, -5.5, -3.2, -0.9, 1.4, 11.7, 14.1, 16.5, 18.8, 20.9]) {
    shrub(...court(u, 10.4 + rng()), 0.79 + rng() * 0.88)
    shrub(...court(u - 0.45, 12.5 + rng()), 0.51 + rng() * 0.5)
    shrub(...court(u - 0.98, 11.6 + beds()), 0.44 + beds() * 0.43)
  }
  const [corner, , , far] = world.cultivation[0]
  const row = Math.atan2(far[1] - corner[1], far[0] - corner[0])
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 4; j++) {
      const u = 3 + i * 4.1 + beds() * 0.7, v = 2 + j * 3.7 + beds() * 0.6
      const x = corner[0] + u * Math.cos(row) + v * Math.sin(row)
      const z = corner[1] + u * Math.sin(row) - v * Math.cos(row)
      tree(x, z, 1.32 + beds() * 1.22)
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
  function verge(x: number, z: number) {
    if (Math.hypot(x - mosque.at[0], z - mosque.at[1]) > 150) return
    for (let j = 0; j < 12; j++) {
      const u = x + beds() * 1.6 - 0.8, v = z + beds() * 1.6 - 0.8
      const size = 0.035 + beds() ** 3 * 0.15
      stones.add(j % 3 ? 0xa48662 : 0xd3b485, u, height(u, v), v, size, size * 0.61, size * 1.46, beds() * 6)
    }
    if (beds() < 0.55) {
      const h = 0.09 + beds() * 0.24
      for (let j = 0; j < 3; j++)
        foliage.add(0x949246, x, height(x, z) + h * 0.24, z, h * 2, h, 1, j)
    }
  }
  for (const { id, points, width } of world.roads) {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        [c, d] = points[i],
        length = Math.hypot(c - a, d - b)
      if (['civic-street', 'garden-street', 'palace-lane', 'courthouse-lane'].includes(id)) {
        for (let k = 0; k < length * 0.43; k++) {
          const t = beds()
          const s = (k % 2 ? -1 : 1) * (width / 2 + beds() * 1.1 - 0.3) / length
          verge(a + t * (c - a) - s * (d - b), b + t * (d - b) + s * (c - a))
        }
      }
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
  const trunk = draw(scene)
  const person = gardener.position
  return (x: number, z: number) => trunk(x, z) || Math.hypot(x - person.x, z - person.z) < 0.78
}
