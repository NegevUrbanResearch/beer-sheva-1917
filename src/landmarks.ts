import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const plans = {
  mosque: { width: 20, depth: 15, build: mosque },
  residence: { width: 18, depth: 14, build: residence },
  palace: { width: 13, depth: 17, build: palace },
  station: { width: 24, depth: 10, build: station },
}

type Kind = keyof typeof plans

export function size(kind: Kind, width: number, depth: number): [number, number] {
  const plan = plans[kind]
  return [Math.min(plan.width, width), Math.min(plan.depth, depth)]
}

export function landmark(kind: Kind, width: number, depth: number): THREE.Group {
  const plan = plans[kind]
  const [w, d] = size(kind, width, depth)
  const model = new Masonry()
  plan.build(model)
  const group = new THREE.Group()
  group.name = kind
  group.scale.set(w / plan.width, 1, d / plan.depth)
  group.add(model.mesh())
  return group
}

const stone = 0xd8c3a1
const trim = 0xeddcbb
const base = 0xaf9473
const mortar = 0xbfa788
const recess = 0x937656
const glass = 0x2b3431
const wood = 0x694735
const iron = 0x453e32
const tile = 0xaa5639
const pi = Math.PI

class Masonry {
  private parts: THREE.BufferGeometry[] = []
  private frame = new THREE.Matrix4()

  faceOutward(x: number, z: number, yaw = 0) {
    this.frame.makeRotationY(yaw).setPosition(x, 0, z)
  }

  put(shape: THREE.BufferGeometry, color: number, x: number, y: number, z: number, shade = 1) {
    const geometry = shape.index ? shape.toNonIndexed() : shape
    geometry.translate(x, y, z).applyMatrix4(this.frame)
    geometry.deleteAttribute('uv')
    const count = geometry.getAttribute('position').count
    const paint = new THREE.Color(color).multiplyScalar(shade)
    const colors = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) paint.toArray(colors, i * 3)
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    this.parts.push(geometry)
  }

  mesh() {
    const mesh = new THREE.Mesh(
      mergeGeometries(this.parts),
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.95,
      }),
    )
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }

  box(color: number, x: number, bottom: number, z: number, w: number, h: number, d: number) {
    this.put(new THREE.BoxGeometry(w, h, d), color, x, bottom + h / 2, z)
  }

  round(color: number, bottom: number, h: number, r: number, top = r, sides = 16) {
    this.put(new THREE.CylinderGeometry(top, r, h, sides).rotateY(pi / sides), color, 0, bottom + h / 2, 0)
  }

  wall(width: number, bottom: number, height: number) {
    const rows = Math.ceil(height / 0.37)
    const step = height / rows
    const positions: number[] = []
    const colors: number[] = []
    const color = new THREE.Color()
    for (let row = 0; row < rows; row++) {
      let left = -width / 2
      const y = bottom + row * step + 0.007
      const top = y + step - 0.014
      for (let i = 0; left < width / 2; i++) {
        const variation = Math.sin(row * 13 + i * 39.45)
        const span = i === 0 && row % 2 ? 0.42 : 0.95 + variation * 0.17
        const w = width / 2 - left < span + 0.25 ? width / 2 - left : span
        const a = left + 0.008
        const b = left + w - 0.008
        positions.push(a, y, 0, b, y, 0, a, top, 0, a, top, 0, b, y, 0, b, top, 0)
        color.setHex(row ? stone : base).multiplyScalar(1 + variation * 0.065)
        for (let j = 0; j < 6; j++) colors.push(color.r, color.g, color.b)
        left += w
      }
    }
    const wall = new THREE.BufferGeometry()
    wall.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    wall.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    wall.computeVertexNormals()
    this.parts.push(wall.translate(0, 0, 0.014).applyMatrix4(this.frame))
  }

  block(x: number, z: number, w: number, d: number, bottom: number, top: number) {
    this.faceOutward(x, z)
    this.box(mortar, 0, bottom, 0, w, top - bottom, d)
    if (bottom < 0) this.box(base, 0, -1.2, 0, w + 0.14, 1.51, d + 0.14)
    for (const side of [-1, 1]) {
      this.faceOutward(x, z + (side * d) / 2, side > 0 ? 0 : pi)
      this.wall(w, Math.max(0, bottom), top - Math.max(0, bottom))
      this.faceOutward(x + (side * w) / 2, z, (side * pi) / 2)
      this.wall(d, Math.max(0, bottom), top - Math.max(0, bottom))
    }
    this.faceOutward(x, z)
    this.box(trim, 0, top - 0.24, 0, w + 0.27, 0.18, d + 0.27)
  }
}

