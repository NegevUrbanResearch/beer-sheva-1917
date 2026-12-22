import * as T from 'three'
import { noise, reliefNormal } from './relief.ts'
import { goodsShed, type Building, type Height, type Point, type World } from './world.ts'

type Crossing = World['crossings'][number]
type Position = (distance: number, side?: number, up?: number) => T.Vector3
const sides = [-1, 1]
const earth = 0xb1946f
const limestone = 0xd5bb90
const shoulder = 1.42
const deckHalf = 2.08
const lerp = T.MathUtils.lerp
type Bed = { y: number; nx: number; nz: number; junction: boolean }

function alignment(points: Point[], bridges: Crossing[], height: Height, vertices: Map<string, Bed>) {
  const distances = [0]
  for (const [i, [x, z]] of points.entries()) {
    if (i) distances.push(distances[i - 1] + Math.hypot(x - points[i - 1][0], z - points[i - 1][1]))
  }
  const sections = points.slice(1).map(([x, z], i) => {
    const [x0, z0] = points[i]
    const length = distances[i + 1] - distances[i]
    return { x0, z0, dx: (x - x0) / length, dz: (z - z0) / length, start: distances[i], length }
  })
  const levels = bridges.map((b) => ({
    start: b.offset - b.length / 2,
    end: b.offset + b.length / 2,
    level: b.id === 'north' ? 9.6 : 4.6,
  }))
  const breaks = [...distances, ...levels.flatMap((b) => [b.start, b.end])].sort((a, b) => a - b)
  const cuts = [0]
  for (let i = 1; i < breaks.length; i++) {
    const start = breaks[i - 1], end = breaks[i]
    const steps = Math.ceil((end - start) / 2.5)
    for (let j = 1; j < steps; j++) cuts.push(lerp(start, end, j / steps))
    cuts.push(end)
  }
  const samples = cuts.map((s) => {
    const vertex = distances.indexOf(s)
    const a = sections[vertex - 1] ?? sections.find((r) => s <= r.start + r.length) ?? sections[0]
    const b = sections[vertex] ?? a
    const divisor = 1 + a.dx * b.dx + a.dz * b.dz
    const nx = -(a.dz + b.dz) / divisor, nz = (a.dx + b.dx) / divisor
    const [x, z] = points[vertex] ?? [a.x0 + a.dx * (s - a.start), a.z0 + a.dz * (s - a.start)]
    const ground = (d: number) => height(x + nx * d, z + nz * d)
    const key = `${x},${z}`
    const bed = vertices.get(key) ?? { y: ground(0) + 0.24, nx, nz, junction: false }
    if (vertices.has(key)) bed.junction = true
    bed.y = Math.max(bed.y, ground(-shoulder) + 0.12, ground(shoulder) + 0.12)
    for (const { start, end, level } of levels) {
      bed.y = Math.max(bed.y, level - Math.max(0, start - s, s - end) * 0.018)
    }
    if (vertex >= 0) vertices.set(key, bed)
    const sign = nx * bed.nx + nz * bed.nz < 0 ? -1 : 1
    return { x, z, bed, nx: sign * bed.nx, nz: sign * bed.nz }
  })
  const at: Position = (s, side = 0, up = 0) => {
    let lo = 0, hi = cuts.length - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (cuts[mid] > s) hi = mid
      else lo = mid
    }
    const t = (s - cuts[lo]) / (cuts[hi] - cuts[lo])
    const a = samples[lo], b = samples[hi]
    return new T.Vector3(
      lerp(a.x, b.x, t) + side * lerp(a.nx, b.nx, t),
      lerp(a.bed.y, b.bed.y, t) + up,
      lerp(a.z, b.z, t) + side * lerp(a.nz, b.nz, t),
    )
  }
  return { cuts, sections, samples, bridges, at, levels, length: distances[distances.length - 1] }
}

function grade(lines: Line[]) {
  for (const { samples } of lines) {
    const nodes = samples.map((sample) => sample.bed)
    for (const [i, bed] of nodes.entries()) {
      if (!bed.junction) continue
      for (const p of samples.slice(Math.max(0, i - 2), i + 3)) {
        bed.y = Math.max(bed.y, p.bed.y)
        p.bed = bed
      }
    }
  }
  let changed = true
  while (changed) {
    changed = false
    for (const { samples, cuts } of lines) {
      for (const step of sides) {
        for (let j = 1; j < samples.length; j++) {
          const i = step > 0 ? j : samples.length - 1 - j
          const from = samples[i - step].bed
          const to = samples[i].bed
          const minimum = from.y - 0.025 * Math.abs(cuts[i] - cuts[i - step])
          if (to.y < minimum) {
            to.y = minimum
            changed = true
          }
        }
      }
    }
  }
}

