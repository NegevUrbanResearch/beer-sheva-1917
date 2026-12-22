import * as T from 'three'
import type { Height, Point, World } from './world'

type Crossing = World['crossings'][number]
type Position = (distance: number, side?: number, up?: number) => T.Vector3
const sides = [-1, 1]
const earth = 0xb1946f
const limestone = 0xd5bb90

function alignment(points: Point[], bridges: Crossing[], height: Height) {
  const distances = [0]
  for (const [i, [x, z]] of points.entries()) {
    if (i) distances.push(distances[i - 1] + Math.hypot(x - points[i - 1][0], z - points[i - 1][1]))
  }
  const sections = points.slice(1).map(([x, z], i) => {
    const [x0, z0] = points[i]
    const length = distances[i + 1] - distances[i]
    return { x0, z0, dx: (x - x0) / length, dz: (z - z0) / length, start: distances[i], length }
  })
  function section(s: number) {
    return sections.find((r) => s <= r.start + r.length) ?? sections[sections.length - 1]
  }
  const levels = bridges.map((b) => ({
    start: b.offset - b.length / 2,
    end: b.offset + b.length / 2,
    level: b.id === 'north' ? 9.6 : 4.6,
  }))
  const at: Position = (s, side = 0, up = 0) => {
    const r = section(s)
    const x = r.x0 + r.dx * (s - r.start),
      z = r.z0 + r.dz * (s - r.start)
    let y = height(x, z) + 0.24
    for (const { start, end, level } of levels) {
      y = Math.max(y, level - Math.max(0, start - s, s - end) * 0.018)
    }
    return new T.Vector3(x - side * r.dz, y + up, z + side * r.dx)
  }
  const cuts = [...distances, ...levels.flatMap((b) => [b.start, b.end])].sort((a, b) => a - b)
  return { cuts, sections, at, levels, length: distances[distances.length - 1] }
}

class Parts {
  private positions: number[] = []
  private colors: number[] = []
  private beams: T.Matrix4[] = []
  private tints: T.Color[] = []

  face(a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3, color: number, shade = 1) {
    const tint = new T.Color(color).multiplyScalar(shade)
    for (const p of [a, b, c, a, c, d]) {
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
    const solid = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
    solid.castShadow = solid.receiveShadow = mesh.castShadow = mesh.receiveShadow = true
    scene.add(solid, mesh)
  }
}

function viaduct(parts: Parts, at: Position, bridge: Crossing) {
  const start = bridge.offset - bridge.length / 2
  const pitch = bridge.length / bridge.spans,
    radius = pitch / 2 - 1.1
  const spring = -radius - 1.47
  const half = 2.08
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
      parts.beam(at(a, sign * 1.94, -0.09), at(b, sign * 1.94, -0.09), 0.3, 0.28, limestone)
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
    const p = at(s),
      low = Math.min(-1.4, height(p.x, p.z) - p.y - 0.75)
    parts.beam(at(s, -2, -0.94), at(s, 2, -0.94), 2.12, 0.31, 0x76583e)
    for (const sign of sides) {
      for (const side of sides) {
        const top = at(s + sign * 0.84, side * 1.41, -0.96)
        parts.beam(top, at(s + sign * 0.84, side * 1.41, low), 0.28, 0.28, 0x564538)
        parts.beam(top, at(s - sign * 0.84, side * 1.41, low), 0.14, 0.14, 0x957253)
        parts.beam(top, at(s + sign * 0.84, -side * 1.41, low), 0.13, 0.13, 0x775b40)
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
export function railway(scene: T.Scene, world: World, height: Height) {
  const parts = new Parts()
  const lines = Object.entries(world.tracks).map(([name, points]) => {
    const bridges = name === 'main' ? world.crossings : []
    const line = alignment(points, bridges, height)
    const { at, cuts, length } = line
    for (const bridge of bridges) {
      if (bridge.id === 'north') trestle(parts, at, bridge, height)
      else viaduct(parts, at, bridge)
    }

    for (let i = 1; i < cuts.length; i++) {
      const start = cuts[i - 1],
        end = cuts[i]
      const bridge = bridges.find((b) => Math.abs((start + end) / 2 - b.offset) < b.length / 2)
      const steps = Math.ceil((end - start) / 2.5)
      for (let k = 0; k < steps; k++) {
        const a = start + ((end - start) * k) / steps,
          b = start + ((end - start) * (k + 1)) / steps
        const half = bridge ? 2.08 : 1.42
        parts.face(
          at(a, -half),
          at(b, -half),
          at(b, half),
          at(a, half),
          0x8b795e,
          0.91 + ((k * 17) % 11) / 68,
        )
        for (const side of sides) {
          const rail = side * 0.56
          parts.beam(at(a, rail, 0.147), at(b, rail, 0.147), 0.07, 0.134, 0x51463d)
          parts.beam(at(a, rail, 0.21), at(b, rail, 0.21), 0.073, 0.022, 0x968977)
          if (bridge) {
            const wood = bridge.id === 'north'
            parts.beam(
              at(a, side * 1.04, -0.16),
              at(b, side * 1.04, -0.16),
              2.08,
              0.3,
              wood ? 0x836a51 : limestone,
            )
            if (wood) parts.beam(at(a, side * 1.4, -0.54), at(b, side * 1.4, -0.54), 0.38, 0.6, 0x54483c)
          } else {
            function toe(s: number) {
              const p = at(s)
              const q = at(s, side * (half + 0.55 + 1.35 * (p.y - height(p.x, p.z))))
              return q.setY(height(q.x, q.z) - 0.16)
            }
            parts.face(
              at(a, side * half),
              at(b, side * half),
              toe(b),
              toe(a),
              earth,
              0.96 + (k % 4) * 0.018,
            )
            if (k === 0 && line.levels.some((c) => a === c.end)) {
              parts.face(at(a, side * half), toe(a), at(a, 0, -12), at(a), earth)
            }
            if (k === steps - 1 && line.levels.some((c) => end === c.start)) {
              parts.face(at(b, side * half), toe(b), at(b, 0, -12), at(b), earth)
            }
          }
        }
      }
    }
    for (let s = 0.35; s < length; s += 0.74) {
      parts.beam(at(s, -1.02, 0.04), at(s, 1.02, 0.04), 0.21, 0.12, 0x644d36, 0.78 + (s % 1) * 0.36)
    }
    return line
  })
  parts.add(scene)
  return (x: number, z: number, currentFootHeight: number) => {
    const ground = height(x, z)
    let y = ground
    for (const { at, sections, levels } of lines) {
      for (const r of sections) {
        const along = (x - r.x0) * r.dx + (z - r.z0) * r.dz
        const side = Math.abs((x - r.x0) * r.dz - (z - r.z0) * r.dx)
        if (along < -0.5 || along > r.length + 0.5 || side > 18) continue
        const s = r.start + Math.max(0, Math.min(along, r.length))
        const p = at(s)
        const deck = levels.some((b) => s >= b.start && s <= b.end)
        if (deck) {
          if (side <= 2.08 && currentFootHeight >= p.y - 0.46) y = Math.max(y, p.y + 0.1)
        } else {
          const slope = 0.55 + 1.35 * (p.y - height(p.x, p.z))
          const t = Math.max(0, (side - 1.42) / slope)
          if (t <= 1) y = Math.max(y, T.MathUtils.lerp(p.y + 0.1, ground, t))
        }
      }
    }
    return y
  }
}