function arch(radius: number, rise: number) {
  const curve = new THREE.Shape()
  curve.moveTo(-radius, 0)
  curve.bezierCurveTo(-radius, rise * 0.48, -radius * 0.6, rise * 0.8, 0, rise)
  curve.bezierCurveTo(radius * 0.6, rise * 0.8, radius, rise * 0.48, radius, 0)
  return curve
}

function solid(shape: THREE.Shape, depth: number) {
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 })
}

function opening(
  m: Masonry,
  x: number,
  floor: number,
  spring: number,
  radius: number,
  rise: number,
  fill: number,
  z = 0,
  border = 0.13,
) {
  const inset = arch(radius, rise)
  inset.lineTo(radius, floor - spring)
  inset.lineTo(-radius, floor - spring)
  m.put(new THREE.ShapeGeometry(inset, 6), fill, x, spring, z + 0.03)
  surround(m, x, floor, spring, radius, rise, z, border)
}

function surround(
  m: Masonry,
  x: number,
  floor: number,
  spring: number,
  radius: number,
  rise: number,
  z: number,
  border: number,
) {
  const band = arch(radius + border, rise + border)
  for (const p of arch(radius, rise).getPoints(6).reverse()) band.lineTo(p.x, p.y)
  m.put(solid(band, 0.13), trim, x, spring, z)
  for (const side of [-1, 1]) {
    const post = x + side * (radius + border / 2)
    m.box(stone, post, floor, z + 0.06, border, spring - floor, 0.12)
    m.box(trim, post, spring - 0.09, z + 0.09, border + 0.1, 0.1, 0.18)
  }
  m.box(trim, x, spring + rise - 0.04, z + 0.1, border * 1.4, border + 0.12, 0.16)
}

function windowBay(m: Masonry, x: number, bottom: number, width = 1.1, height = 1.85) {
  opening(m, x, bottom, bottom + height, width / 2, width * 0.43, glass)
  m.box(trim, x, bottom - 0.13, 0.1, width + 0.48, 0.14, 0.27)
  m.box(wood, x, bottom, 0.06, 0.07, height + width * 0.4, 0.07)
  for (const y of [bottom + height / 2, bottom + height]) m.box(wood, x, y, 0.07, width, 0.07, 0.07)
}

function door(m: Masonry, x: number, floor: number) {
  opening(m, x, floor, floor + 2.35, 0.79, 0.65, glass)
  for (const side of [-1, 1]) {
    const center = x + side * 0.39
    m.box(wood, center, floor, 0.055, 0.77, 2.33, 0.07)
    for (const y of [0.16, 1.23]) {
      m.box(iron, center, floor + y, 0.1, 0.56, 0.92, 0.03)
      m.box(wood, center, floor + y + 0.05, 0.12, 0.46, 0.82, 0.03)
    }
    m.box(base, x + side * 0.12, floor + 1.04, 0.15, 0.06, 0.19, 0.07)
  }
}

function arcade(m: Masonry, count: number, span: number, top: number) {
  const r = (span - 0.55) / 2
  const spring = top - r - 0.42
  for (let i = 0; i <= count; i++) {
    const x = (i - count / 2) * span
    m.box(stone, x, 0.3, 0, 0.55, top - 0.3, 0.6)
    m.box(trim, x, 0.3, 0, 0.77, 0.45, 0.82)
    m.box(trim, x, spring - 0.14, 0, 0.82, 0.2, 0.82)
    if (i === count) break
    const wall = arch(r, r)
    wall.lineTo(r, top - spring)
    wall.lineTo(-r, top - spring)
    m.put(solid(wall, 0.6), stone, x + span / 2, spring, -0.3)
    surround(m, x + span / 2, 0.75, spring, r, r, 0.29, 0.17)
  }
}