function railwaySurface() {
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, shadowSide: T.BackSide })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec2 railUV;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      railUV = abs(normal.y) > .55 ? position.xz : vec2(dot(position.xz, vec2(normal.z, -normal.x)), position.y);`,
    )
    shader.fragmentShader = 'varying vec2 railUV;\n' + noise + shader.fragmentShader
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        float pixel = length(fwidth(railUV));
        float grit = grain(railUV * 24.) * (1. - smoothstep(.018, .09, pixel));
        float stone = grain(railUV * 7.) * (1. - smoothstep(.06, .24, pixel));
        diffuseColor.rgb *= 1. + .65 * grit + .38 * stone + .28 * grain(railUV * 1.4);
        float relief = .009 * grit + .018 * stone;
      `)
      .replace('#include <normal_fragment_maps>', reliefNormal)
  }
  return material
}

class Parts {
  private positions: number[] = []
  private colors: number[] = []
  private beams: T.Matrix4[] = []
  private tints: T.Color[] = []

  face(a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3, color: number, shade = 1) {
    const tint = new T.Color(color).multiplyScalar(shade)
    const down = (b.x - a.x) * (c.z - a.z) > (b.z - a.z) * (c.x - a.x)
    for (const p of down ? [a, c, b, a, d, c] : [a, b, c, a, c, d]) {
      this.positions.push(p.x, p.y, p.z)
      this.colors.push(tint.r, tint.g, tint.b)
    }
  }

  beam(a: T.Vector3, b: T.Vector3, width: number, depth: number, color: number, shade = 1) {
    const direction = b.clone().sub(a)
    const size = new T.Vector3(width, depth, direction.length() + 0.01)
    const matrix = new T.Matrix4().lookAt(b, a, new T.Vector3(0, 1, 0))
    matrix.scale(size).setPosition(a.clone().lerp(b, 0.5))
    this.beams.push(matrix)
    this.tints.push(new T.Color(color).multiplyScalar(shade))
  }

  add(scene: T.Scene) {
    const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), this.beams.length)
    this.beams.forEach((m, i) => {
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, this.tints[i])
    })
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.computeVertexNormals()
    const solid = new T.Mesh(g, railwaySurface())
    solid.castShadow = solid.receiveShadow = mesh.castShadow = mesh.receiveShadow = true
    scene.add(solid, mesh)
  }
}

function viaduct(parts: Parts, at: Position, bridge: Crossing) {
  const start = bridge.offset - bridge.length / 2
  const pitch = bridge.length / bridge.spans,
    radius = pitch / 2 - 1.1
  const spring = -radius - 1.47
  const half = deckHalf
  for (let i = 0; i < bridge.spans; i++) {
    const mid = start + (i + 0.5) * pitch
    function arch(j: number, r: number, side: number) {
      const angle = (j * Math.PI) / 23
      return at(mid + r * Math.cos(angle), side * half, spring + r * Math.sin(angle))
    }
    for (let j = 0; j < 23; j++) {
      const key = j === 11
      const tint = key ? 0xf1d7a7 : (j + i) % 3 === 1 ? 0xd3b68b : 0xe1c79c
      parts.face(
        arch(j, radius, -1),
        arch(j + 1, radius, -1),
        arch(j + 1, radius, 1),
        arch(j, radius, 1),
        tint,
        0.62,
      )
      for (const sign of sides) {
        const a = arch(j, radius, sign),
          b = arch(j + 1, radius, sign)
        const c = arch(j + 1, radius + 0.6, sign),
          d = arch(j, radius + 0.6, sign)
        parts.face(a, b, c, d, tint)
        parts.face(d, c, c.clone().setY(at(mid).y - 0.3), d.clone().setY(at(mid).y - 0.3), limestone)
        parts.beam(a, d, 0.025, 0.026, 0x90785a)
      }
    }
    for (const sign of sides) {
      const edge = mid + (sign * pitch) / 2
      const x = edge - sign * 0.25
      parts.beam(
        at(x, -half, spring / 2 - 0.15),
        at(x, half, spring / 2 - 0.15),
        0.5,
        -spring - 0.3,
        limestone,
      )
      const a = mid - pitch / 2,
        b = mid + pitch / 2
      parts.beam(at(a, sign * 2, -0.32), at(b, sign * 2, -0.32), 0.42, 0.23, 0xe2c89e)
      parts.beam(at(a, sign * 1.94, 0.015), at(b, sign * 1.94, 0.015), 0.3, 0.48, limestone)
      parts.beam(at(a, sign * 1.94, 0.31), at(b, sign * 1.94, 0.31), 0.38, 0.12, 0xe5cda9)
    }
  }
  for (let i = 0; i <= bridge.spans; i++) {
    const s = start + i * pitch
    parts.beam(at(s, -2.18, spring), at(s, 2.18, spring), 2.43, 0.26, 0xe6cc9e)
    for (let row = 0; row < 19; row++) {
      const y = spring - 0.31 - row * 0.39
      parts.beam(at(s, -half, y), at(s, half, y), 2.21, 0.39, 0xac936e)
      for (const side of sides) {
        const blocks = row % 2 ? 2 : 3
        const width = 2.2 / blocks
        for (let k = 0; k < blocks; k++) {
          const x = s - 1.1 + k * width
          parts.beam(
            at(x + 0.018, side * half, y),
            at(x + width - 0.018, side * half, y),
            0.07,
            0.37,
            limestone,
            0.78 + ((row * 7 + i + k) % 6) * 0.04,
          )
        }
      }
    }
  }
}

