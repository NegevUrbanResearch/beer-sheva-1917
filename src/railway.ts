import * as T from 'three'
import { noise, reliefNormal } from './relief.ts'
import { byId } from './scenery.ts'
import { type Building, type Height, type Point, type World } from './world.ts'

type Crossing = World['crossings'][number]
type Position = (distance: number, side?: number, up?: number) => T.Vector3
const sides = [-1, 1]
const limestone = 0xd5bb90
const shoulder = 1.42
const deckHalf = 2.08
const lerp = T.MathUtils.lerp
type Bed = { y: number; nx: number; nz: number; junction: boolean }

export function railPaths({ main, platform, turn, loop, goods, east }: World['tracks']) {
  const tangents = new Map<string, T.Vector2>()
  function registerTangents(points: Point[]) {
    const vertices = points.map(p => new T.Vector2(...p))
    return vertices.map((p, i) => {
      const before = p.clone().sub(vertices[i - 1] ?? p).normalize()
      const after = (vertices[i + 1] ?? p).clone().sub(p).normalize()
      const direction = before.add(after).normalize()
      const key = points[i].join(',')
      const shared = tangents.get(key)
      if (shared) return shared.dot(direction) < 0 ? shared.clone().negate() : shared
      tangents.set(key, direction)
      return direction
    })
  }
  function curve(points: Point[]) {
    const path: Point[] = [points[0]]
    const tangent = registerTangents(points)
    for (let i = 1; i < points.length; i++) {
      const a = new T.Vector2(...points[i - 1]), b = new T.Vector2(...points[i])
      const length = a.distanceTo(b)
      const handle = Math.min(length / 3, 22)
      const arc = new T.CubicBezierCurve(a, a.clone().addScaledVector(tangent[i - 1], handle),
        b.clone().addScaledVector(tangent[i], -handle), b)
      const steps = Math.ceil(length / 2.4)
      for (let j = 1; j < steps; j++) path.push(arc.getPoint(j / steps).toArray())
      path.push(points[i])
    }
    return path
  }
  registerTangents(main)
  return { main, platform: curve(platform), turn: curve(turn), loop: curve(loop), goods: curve(goods), east: curve(east) }
}

function alignment(points: Point[], bridges: Crossing[], height: Height, vertices: Map<string, Bed>, trestleId?: string) {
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
    level: b.id === trestleId ? 9.6 : 4.6,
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
  function toe(s: number, side: number, angle = 0) {
    const width = runout(at(s), height)
    const p = at(s + width * Math.sin(angle), side * (shoulder + width * Math.cos(angle)))
    return p.setY(height(p.x, p.z))
  }
  return { cuts, sections, samples, bridges, at, toe, levels, length: distances[distances.length - 1] }
}