function eye(m: Masonry, x: number, y: number, radius: number, z = 0.05) {
  m.put(new THREE.CircleGeometry(radius, 20), glass, x, y, z)
  m.put(new THREE.TorusGeometry(radius, 0.077, 5, 20), trim, x, y, z + 0.04)
  for (let i = 0; i < 4; i++)
    m.put(new THREE.BoxGeometry(radius * 2, 0.04, 0.04).rotateZ((i * pi) / 4), base, x, y, z + 0.03)
}

function mosqueBay(m: Masonry, x: number) {
  opening(m, x, 1.1, 4.07, 1.8, 1.95, mortar, 0, 0.23)
  for (const side of [-1, 1]) {
    const center = x + 0.69 * side
    opening(m, center, 1.29, 3.85, 0.46, 0.7, glass, 0.045)
    for (const offset of [-0.22, 0, 0.22]) m.box(iron, center + offset, 1.29, 0.108, 0.032, 2.84, 0.032)
    for (let i = 1; i <= 5; i++) m.box(iron, center, 1.29 + i * 0.5, 0.11, 0.92, 0.037, 0.04)
  }
  eye(m, x, 5.04, 0.39, 0.082)
  m.box(trim, x, 1.08, 0.12, 3.65, 0.17, 0.32)
}

function mosque(m: Masonry) {
  m.block(-2.5, 0, 15, 15, -1.2, 6.85)
  m.block(7.5, -1.5, 5, 12, -1.2, 6.82)
  for (const side of [-1, 1]) {
    m.faceOutward(-2.5, side * 7.5, side === 1 ? 0 : pi)
    for (const x of [-4.85, 0, 4.85]) mosqueBay(m, x)
    m.faceOutward(side * 10, side === 1 ? -1.5 : 0, (side * pi) / 2)
    for (const x of [-3, 3]) mosqueBay(m, x)
  }
  m.faceOutward(7.5, -7.5, pi)
  mosqueBay(m, 0)
  m.faceOutward(7.5, 4.5)
  door(m, 0, 0.36)
  m.box(base, 0, -1.2, 1.5, 5, 1.56, 3)
  m.faceOutward(7.5, 7.15)
  arcade(m, 1, 4.12, 6.6)
  m.faceOutward(0, 0)
  m.box(stone, 0, 6.51, 0, 20.36, 0.38, 15.36)
  m.box(trim, 0, 6.87, 0, 20.55, 0.16, 15.55)
  for (const x of [-9.8, 4.87, 9.74]) {
    for (const z of [-7.27, 7.27]) {
      m.faceOutward(x, z)
      m.box(stone, 0, 0.24, 0, 0.68, 7.03, 0.68)
      m.box(trim, 0, 7.24, 0, 0.83, 0.17, 0.83)
      m.round(wood, 7.41, 0.33, 0.23, 0.025, 8)
    }
  }
  m.faceOutward(-2.5, 0)
  m.round(stone, 7, 1.94, 3.28, 3.28, 8)
  m.round(trim, 8.88, 0.24, 3.47, 3.47, 8)
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4
    m.faceOutward(-2.5 + Math.sin(a) * 3.03, Math.cos(a) * 3.03, a)
    opening(m, 0, 7.25, 8.13, 0.38, 0.46, glass)
    m.box(iron, 0, 7.25, 0.06, 0.06, 1.28, 0.05)
  }
  m.faceOutward(-2.5, 0)
  const profile = [
    new THREE.Vector2(3.02, 0),
    new THREE.Vector2(2.89, 0.48),
    new THREE.Vector2(2.51, 1.24),
    new THREE.Vector2(1.91, 2.11),
    new THREE.Vector2(1.2, 2.82),
    new THREE.Vector2(0.46, 3.22),
    new THREE.Vector2(0, 3.34),
  ]
  m.put(new THREE.LatheGeometry(profile, 36), 0xb8ae99, 0, 9.1, 0)
  m.round(iron, 12.37, 0.73, 0.095, 0.025)
  minaret(m, 5.9, -5.94)
}