function trestle(parts: Parts, at: Position, bridge: Crossing, height: Height) {
  const start = bridge.offset - bridge.length / 2
  for (let i = 0; i <= bridge.spans; i++) {
    const s = start + (i * bridge.length) / bridge.spans
    function foot(sign: number, side: number) {
      const p = at(s + sign * 0.84, side * 1.41)
      return p.setY(Math.min(p.y - 1.4, height(p.x, p.z) - 0.4))
    }
    parts.beam(at(s, -2, -0.94), at(s, 2, -0.94), 2.12, 0.31, 0x76583e)
    for (const sign of sides) {
      for (const side of sides) {
        const top = at(s + sign * 0.84, side * 1.41, -0.96)
        parts.beam(top, foot(sign, side), 0.28, 0.28, 0x564538)
        parts.beam(top, foot(-sign, side), 0.14, 0.14, 0x957253)
        parts.beam(top, foot(sign, -side), 0.13, 0.13, 0x775b40)
      }
    }
  }
  for (const side of sides) {
    for (let j = 0; j <= bridge.length; j += 2) {
      const s = start + j
      parts.beam(at(s, side * 1.76, -0.28), at(s, side * 1.76, 1.02), 0.068, 0.068, 0x504438)
      if (j === 0) continue
      for (const h of [0.56, 1])
        parts.beam(at(s - 2, side * 1.76, h), at(s, side * 1.76, h), 0.049, 0.05, 0x504438)
    }
  }
}

type Line = ReturnType<typeof alignment>

function levelCrossings(parts: Parts, line: Line, roads: World['roads'], height: Height) {
  const crossings: { center: number; skew: number; half: number }[] = []
  const { at } = line
  for (const r of line.sections) {
    for (const { points, width } of roads) {
      for (let i = 1; i < points.length; i++) {
        const [x, z] = points[i - 1]
        const dx = points[i][0] - x, dz = points[i][1] - z
        const across = dz * r.dx - dx * r.dz
        if (Math.abs(across) < 1e-6) continue
        const t = ((x - r.x0) * r.dz - (z - r.z0) * r.dx) / across
        if (t < 0 || t > 1) continue
        const distance = (x + dx * t - r.x0) * r.dx + (z + dz * t - r.z0) * r.dz
        if (distance < 0 || distance > r.length) continue
        const center = r.start + distance
        if (crossings.some((c) => Math.abs(center - c.center) < 0.01)) continue
        const skew = (dx * r.dx + dz * r.dz) / across
        const half = width * Math.hypot(1, skew) / 2
        crossings.push({ center, skew, half })
      }
    }
  }
  const reach = 7
  for (const { center, skew, half } of crossings) {
    function plank(offset: number, width: number) {
      const mid = center + offset * skew
      const ends = line.cuts.filter((s) => s > mid - half && s < mid + half)
      let a = mid - half
      for (const b of [...ends, mid + half]) {
        parts.beam(at(a, offset, 0.15), at(b, offset, 0.15), width, 0.11, 0x886c4e)
        a = b
      }
    }
    plank(0, 0.17)
    for (const side of sides) {
      for (const d of [0.18, 0.36]) plank(d * side, 0.17)
      for (const d of [0.77, 0.99, 1.21, 1.43]) plank(d * side, 0.212)
      const ramp = (d: number, edge: number) => at(center + d * side * skew + edge, d * side, 0.2)
      const a = ramp(shoulder, -half), b = ramp(shoulder, half)
      const c = ramp(reach, half), d = ramp(reach, -half)
      c.y = height(c.x, c.z) - 0.04
      d.y = height(d.x, d.z) - 0.04
      parts.face(a, b, c, d, 0xc5a679)
      const left = ramp(shoulder, -half - 0.9), right = ramp(shoulder, half + 0.9)
      parts.face(a, d, left.setY(height(left.x, left.z)), a, earth)
      parts.face(b, c, right.setY(height(right.x, right.z)), b, earth)
    }
  }
  return (s: number, side: number) => {
    const inside = crossings.some((c) => Math.abs(s - c.center - side * c.skew) <= c.half)
    return inside ? T.MathUtils.clamp((reach - Math.abs(side)) / (reach - shoulder), 0, 1) : 0
  }
}