function grade(lines: Line[]) {
  for (const { samples, cuts } of lines) {
    const nodes = samples.map((sample) => sample.bed)
    for (const [i, bed] of nodes.entries()) {
      if (!bed.junction) continue
      for (const [j, p] of samples.entries()) {
        if (Math.abs(cuts[j] - cuts[i]) > 22) continue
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

  beamMesh() {
    const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), this.beams.length)
    this.beams.forEach((m, i) => {
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, this.tints[i])
    })
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }

  add(scene: T.Scene) {
    const mesh = this.beamMesh()
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.computeVertexNormals()
    const solid = new T.Mesh(g, railwaySurface())
    solid.castShadow = solid.receiveShadow = true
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
  const spread = 1.55
  for (let i = 1; i < bridge.spans; i++) {
    const s = start + (i * bridge.length) / bridge.spans
    for (const sign of sides) {
      const row = s + sign * spread
      const opposite = s - sign * spread
      parts.beam(at(row, -2.04, -1.04), at(row, 2.04, -1.04), 0.64, 0.52, 0x785833)
      for (const offset of [-1.45, 0, 1.45]) {
        const foot = at(row, offset)
        foot.y = height(foot.x, foot.z) - 0.45
        parts.beam(at(row, offset, -1.2), foot, 0.5, 0.5, 0x4a392b)
      }
      for (const side of sides) {
        const base = at(opposite, side * 1.45)
        const bottom = Math.min(-1.9, height(base.x, base.z) - base.y + 0.31)
        const outside = side * 1.76
        parts.beam(at(row, outside, -1.28), at(opposite, outside, bottom), 0.19, 0.29, 0xaa8761)
        parts.beam(at(row + sign * 0.26, side * 1.45, -1.28),
          at(row + sign * 0.26, -side * 1.45, bottom), 0.17, 0.23, 0x876b4c)
      }
    }
    for (const d of [-1.48, 0, 1.48])
      parts.beam(at(s - spread - 0.3, d, -0.68), at(s + spread + 0.3, d, -0.68), 0.56, 0.36, 0x56402c)
  }
  for (const sign of sides) {
    const end = bridge.offset + sign * bridge.length / 2
    const bank = at(end)
    const courses = Math.ceil((bank.y - height(bank.x, bank.z)) / 0.54)
    for (let step = 0; step <= courses; step++) {
      const s = end + sign * (0.45 - step * 0.38)
      const width = 2.25 + step * 0.18
      const y = -0.37 - step * 0.54
      parts.beam(at(s, -width, y), at(s, width, y), 1.95, 0.55, step ? 0xb79b76 : limestone)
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

export type Line = ReturnType<typeof alignment>

function levelCrossings(scene: T.Scene, material: T.Material, parts: Parts, line: Line, roads: World['roads'], height: Height) {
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
  const reach = 8
  const taper = 1.5
  function weight(offset: number, across: number, half: number) {
    return (1 - T.MathUtils.smoothstep(Math.abs(across), shoulder, reach)) *
           (1 - T.MathUtils.smoothstep(Math.abs(offset), half, half + taper))
  }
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
      const steps = 24
      const grid = new T.PlaneGeometry(1, 1, steps, steps)
      const positions = grid.getAttribute('position')
      for (let i = 0; i < positions.count; i++) {
        const offset = side * positions.getX(i) * 2 * (half + taper)
        const across = side * lerp(shoulder, reach, 0.5 - positions.getY(i))
        const p = at(center + across * skew + offset, across, 0.2)
        const t = weight(offset, across, half)
        const ground = height(p.x, p.z)
        positions.setXYZ(i, p.x, lerp(ground, p.y, t) - 0.015 * (1 - T.MathUtils.smoothstep(t, 0, 0.1)), p.z)
      }
      grid.computeVertexNormals()
      const ramp = new T.Mesh(grid, material)
      ramp.receiveShadow = true
      scene.add(ramp)
    }
  }
  return (s: number, side: number) => {
    for (const c of crossings) {
      const offset = s - c.center - side * c.skew
      if (Math.abs(side) < shoulder && Math.abs(offset) > c.half) continue
      if (Math.abs(offset) < c.half + taper) return weight(offset, side, c.half)
    }
    return 0
  }
}

function runout(p: T.Vector3, height: Height) {
  return 0.55 + 1.35 * (p.y - height(p.x, p.z))
}

function embankments(lines: Line[], height: Height) {
  const positions: number[] = [], indices: number[] = []
  const steps = [0, 0.3, 0.6, 0.82, 1]
  function profile(top: T.Vector3, toe: T.Vector3) {
    const first = positions.length / 3
    for (const t of steps) {
      const x = lerp(top.x, toe.x, t), z = lerp(top.z, toe.z, t)
      positions.push(x, lerp(top.y, height(x, z), t) - (t === 1 ? 0.04 : 0), z)
    }
    return first
  }
  function connect(a: number, b: number, side: number) {
    if (side > 0) [a, b] = [b, a]
    for (let i = 1; i < steps.length; i++, a++, b++)
      indices.push(a, b, a + 1, a + 1, b, b + 1)
  }
  for (const { at, toe, cuts, levels } of lines) {
    for (const side of sides) {
      let previous = -1
      for (const s of cuts) {
        if (levels.some(b => b.start < s && s < b.end)) continue
        const direction = levels.some(b => b.start === s) ? 1 : levels.some(b => b.end === s) ? -1 : 0
        const top = at(s, side * shoulder)
        const edge = profile(top, toe(s, side))
        if (previous >= 0 && direction !== -1) connect(previous, edge, side)
        previous = edge
        if (!direction) continue
        let last = edge
        for (let i = 1; i <= 8; i++) {
          const next = profile(top, toe(s, side, direction * i * Math.PI / 16))
          connect(last, next, side * direction)
          last = next
        }
        connect(last, profile(at(s), toe(s, 0, direction * Math.PI / 2)), side * direction)
      }
    }
  }
  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  mesh.setIndex(indices)
  mesh.computeVertexNormals()
  const normals = mesh.getAttribute('normal')
  for (let i = steps.length - 1; i < normals.count; i += steps.length) {
    const x = positions[3 * i], z = positions[3 * i + 2]
    const n = new T.Vector3(height(x - 4, z) - height(x + 4, z), 8, height(x, z - 4) - height(x, z + 4)).normalize()
    normals.setXYZ(i, n.x, n.y, n.z)
  }
  return mesh
}

function project(line: Line, x: number, z: number) {
  let center = 0, distance = Infinity, sign = 0
  for (const { x0, z0, dx, dz, start, length } of line.sections) {
    const along = T.MathUtils.clamp((x - x0) * dx + (z - z0) * dz, 0, length)
    const gap = Math.hypot(x - x0 - along * dx, z - z0 - along * dz)
    if (gap >= distance) continue
    center = start + along
    distance = gap
    sign = Math.sign((z - z0) * dx - (x - x0) * dz)
  }
  return { center, distance, sign }
}

function passengerRoute(main: Line, platform: Line, center: number, photoOffset: number) {
  const first = platform.at(0), last = platform.at(platform.length)
  const entry = project(main, first.x, first.z).center
  const exit = project(main, last.x, last.z).center
  const extra = platform.length - (exit - entry)
  const at: Position = (s, side, up) => {
    if (s < entry) return main.at(s, side, up)
    if (s > entry + platform.length) return main.at(s - extra, side, up)
    return platform.at(s - entry, side, up)
  }
  const station = entry + center
  return { at, station, photo: station + photoOffset, length: main.length + extra, extra }
}

export type PassengerRoute = ReturnType<typeof passengerRoute>

function trackside(parts: Parts, line: Line, building: Building, height: Height,
                   { main, facing }: { main?: Line, facing?: Parts }) {
  const [x, z] = building.at
  const { center, distance, sign } = project(line, x, z)
  const half = main ? 78 : 21
  const near = main ? shoulder - 0.1 : 1.55
  const back = distance - building.depth / 2 + (main ? 0.9 : 1.8)
  const threshold = height(x, z) + (main ? 0.08 : 0.51)
  function yard(s: number, outer: Line) {
    const p = line.at(s)
    const gap = project(outer, p.x, p.z)
    return { far: gap.distance - near, y: outer.at(gap.center).y }
  }
  function level(s: number, side: number) {
    const p = line.at(s, side * sign)
    const ground = height(p.x, p.z)
    const rise = Math.min(1, (half - Math.abs(s - center)) / 6)
    let y
    if (main && side < 0) {
      const edge = yard(s, main)
      if (-side > edge.far) return p.setY(ground)
      const t = (-side - near) / (edge.far - near)
      y = lerp(p.y, edge.y, t) - 0.08 * Math.sin(t * Math.PI)
    } else {
      y = lerp(p.y + (main ? 0 : 0.74), threshold, (side - near) / (back - near))
    }
    return p.setY(lerp(ground, main ? Math.max(ground + 0.025, y) : y, rise))
  }
  for (let i = -half; i < half; i++) {
    const a = level(center + i, near), b = level(center + i + 1, near)
    if (main) {
      const s = center + i
      const left = yard(s, main), right = yard(s + 1, main)
      let from = level(s, -near), to = level(s + 1, -near)
      for (let j = 1; j <= 12; j++) {
        const nextFrom = level(s, -lerp(near, left.far, j / 12))
        const nextTo = level(s + 1, -lerp(near, right.far, j / 12))
        parts.face(from, to, nextTo, nextFrom, 0xbca685)
        from = nextFrom
        to = nextTo
      }
      parts.face(a, b, level(s + 1, back), level(s, back), 0xbca685)
      continue
    }
    const c = level(center + i + 1, back), d = level(center + i, back)
    parts.face(a, b, c, d, 0xb39a73)
    for (const [p, q] of [[a, b], [c, d]]) {
      const foot = (v: T.Vector3) => v.clone().setY(height(v.x, v.z) - 0.14)
      parts.face(p, q, foot(q), foot(p), 0x917c60)
    }
    parts.beam(a.clone().lerp(b, 0.016), b.clone().lerp(a, 0.016), 0.32, 0.09, limestone, 0.85 + (i % 4) * 0.035)
    if (facing) {
      for (let row = 0; row < 4; row++) {
        const drop = 0.15 + row * 0.22
        const block = (s: number) => {
          const point = level(center + s, near)
          point.y -= drop
          return point
        }
        const start = i + (row % 2) * 0.5
        facing.beam(block(start), block(start + 0.975), 0.27, 0.212, limestone, 0.72 + 0.09 * Math.sin(7 * i + row))
      }
    }
    if (i % 3 === 0 && Math.abs(i) < half - 5) {
      const post = level(center + i, near - 0.12)
      parts.beam(post, post.clone().setY(height(post.x, post.z) - 0.1), 0.17, 0.18, 0x604734)
    }
  }
  function surface(s: number, cross: number, ground: number) {
    const side = cross * sign
    if (Math.abs(s - center) > half || side > back) return ground
    if (main && side <= -near) return level(s, side).y
    if (side < near - 0.16) return ground
    return level(s, Math.max(near, side)).y
  }
  return { center, surface }
}

export function railway(scene: T.Scene, world: World, height: Height, groundMaterial: T.Material) {
  const parts = new Parts()
  const { scenery, railway: { station: stationId, photo: stationPhoto, lifted } } = world.config
  const vertices = new Map<string, Bed>()
  const { main, platform, turn, loop, goods, east } = world.tracks
  const lines = {
    main: alignment(main, world.crossings, height, vertices, scenery.trestle),
    platform: alignment(platform, [], height, vertices),
    turn: alignment(turn, [], height, vertices),
    loop: alignment(loop, [], height, vertices),
    goods: alignment(goods, [], height, vertices),
    east: alignment(east, [], height, vertices),
  }
  const stationBuilding = byId(world.buildings, stationId)
  const platformCenter = project(lines.platform, ...stationBuilding.at).center
  const start = lines.platform.at(platformCenter).y
  for (const [i, sample] of lines.platform.samples.entries()) {
    const along = lines.platform.cuts[i] - platformCenter
    if (along < 12 || along > 78) continue
    const t = T.MathUtils.smoothstep(along, 12, stationPhoto.along - 6)
    sample.bed.y = Math.max(sample.bed.y, lerp(start, stationPhoto.bed, t))
  }
  const routes = lifted ? [lines.main, lines.platform, lines.goods] : Object.values(lines)
  grade(routes)
  const fills = new T.Mesh(embankments(routes, height), groundMaterial)
  fills.castShadow = fills.receiveShadow = true
  scene.add(fills)
  const ramp = levelCrossings(scene, groundMaterial, parts, lines.main, world.roads, height)
  const station = trackside(parts, lines.platform, stationBuilding, height, { main: lines.main })
  const facing = world.era === '1930' ? new Parts() : undefined
  const loading = trackside(parts, lines.goods, byId(world.buildings, scenery.goodsShed), height, { facing })
  if (facing) {
    const blocks = facing.beamMesh()
    blocks.name = 'ground-detail'
    scene.add(blocks)
  }
  if (lifted) {
    const curb = (s: number) => {
      const p = lines.goods.at(loading.center + s, 10)
      return p.setY(height(p.x, p.z) + 0.05)
    }
    for (let i = -53; i < -27; i++) {
      if (i === -49 || (i > -36 && i < -32)) continue
      parts.beam(curb(i), curb(i + 0.96), 0.45, 0.34, limestone, 0.83 + 0.12 * Math.sin(i * 7))
    }
  }
  for (const line of routes) {
    const { at, cuts, length, bridges } = line
    for (const bridge of bridges) {
      if (bridge.id === scenery.trestle) trestle(parts, at, bridge, height)
      else viaduct(parts, at, bridge)
    }
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i]
      const bridge = bridges.find((c) => Math.abs((a + b) / 2 - c.offset) < c.length / 2)
      const half = bridge ? deckHalf : shoulder
      parts.face(at(a, -half), at(b, -half), at(b, half), at(a, half), 0x8b795e, 0.94 + (i % 5) / 50)
      for (const side of sides) {
        if (!lifted) {
          const rail = side * 0.56
          parts.beam(at(a, rail, 0.147), at(b, rail, 0.147), 0.07, 0.134, 0x51463d)
          parts.beam(at(a, rail, 0.21), at(b, rail, 0.21), 0.073, 0.022, 0x968977)
        }
        if (!bridge) continue
        const wood = bridge.id === scenery.trestle
        parts.beam(at(a, side * 1.04, -0.155), at(b, side * 1.04, -0.155), 2.08, 0.3, wood ? 0x836a51 : limestone)
        if (wood) parts.beam(at(a, side * 1.4, -0.54), at(b, side * 1.4, -0.54), 0.38, 0.6, 0x54483c)
      }
    }
    if (lifted) continue
    for (let s = 0.35; s < length; s += 0.74) {
      parts.beam(at(s, -1.02, 0.04), at(s, 1.02, 0.04), 0.21, 0.12, 0x644d36, 0.78 + (s % 1) * 0.36)
    }
  }
  parts.add(scene)
  function floor(x: number, z: number, currentFootHeight: number) {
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
        if (line === lines.main) y = Math.max(y, lerp(ground, p.y + 0.2, ramp(s, cross)))
        if (line === lines.platform) y = Math.max(y, station.surface(s, cross, ground))
        if (line === lines.goods) y = Math.max(y, loading.surface(s, cross, ground))
      }
    }
    return y
  }
  return { floor, main: lines.main, route: passengerRoute(lines.main, lines.platform, station.center, stationPhoto.along) }
}