function minaret(m: Masonry, x: number, z: number) {
  m.faceOutward(x, z)
  m.round(stone, 7, 9.72, 1.28, 1.14, 12)
  for (const y of [7.9, 12.16, 15.95]) m.round(trim, y, 0.17, 1.33, 1.33, 12)
  m.round(stone, 16.4, 0.69, 1.16, 1.64)
  m.round(trim, 17.06, 0.2, 1.69)
  m.round(stone, 17.2, 2.13, 0.86, 0.7)
  m.round(trim, 18.1, 0.11, 1.62)
  m.round(iron, 19.26, 2.4, 0.83, 0.055)
  m.round(base, 21.55, 0.6, 0.08, 0.02)
  for (let i = 0; i < 24; i++) {
    const a = (i * pi) / 12
    m.faceOutward(x + 1.49 * Math.sin(a), z + 1.49 * Math.cos(a), a)
    m.box(stone, 0, 17.24, 0, 0.14, 0.87, 0.14)
    if (i % 3 === 0) m.box(trim, 0, 18.18, 0, 0.2, 0.34, 0.2)
    if (i % 6 === 0) {
      m.box(glass, 0, 17.27, -0.67, 0.37, 1.4, 0.09)
      m.box(recess, 0, 14.35, -0.34, 0.17, 0.7, 0.06)
    }
  }
}

function gable(m: Masonry, width: number, length: number, eaves: number, rise: number) {
  const r = width / 2
  const crossSection = new THREE.Shape()
  crossSection.moveTo(-r, 0)
  crossSection.lineTo(0, rise)
  crossSection.lineTo(r, 0)
  m.put(solid(crossSection, length), stone, 0, eaves - 0.01, -length / 2)
  const pitch = Math.atan2(rise, r)
  for (const side of [-1, 1]) {
    const angle = -side * pitch
    const run = Math.hypot(rise, r)
    const roof = new THREE.BoxGeometry(run + 0.51, 0.18, length + 0.66)
    m.put(roof.rotateZ(angle), tile, side * (r / 2 + 0.16), eaves + rise / 2 - 0.05, 0)
    for (let i = 1; i <= 12; i++) {
      const t = i / 12
      const course = new THREE.BoxGeometry(0.07, 0.07, length + 0.62)
      m.put(course.rotateZ(angle), 0x93432d, side * r * t, eaves + rise * (1 - t) + 0.15, 0)
    }
    for (let i = 0; i < length; i++) {
      const beam = new THREE.BoxGeometry(0.7, 0.15, 0.12)
      m.put(beam.rotateZ(angle), wood, side * r, eaves - 0.18, i - length / 2 + 0.5)
    }
  }
  m.box(0xc3724d, 0, eaves + rise - 0.035, 0, 0.23, 0.22, length + 0.75)
}

function railing(m: Masonry, x: number, width: number) {
  m.box(trim, x, 4.91, 0, width, 0.16, 0.33)
  m.box(stone, x, 4.14, 0, width, 0.12, 0.3)
  const n = Math.ceil(width / 0.38)
  for (let i = 0; i <= n; i++) {
    const w = i % 4 === 0 ? 0.22 : 0.12
    m.box(stone, x + width * (i / n - 0.5), 4.26, 0, w, 0.65, w)
  }
}

function residence(m: Masonry) {
  m.block(0, -2.5, 18, 9, -1.2, 4.15)
  m.block(0, -3, 16, 8, 4.15, 8.05)
  m.faceOutward(0, -3, pi / 2)
  gable(m, 8, 16, 8.05, 2.46)
  m.block(0, 3.3, 6.55, 6.8, 4.15, 8.07)
  gable(m, 6.55, 6.8, 8.07, 2.6)
  m.faceOutward(0, 2)
  door(m, 0, 0.39)
  for (const side of [-1, 1]) {
    windowBay(m, side * 2.93, 1.03)
    windowBay(m, side * 6.68, 1.03)
  }
  m.faceOutward(0, 6.7)
  for (const x of [-1.9, 0, 1.9]) windowBay(m, x, 4.62, 1.35, 2.02)
  m.box(glass, 0, 8.55, 0.04, 0.37, 1.04, 0.13)
  m.faceOutward(0, 6.54)
  arcade(m, 4, 2.43, 4.12)
  m.box(base, 0, -1.2, -2.14, 10.6, 1.59, 5)
  m.box(trim, 0, 3.91, -2.14, 10.67, 0.24, 5)
  m.faceOutward(0, 6.84)
  railing(m, 0, 10.35)
  for (const side of [-1, 1]) {
    m.faceOutward(side * 5.16, 4.54, (side * pi) / 2)
    railing(m, 0, 4.55)
    m.faceOutward(side * 3.275, 3.3, (side * pi) / 2)
    door(m, -1 * side, 4.15)
    m.faceOutward(side * 9, -2.5, (side * pi) / 2)
    windowBay(m, 0, 1.03)
    m.faceOutward(side * 8, -3, (side * pi) / 2)
    windowBay(m, 0, 5.03)
    eye(m, 0, 8.91, 0.24)
    m.faceOutward(side * 5.93, 1)
    windowBay(m, 0, 5.03)
  }
  m.faceOutward(0, -7, pi)
  for (const x of [-6, -3, 0, 3, 6]) {
    windowBay(m, x, 1.03)
    windowBay(m, x, 5.03)
  }
}

