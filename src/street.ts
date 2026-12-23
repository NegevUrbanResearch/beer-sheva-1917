import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { surface } from './facades'
import { Batch } from './structures'
import { byId } from './scenery'
import type { Scenery } from './scenery'
import type { Point, Terrain } from './world'

export function street(parent: T.Group, { world, height }: Terrain) {
  const parts: T.BufferGeometry[] = []
  const footprints: ((x: number, z: number) => boolean)[] = []
  function frontage({ building, offset, yard }: Scenery['stalls'][number]) {
    const { at: [x, z], bearing: axis, depth } = byId(world.buildings, building)
    const along = yard?.depth ?? depth / 2
    const a = x + offset * Math.cos(axis) - along * Math.sin(axis)
    const b = z + offset * Math.sin(axis) + along * Math.cos(axis)
    const bearing = axis + (yard?.turn ?? 0) * Math.PI / 2
    return display(a, b, bearing, !!yard)
  }

  function display(a: number, b: number, bearing: number, yard: boolean, open = false) {
    const c = Math.cos(bearing), s = Math.sin(bearing)
    const ground = height(a, b)
    function footprint(u: number, v: number, width: number, depth: number) {
      footprints.push((x, z) => Math.abs((x - a) * c + (z - b) * s - u) < width / 2 + 0.3 &&
        Math.abs((z - b) * c - (x - a) * s - v) < depth / 2 + 0.3)
    }
    function place(geometry: T.BufferGeometry, color: number, u: number, y: number, v: number) {
      geometry.translate(u, y, v).rotateY(-bearing).translate(a, ground, b)
      if (open) {
        const p = geometry.attributes.position
        for (let i = 0; i < p.count; i++)
          p.setY(i, p.getY(i) + height(p.getX(i), p.getZ(i)) - ground)
        geometry.computeVertexNormals()
      }
      const colors = new T.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3)
      const tint = new T.Color(color)
      for (let i = 0; i < colors.count; i++) colors.setXYZ(i, tint.r, tint.g, tint.b)
      geometry.setAttribute('color', colors)
      parts.push(geometry)
    }
    function board(color: number, u: number, y: number, v: number, w: number, h: number, d: number, pitch = 0) {
      place(new T.BoxGeometry(w, h, d).rotateX(pitch), color, u, y, v)
    }
    function pottery(color: number, u: number, y: number, v: number, profile: Point[]) {
      place(new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 12), color, u, y, v)
    }
    function canopy(color: number) {
      if (open) return
      for (const side of [-1, 1]) {
        if (yard) {
          board(0x65452d, side * 1.27, 1.18, 0.03, 0.085, 2.56, 0.085)
          footprint(side * 1.27, 0.03, 0.085, 0.085)
        }
        board(0x543c2c, side * 1.27, 2.34, 0.68, 0.06, 0.08, 1.44, 0.21)
        board(0x715139, side * 1.27, 2.06, 0.48, 0.062, 0.08, 1.08, -0.5)
      }
      for (let i = -5; i <= 5; i++) {
        const dye = i % 2 === 0 ? color : 0xd1b78a
        board(dye, i * 0.26, 2.39, 0.72, 0.26, 0.037, 1.47, 0.21)
        board(dye, i * 0.26, 2.16, 1.42, 0.26, 0.16, 0.031)
      }
    }
    function stand(u: number, y: number, v: number, width: number, depth: number) {
      footprint(u, v, width, depth)
      for (const side of [-1, 1]) {
        const inset = side * (width / 2 - 0.054)
        for (const edge of [-1, 1]) board(0x62422d, u + inset, y / 2 - 0.026, v + edge * (depth / 2 - 0.055),
          0.052, y + 0.034, 0.052)
        board(0x775032, u + inset, 0.145, v, 0.026, 0.04, depth - 0.1)
        board(0x785233, u, y - 0.068, v + side * (depth / 2 - 0.045), width - 0.06, 0.08, 0.026)
      }
      board(0x956a43, u, y, v, width, 0.05, depth)
    }
    function basket(u: number, y: number, v: number, fruit: number) {
      if (y === 0) footprint(u, v, 0.36, 0.36)
      pottery(0xb08751, u, y, v, [[0.115, 0], [0.182, 0.14], [0.167, 0.14], [0.144, 0.103], [0, 0.1]])
      for (let i = 0; i < 4; i++) place(new T.TorusGeometry(0.124 + i * 0.018, 0.009, 4, 12).rotateX(1.57),
        i === 3 ? 0xd0af6b : 0x896033, u, y + i * 0.038 + 0.019, v)
      for (let j = 0; j < 14; j++) {
        const r = 0.035 * Math.sqrt(j)
        place(new T.SphereGeometry(0.04, 6, 4), fruit, u + r * Math.cos(j * 2.4), y + 0.199 - j * 0.005, v + r * Math.sin(j * 2.4))
      }
    }
    return { board, pottery, canopy, stand, basket, place, footprint, open }
  }

  type Frontage = ReturnType<typeof display>
  function grain(stall: Frontage) {
    stall.canopy(0x86573e)
    for (const [u, v, size] of [[-0.56, -0.23, 1], [-0.62, 0.31, 0.83], [-1.13, 0.43, 1], [-0.87, 0.83, 0.68]]) {
      stall.footprint(u, v, 0.48, 0.48)
      stall.pottery(0xb29363, u, -0.04, v, [[0.17, 0], [0.235, 0.085], [0.244, 0.32 * size], [0.196, 0.66 * size],
        [0.213, 0.72 * size], [0.174, 0.75 * size], [0.165, 0.7 * size]])
      stall.pottery(0x926d45, u, 0.59 * size, v, [[0.21, 0], [0.206, 0.036]])
      stall.place(new T.SphereGeometry(1, 12, 6).scale(0.17, 0.066, 0.17), 0xdbb677, u, 0.718 * size, v)
    }
    stall.basket(0.97, 0, 0.44, 0x79482d)
  }

  function cafe(stall: Frontage) {
    stall.stand(-1.06, 0.39, 0.51, 0.36, 0.36)
    stall.stand(0.095, 0.39, 0.43, 0.36, 0.36)
    stall.stand(-0.49, 0.585, 0.54, 0.58, 0.47)
    stall.pottery(0x875130, -0.59, 0.61, 0.51, [[0.064, 0], [0.078, 0.04], [0.062, 0.12],
      [0.032, 0.16], [0.049, 0.18], [0.056, 0.196], [0.016, 0.227], [0, 0.24]])
    stall.place(new T.TorusGeometry(0.056, 0.009, 5, 12), 0x653a23, -0.657, 0.717, 0.51)
    stall.place(new T.CylinderGeometry(0.015, 0.028, 0.163, 8).rotateZ(-0.74), 0xad7548, -0.5, 0.753, 0.51)
    for (const v of [0.465, 0.66])
      stall.pottery(0xe7d4b0, -0.345, 0.611, v, [[0.026, 0], [0.041, 0.061], [0.036, 0.061], [0.025, 0.019], [0, 0.019]])
  }

  function fruit(stall: Frontage) {
    stall.canopy(0x51635f)
    stall.stand(0.79, 0.66, 0.54, 0.85, 0.56)
    stall.basket(0.575, 0.685, 0.55, 0xd77e2c)
    stall.basket(0.995, 0.685, 0.55, 0xcaa245)
    stall.basket(1.15, 0, 1.03, 0x848339)
    if (stall.open) return
    for (let i = 0; i < 3; i++) {
      const y = 0.64 + i * 0.43
      stall.board(0x6e4b32, 0, y, -0.43, 1.74, 0.036, 0.43)
      for (const u of [-0.62, -0.24, 0.19, 0.63])
        stall.pottery(i % 2 ? 0xba7954 : 0x995134, u, y + 0.018, -0.42,
          [[0.072, 0], [0.114, 0.126], [0.098, 0.193], [0.046, 0.235], [0.041, 0.28], [0.056, 0.298], [0.035, 0.3]])
    }
  }

  function rugs({ board, place, open, footprint }: Frontage) {
    if (open) {
      for (const sign of [-1, 1]) board(0x66462c, sign * 1.21, 1.04, 0.04, 0.08, 2.2, 0.08)
      footprint(0, 0.2, 2.5, 0.38)
    }
    for (const side of [-1, 1]) board(0x60452c, side * 1.21, 2.09, 0.12, 0.065, 0.075, 0.32)
    board(0x785137, 0, 2.12, 0.24, 2.62, 0.065, 0.065)
    for (const [u, field, trim] of [[-0.51, 0x883e31, 0xc59e65], [0.51, 0x39494a, 0xab6948]]) {
      board(field, u, 1.24, 0.286, 0.94, 1.82, 0.033)
      for (const side of [-1, 1]) {
        board(trim, u + side * 0.396, 1.24, 0.306, 0.046, 1.76, 0.014)
        for (const dy of [0.7, 0.79])
          board(trim, u, 1.24 + side * dy, 0.306, 0.74, 0.034, 0.014)
      }
      for (const y of [0.8, 1.24, 1.68])
        for (const [width, color, v] of [[0.28, trim, 0.306], [0.16, field, 0.317], [0.074, 0xd7c199, 0.328]])
          place(new T.BoxGeometry(width, width, 0.012).rotateZ(Math.PI / 4), color, u, y, v)
      for (let i = -9; i <= 9; i++) board(0xcbb08a, u + i * 0.048, 0.29, 0.286, 0.017, 0.082, 0.014)
    }
  }

  function rolls(stall: Frontage) {
    stall.canopy(0x735a47)
    stall.stand(-0.32, 0.49, 0.56, 1.56, 0.73)
    for (const [y, v, dye] of [[0.67, 0.393, 0x66392e], [0.67, 0.719, 0x9d754e], [0.932, 0.56, 0x455452]]) {
      stall.place(new T.CylinderGeometry(0.155, 0.155, 1.34, 12).rotateZ(Math.PI / 2), dye, -0.32, y, v)
      for (const side of [-1, 1]) {
        stall.place(new T.CylinderGeometry(0.16, 0.16, 0.044, 12).rotateZ(Math.PI / 2), 0xcdb082, -0.32 + side * 0.47, y, v)
        stall.place(new T.TorusGeometry(0.085, 0.014, 4, 12).rotateY(Math.PI / 2), 0x50392b, -0.32 + side * 0.67, y, v)
      }
    }
  }

  function crate({ board, footprint }: Frontage, u: number, v: number, y: number) {
    if (y === 0) footprint(u, v, 0.76, 0.52)
    board(0x715136, u, y, v, 0.76, 0.048, 0.52)
    for (const side of [-1, 1]) {
      for (const edge of [-1, 1])
        board(0x694832, u + side * 0.32, y + 0.19, v + edge * 0.2, 0.061, 0.39, 0.061)
      for (const h of [0.075, 0.202, 0.329]) {
        board(0x956b44, u, y + h, v + side * 0.245, 0.76, 0.102, 0.03)
        board(0xa47950, u + side * 0.365, y + h, v, 0.03, 0.102, 0.46)
      }
    }
  }

  function crates(stall: Frontage) {
    crate(stall, -0.66, 0.34, 0)
    crate(stall, -0.66, 0.34, 0.41)
    crate(stall, -0.48, 0.91, 0)
    stall.basket(0.72, 0, 0.44, 0x685032)
  }

  function produce(stall: Frontage) {
    for (const u of [-0.41, 0.41]) {
      crate(stall, u, 0.45, 0)
      stall.board(0xb79761, u, 0.125, 0.45, 0.69, 0.206, 0.45)
      for (let i = 0; i < 6; i++) {
        const x = u + Math.floor(i / 2) * 0.21 - 0.21
        const v = 0.35 + (i % 2) * 0.2
        stall.place(new T.SphereGeometry(0.102, 8, 5), i % 3 ? 0x72703e : 0x968549, x, 0.326, v)
      }
    }
  }

  function potter(stall: Frontage) {
    stall.stand(0.57, 0.61, 0.53, 0.98, 0.47)
    for (const [u, y, v, size] of [[-0.99, 0, 0.45, 1], [-0.43, 0, 0.37, 0.84], [-0.65, 0, 0.96, 0.66],
      [0.33, 0.635, 0.53, 0.48], [0.77, 0.635, 0.53, 0.57]]) {
      if (y === 0) stall.footprint(u, v, 0.59 * size, 0.59 * size)
      const profile: Point[] = [[0.15, 0], [0.27, 0.32], [0.28, 0.48], [0.237, 0.56], [0.091, 0.66],
        [0.084, 0.752], [0.108, 0.768], [0.109, 0.8], [0.072, 0.8], [0.066, 0.685], [0, 0.635]]
      stall.pottery(size < 0.7 ? 0xbc825e : 0xa56040, u, y, v, profile.map(([r, h]) => [r * size, h * size]))
      for (const side of [-1, 1])
        stall.place(new T.TorusGeometry(0.081 * size, 0.021 * size, 5, 12).scale(1, 1.4, 1), 0x9b5838,
          u + side * 0.195 * size, y + 0.594 * size, v)
    }
  }

  function bundles(stall: Frontage) {
    for (const [u, v, h] of [[0.81, 0.38, 0.83], [0.26, 0.36, 0.97], [0.62, 0.91, 0.66]]) {
      stall.footprint(u, v, 0.51, 0.51)
      const profile = [[0.17, 0], [0.251, 0.11], [0.26, 0.51], [0.19, 0.76], [0.055, 0.87], [0.099, 1], [0, 0.97]]
      const sack = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y * h)), 16)
      const p = sack.attributes.position
      for (let i = 0; i < p.count; i++) {
        const fold = 1 + 0.1 * Math.sin(5 * Math.atan2(p.getX(i), p.getZ(i)) + 3 * p.getY(i))
        p.setXYZ(i, p.getX(i) * fold, p.getY(i), p.getZ(i) * fold)
      }
      sack.computeVertexNormals()
      stall.place(sack, h > 0.9 ? 0x9c8159 : 0xbfa477, u, -0.03, v)
      stall.pottery(0x70503c, u, 0.85 * h - 0.03, v, [[0.094, 0], [0.076, 0.042]])
    }
  }

  function scales(stall: Frontage) {
    stall.stand(0, 0.48, 0.55, 1.55, 0.65)
    const { board, pottery, place } = stall
    board(0x44382c, 0, 0.53, 0.56, 0.62, 0.05, 0.19)
    board(0x574535, 0, 0.68, 0.56, 0.045, 0.27, 0.06)
    board(0x44382c, 0, 0.76, 0.56, 0.62, 0.04, 0.04)
    for (const u of [-0.29, 0.29]) {
      board(0x594733, u, 0.81, 0.56, 0.024, 0.1, 0.025)
      pottery(0xb79256, u, 0.86, 0.56, [[0, 0], [0.10, 0.01], [0.18, 0.074], [0.17, 0.08], [0.09, 0.023], [0, 0.016]])
    }
    for (let i = 0; i < 5; i++)
      place(new T.CylinderGeometry(0.032, 0.042, 0.1 - i * 0.012, 8), 0x83562d, i * 0.1 - 0.2, 0.555 - i * 0.006, 0.33)
    stall.basket(-0.58, 0.505, 0.59, 0x65392c)
    stall.basket(0.61, 0.505, 0.58, 0x857139)
  }

  const vendors = { grain, cafe, fruit, rugs, crates, potter, bundles, rolls, produce, scales }
  for (const stall of world.config.scenery.stalls) vendors[stall.kind](frontage(stall))
  const { square } = world.config.scenery
  if (square) {
    const stone = new Batch(new T.BoxGeometry(), surface('limestone'))
    for (const [[x, z], [endX, endZ]] of square.walls) {
      const dx = endX - x, dz = endZ - z, length = Math.hypot(dx, dz)
      const bearing = Math.atan2(dz, dx), count = Math.ceil(length / 1.25)
      display(x, z, bearing, false).footprint(length / 2, 0, length, 0.44)
      for (let i = 0; i < count; i++) {
        const a = x + dx * (i + .5) / count, b = z + dz * (i + .5) / count
        const y = height(a, b)
        stone.add(0xbda37f, a, y + .18, b, length / count, .69, .4, bearing)
        stone.add(0xd8bf98, a, y + .565, b, length / count - .012, .09, .47, bearing)
      }
    }
    stone.draw(parent)
  }
  for (const { at, angle, kind, shade } of square?.stalls ?? []) {
    const stall = display(...at, T.MathUtils.degToRad(angle), false, true)
    vendors[kind](stall)
    if (shade) awning(stall, new T.Color(shade).getHex())
  }

  function awning({ board, place, footprint }: Frontage, dye: number) {
    for (const u of [-1.57, 1.57]) {
      for (const v of [-1.08, 1.47]) {
        board(0x61432e, u, 1.15, v, 0.079, 2.43, 0.079)
        footprint(u, v, 0.08, 0.08)
      }
      board(0x543c2b, u, 2.31, 0.2, 0.08, 0.084, 2.88)
    }
    for (let strip = 0; strip < 10; strip++) {
      const fabric = new T.BoxGeometry(3.42, 0.024, 0.29, 16, 1, 2)
      const p = fabric.attributes.position
      for (let i = 0; i < p.count; i++) {
        const sag = 1 - (p.getX(i) / 1.57) ** 2
        p.setY(i, p.getY(i) - sag * (0.22 + 0.025 * Math.cos((strip + p.getZ(i)) * 1.9)))
      }
      place(fabric, strip === 1 || strip === 8 ? 0xc6a574 : dye, 0, 2.363, 0.2 + (strip - 4.5) * 0.29)
    }
  }
  if (parts.length) {
    const stalls = new T.Mesh(mergeGeometries(parts), new T.MeshLambertMaterial({ vertexColors: true }))
    stalls.castShadow = stalls.receiveShadow = true
    parent.add(stalls)
  }
  const blocked = (x: number, z: number) => footprints.some(hit => hit(x, z))
  return blocked
}
