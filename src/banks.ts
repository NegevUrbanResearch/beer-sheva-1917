import * as T from 'three'
import { streetDistance } from './spatial'
import type { Line } from './railway'
import { Batch } from './structures'
import type { trees } from './trees'
import { random, type Height, type World } from './world'

function limestone() {
  const shape = new T.IcosahedronGeometry(0.5)
  const p = shape.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    p.setXYZ(i, x + 0.24 * y, Math.min(y + 0.21 * z, 0.3) - 0.2 * x, z + x * y)
  }
  shape.computeVertexNormals()
  return new Batch(shape, new T.MeshStandardMaterial({ roughness: 0.94 }))
}

export function bankDetails(scene: T.Scene, world: World, height: Height, main: Line, plants: ReturnType<typeof trees>) {
  const { seed, trestle } = world.config.scenery
  const rng = random(seed)
  const rocks = limestone()
  const colors = [0x836d53, 0xa48b6b, 0xb39f80, 0xc7b48f, 0xd5c3a2]
  const tracks = Object.values(world.tracks)
  const orchard = world.gardens.find(g => g.kind === 'orchard')
  function cluster(x: number, z: number, size: number, scrub: boolean) {
    if (world.roads.some(r => streetDistance(r.points, x, z) < r.width / 2 + 3)) return
    const count = 4 + rng() * 4
    for (let j = 0; j < count; j++) {
      const radius = j ? size * (0.38 + 2.2 * rng() ** 1.5) : 0
      const angle = 2 * Math.PI * rng()
      const u = x + Math.cos(angle) * radius, v = z + Math.sin(angle) * radius
      const w = j ? size * (0.21 + rng() ** 2 * 0.57) : size
      const color = colors[Math.floor(rng() * colors.length)]
      rocks.add(color, u, height(u, v), v, w, w * (0.45 + rng() * 0.66), w * (0.5 + rng() * 0.47),
        rng() * Math.PI * 2, rng() - 0.5, rng() - 0.5)
    }
    plants.contact(x, height(x, z), z, 3.5 * size)
    if (!scrub) return
    const u = x + rng() - 0.5, v = z + rng() - 0.5, h = 0.52 + rng() * 0.68
    plants.tuft(new T.Vector3(u, height(u, v) + 0.26 * h, v), 1.7 * h, h, rng() < 0.5 ? 0xae9254 : 0x8d8049)
  }

  for (const channel of world.channels) {
    for (let i = 1; i < channel.length; i++) {
      const [a, b, w] = channel[i - 1], [c, d, width] = channel[i]
      const dx = c - a, dz = d - b, length = Math.hypot(dx, dz)
      for (let j = 0; j < length; j += 1.5) {
        const t = (j + rng() * 1.5) / length
        const offset = T.MathUtils.lerp(w, width, t) * (0.41 + 0.2 * rng()) * (rng() < 0.5 ? -1 : 1)
        const x = a + dx * t - offset * dz / length, z = b + dz * t + offset * dx / length
        const slope = Math.hypot(height(x + 2, z) - height(x - 2, z), height(x, z + 2) - height(x, z - 2)) / 4
        if (slope < 0.08) continue
        const nearby = main.bridges.some(({ at: [a, b] }) => Math.hypot(x - a, z - b) < 140) ||
          (orchard && streetDistance(orchard.points, x, z) < 130)
        if (rng() > (nearby ? slope * 2.5 : 0.04) || tracks.some(line => streetDistance(line, x, z) < 5)) continue
        cluster(x, z, 0.3 + Math.min(0.48, slope * 1.5) * rng(), rng() < 0.56)
      }
    }
  }

  for (const { id, offset, length, spans } of main.bridges) {
    for (const side of [-1, 1]) {
      for (let i = 1; i < spans; i++) {
        const s = offset + length * (i / spans - 0.5)
        for (const sign of [-1, 1]) {
          const along = id === trestle ? 1.55 : rng()
          const p = main.at(s + sign * along, side * (2.14 + 0.52 * rng()))
          cluster(p.x, p.z, 0.38 + rng() * 0.3, false)
          if (id === trestle) continue
          const q = main.at(s + sign * (1.16 + 0.35 * rng()), side * (0.3 + rng() * 1.9))
          cluster(q.x, q.z, 0.3 + rng() * 0.47, false)
        }
      }
      for (const sign of [-1, 1]) {
        const s = offset + sign * length / 2
        for (let i = 0; i < 18; i++) {
          const p = i < 7 ? main.toe(s, side, -sign * rng() * 1.25) : main.toe(s + sign * rng() * 32, side)
          cluster(p.x + rng() - 0.5, p.z + rng() - 0.5, 0.3 + rng() * 0.46, rng() < 0.23)
        }
      }
    }
  }
  if (world.config.railway.lifted) {
    const access = world.roads.find(road => road.id === 'yard-access')
    function patch(x: number, z: number) {
      const radius = 1.3 + rng() * 2.6
      for (let i = 0; i < radius * 2; i++) {
        const angle = rng() * Math.PI * 2, r = rng() * radius
        const u = x + r * Math.cos(angle), v = z + r * Math.sin(angle)
        if (access && streetDistance(access.points, u, v) < access.width / 2 + 0.8) continue
        if (streetDistance(world.tracks.goods, u, v) < 2.1) continue
        cluster(u, v, 0.19 + rng() * 0.47 * (1 - r / radius), rng() < 0.39)
        if (rng() < 0.12) plants.shrub(u, v, 0.55 + rng() * 0.8)
      }
    }
    for (const shed of world.buildings) {
      if (shed.kind !== 'shed') continue
      const c = Math.cos(shed.bearing), s = Math.sin(shed.bearing)
      const [x, z] = shed.at
      for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const u = (rng() - 0.5) * (shed.width + 9)
          const v = side * (shed.depth / 2 + 7 + rng() * 13)
          patch(x + u * c - v * s, z + u * s + v * c)
        }
      }
    }
    const goods = world.tracks.goods
    for (let i = 1; i < goods.length; i++) {
      const [x, z] = goods[i], [a, b] = goods[i - 1]
      if (rng() > 0.14) continue
      const offset = (3.3 + rng() * 6) / Math.hypot(x - a, z - b)
      patch(x - (z - b) * offset, z + (x - a) * offset)
    }
  }
  rocks.draw(scene).name = 'ground-detail'
}