function palace(m: Masonry) {
  m.block(0, -1.5, 13, 14, -1.2, 9.27)
  m.faceOutward(0, 5.5)
  door(m, 1.5, 0.36)
  windowBay(m, -4.76, 1.08)
  windowBay(m, -4.76, 5.71)
  m.block(1.5, 7, 10, 3, 4.37, 10.22)
  m.faceOutward(1.5, 8.17)
  arcade(m, 3, 3.1, 4.38)
  m.box(base, 0, -1.2, -1.17, 10.1, 1.56, 3)
  m.faceOutward(1.5, 8.5)
  for (const x of [-3.1, 0, 3.1]) {
    surround(m, x, 5.14, 7.66, 1.13, 1.14, 0, 0.13)
    windowBay(m, x, 5.36, 1.43, 1.84)
  }
  for (const x of [-4.65, -1.55, 1.55, 4.65]) {
    m.box(stone, x, 4.53, 0.13, 0.32, 5.39, 0.31)
    m.box(trim, x, 9.53, 0.18, 0.52, 0.19, 0.42)
  }
  m.box(trim, 0, 4.35, 0, 10.28, 0.19, 0.63)
  m.box(trim, 0, 9.57, 0, 10.28, 0.15, 0.58)
  m.put(new THREE.CircleGeometry(0.69, 16, 0, pi), stone, 0, 10.14, 0.04)
  m.box(wood, 0, 10.16, -0.27, 0.084, 5.5, 0.084)
  for (const side of [-1, 1]) {
    m.faceOutward(side * 6.5, -1.5, (side * pi) / 2)
    for (const x of [-4.9, -1.62, 1.62, 4.9]) {
      windowBay(m, x, 1.07)
      windowBay(m, x, 5.59, 1.23, 2.01)
    }
    m.box(trim, 0, 4.35, 0, 14.25, 0.19, 0.32)
  }
  m.faceOutward(0, -8.5, pi)
  for (const x of [-4.5, -1.5, 1.5, 4.5]) {
    windowBay(m, x, 1.07)
    windowBay(m, x, 5.59)
  }
  m.faceOutward(0, -1.5)
  m.put(
    new THREE.CylinderGeometry(1.1, 9.45, 2.43, 4).rotateY(pi / 4).scale(1, 1, 1.08),
    0x8d5943,
    0,
    10.46,
    0,
  )
}

function station(m: Masonry) {
  m.block(0, 0, 24, 10, -1.2, 7.83)
  m.faceOutward(0, 0, pi / 2)
  gable(m, 10, 24, 7.83, 2.39)
  for (const side of [-1, 1]) {
    m.faceOutward(side * 12, 0, (side * pi) / 2)
    eye(m, 0, 9.09, 0.28)
    m.box(trim, 0, 8.01, 0.05, 2.35, 0.55, 0.17)
    for (const x of [-2.5, 2.5]) windowBay(m, x, 1.04)
    eye(m, -1.71, 5.56, 0.35)
    m.faceOutward(0, side * 5, side === 1 ? 0 : pi)
    for (let i = -3; i <= 3; i++) {
      const x = i * 3.28
      if (i % 2 === 0) door(m, x, 0.32)
      else windowBay(m, x, 1.06)
      windowBay(m, x, 4.92)
    }
    m.box(trim, 0, 3.97, 0, 24.2, 0.21, 0.37)
    for (const corner of [-1, 1]) {
      for (let j = 1; j < 20; j++) {
        const w = j % 2 ? 0.58 : 0.85
        m.box(trim, corner * (12.05 - w / 2), j * 0.38, -0.23, w, 0.36, 0.68)
      }
    }
  }
}