function runout(p: T.Vector3, height: Height) {
  return 0.55 + 1.35 * (p.y - height(p.x, p.z))
}

function embankment(parts: Parts, line: Line, height: Height, a: number, b: number) {
  const { at, levels } = line
  const start = levels.some((c) => c.end === a)
  const end = levels.some((c) => c.start === b)
  for (const side of sides) {
    function toe(s: number, along = 0, across = 1) {
      const width = runout(at(s), height)
      const p = at(s + along * width, side * (shoulder + across * width))
      return p.setY(height(p.x, p.z) - 0.16)
    }
    parts.face(at(a, side * shoulder), at(b, side * shoulder), toe(b), toe(a), earth)
    if (!start && !end) continue
    const s = start ? a : b
    const out = start ? -1 : 1
    const top = at(s, side * shoulder)
    let previous = toe(s)
    for (let i = 1; i <= 8; i++) {
      const angle = i * Math.PI / 16
      const p = toe(s, out * Math.sin(angle), Math.cos(angle))
      parts.face(top, previous, p, top, earth)
      previous = p
    }
    const bottom = at(s + out * runout(at(s), height))
    bottom.y = height(bottom.x, bottom.z) - 0.16
    parts.face(top, previous, bottom, at(s), earth)
  }
}

function platform(parts: Parts, line: Line, building: Building, height: Height) {
  const [x, z] = building.at
  const passenger = building.kind === 'station'
  const half = passenger ? 38 : 21
  const near = 1.55
  const projections = line.sections.map(({ x0, z0, dx, dz, start, length }) => {
    const along = T.MathUtils.clamp((x - x0) * dx + (z - z0) * dz, 0, length)
    const distance = Math.hypot(x - x0 - along * dx, z - z0 - along * dz)
    return { center: start + along, distance, sign: Math.sign((z - z0) * dx - (x - x0) * dz) }
  })
  const { center, distance, sign } = projections.sort((a, b) => a.distance - b.distance)[0]
  const back = distance - building.depth / 2 + (passenger ? 0.9 : 1.8)
  const threshold = height(x, z) + (passenger ? 0.29 : 0.51)
  function level(s: number, side: number) {
    const edge = line.at(s).y + (passenger ? 0.36 : 0.74)
    const t = (side - near) / (back - near)
    const rise = Math.min(1, (half - Math.abs(s - center)) / 6)
    const p = line.at(s, side * sign)
    return p.setY(lerp(height(p.x, p.z), lerp(edge, threshold, t), rise))
  }
  for (let i = -half; i < half; i++) {
    const a = level(center + i, near), b = level(center + i + 1, near)
    const c = level(center + i + 1, back), d = level(center + i, back)
    parts.face(a, b, c, d, passenger ? 0xc4aa80 : 0xb39a73)
    for (const [p, q] of [[a, b], [c, d]]) {
      const foot = (v: T.Vector3) => v.clone().setY(height(v.x, v.z) - 0.14)
      parts.face(p, q, foot(q), foot(p), 0x917c60)
    }
    parts.beam(a.clone().lerp(b, 0.016), b.clone().lerp(a, 0.016), 0.32, 0.09, limestone, 0.85 + (i % 4) * 0.035)
    if (!passenger && i % 3 === 0 && Math.abs(i) < half - 5) {
      const post = level(center + i, near - 0.12)
      parts.beam(post, post.clone().setY(height(post.x, post.z) - 0.1), 0.17, 0.18, 0x604734)
    }
  }
  return (s: number, cross: number, ground: number) => {
    const side = cross * sign
    if (Math.abs(s - center) > half || side < near - 0.16 || side > back) return ground
    return level(s, Math.max(near, side)).y
  }
}

export function railway(scene: T.Scene, world: World, height: Height) {
  const parts = new Parts()
  const vertices = new Map<string, Bed>()
  const { main, turn, loop, goods, east } = world.tracks
  const lines = {
    main: alignment(main, world.crossings, height, vertices),
    turn: alignment(turn, [], height, vertices),
    loop: alignment(loop, [], height, vertices),
    goods: alignment(goods, [], height, vertices),
    east: alignment(east, [], height, vertices),
  }
  const routes = Object.values(lines)
  grade(routes)
  const ramp = levelCrossings(parts, lines.main, world.roads, height)
  const station = platform(parts, lines.main, world.buildings.find(b => b.kind === 'station')!, height)
  const loading = platform(parts, lines.goods, world.buildings.find(b => b.id === goodsShed)!, height)
  for (const line of routes) {
    const { at, cuts, length, bridges } = line
    for (const bridge of bridges) {
      if (bridge.id === 'north') trestle(parts, at, bridge, height)
      else viaduct(parts, at, bridge)
    }
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i]
      const bridge = bridges.find((c) => Math.abs((a + b) / 2 - c.offset) < c.length / 2)
      const half = bridge ? deckHalf : shoulder
      parts.face(at(a, -half), at(b, -half), at(b, half), at(a, half), 0x8b795e, 0.94 + (i % 5) / 50)
      if (!bridge) embankment(parts, line, height, a, b)
      for (const side of sides) {
        const rail = side * 0.56
        parts.beam(at(a, rail, 0.147), at(b, rail, 0.147), 0.07, 0.134, 0x51463d)
        parts.beam(at(a, rail, 0.21), at(b, rail, 0.21), 0.073, 0.022, 0x968977)
        if (!bridge) continue
        const wood = bridge.id === 'north'
        parts.beam(at(a, side * 1.04, -0.155), at(b, side * 1.04, -0.155), 2.08, 0.3, wood ? 0x836a51 : limestone)
        if (wood) parts.beam(at(a, side * 1.4, -0.54), at(b, side * 1.4, -0.54), 0.38, 0.6, 0x54483c)
      }
    }
    for (let s = 0.35; s < length; s += 0.74) {
      parts.beam(at(s, -1.02, 0.04), at(s, 1.02, 0.04), 0.21, 0.12, 0x644d36, 0.78 + (s % 1) * 0.36)
    }
  }
  parts.add(scene)
  return (x: number, z: number, currentFootHeight: number) => {
    const ground = height(x, z)
    let y = ground
    for (const line of routes) {
      const { at, sections, levels } = line
      for (const r of sections) {
        const along = (x - r.x0) * r.dx + (z - r.z0) * r.dz
        const cross = (z - r.z0) * r.dx - (x - r.x0) * r.dz
        const side = Math.abs(cross)
        if (along < -0.5 || along > r.length + 0.5 || side > 18) continue
        const s = r.start + Math.max(0, Math.min(along, r.length))
        const p = at(s)
        const deck = levels.find((b) => s >= b.start && s <= b.end)
        if (deck && side <= deckHalf && currentFootHeight >= p.y - 0.46) y = Math.max(y, p.y + 0.1)
        const edge = deck ? (s < (deck.start + deck.end) / 2 ? deck.start : deck.end) : s
        const distance = Math.hypot(Math.max(0, side - shoulder), s - edge)
        const t = distance / runout(at(edge), height)
        if (t <= 1) y = Math.max(y, lerp(p.y + 0.1, ground, t))
        if (line === lines.main) {
          y = Math.max(y, lerp(ground, p.y + 0.2, ramp(s, cross)), station(s, cross, ground))
        }
        if (line === lines.goods) y = Math.max(y, loading(s, cross, ground))
      }
    }
    return y
  }
}
