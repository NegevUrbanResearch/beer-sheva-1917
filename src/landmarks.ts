import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { windowGlass } from './lighting'
import { noise, reliefNormal } from './relief'
import { random } from './world'

const plans = {
  mosque: { width: 20, depth: 15, build: mosque },
  residence: { width: 10.6, depth: 14.2, build: residence },
  palace: { width: 18, depth: 21, build: palace },
  gabled: { width: 18, depth: 14, build: gabledHouse },
  station: { width: 24, depth: 10, build: station },
  railwayHouse: { width: 24, depth: 9, build: railwayHouse },
  waterTower: { width: 11.8, depth: 5.9, build: waterTower },
}

type Kind = keyof typeof plans

export function size(kind: Kind, width: number, depth: number): [number, number] {
  const plan = plans[kind]
  return [Math.min(plan.width, width), Math.min(plan.depth, depth)]
}

export function landmark(kind: Kind, width: number, depth: number, ottomanFlag = true): THREE.Group {
  const plan = plans[kind]
  const [w, d] = size(kind, width, depth)
  const model = new Masonry()
  plan.build(model, ottomanFlag)
  const group = new THREE.Group()
  group.name = kind
  group.scale.set(w / plan.width, 1, d / plan.depth)
  const mesh = model.mesh(kind === 'mosque' ? 0.34 : undefined)
  if (kind === 'palace') mesh.scale.set(plan.width / 17, 12.2 / 11.5, plan.depth / 17)
  group.add(mesh)
  return group
}

const stone = 0xd8c3a1
const trim = 0xeddcbb
const base = 0xaf9473
const ashlar = 0xd6c3a3
const glass = 0x2b3431
const wood = 0x694735
const iron = 0x453e32
const tile = 0x97583e
const pi = Math.PI

export function stoneMaterial() {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93 })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      `
      attribute float _coursed;
      varying vec4 face;
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec2 wall = vec2(dot(position.xz, vec2(normal.z, -normal.x)), position.y);
      face = vec4(abs(normal.y) > 0.7 ? position.xz : wall, position.y, _coursed);
    `,
      )
    shader.fragmentShader =
      'varying vec4 face;\n' + noise +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 p = face.xy;
      float pixel = length(fwidth(p));
      float grainFine = grain(p * 92.) * (1. - smoothstep(.002,.025,pixel));
      float grainMid = grain(p * 13.) * (1. - smoothstep(.025,.13,pixel));
      float streak = grain(p * vec2(2.7, .58));
      float patina = .21 * streak + .25 * grainMid + .31 * grainFine;
      float dust = 1. - smoothstep(.1, 1.85, face.z + streak * .7);
      diffuseColor.rgb *= 1. + patina - vec3(.27,.32,.38) * dust;
      vec2 blockUV = p * vec2(1.27, 3.14) + grainMid * .043;
      vec2 aa = max(fwidth(blockUV) * .55, vec2(.003));
      blockUV.x += seed(vec2(floor(blockUV.y), 4.));
      vec2 edge = min(fract(blockUV), 1. - fract(blockUV));
      vec2 gap = vec2(.012,.028);
      vec2 slab = smoothstep(gap - aa, gap + aa, edge);
      float joints = (1. - slab.x * slab.y) * (1. - smoothstep(.04,.21,pixel));
      float tint = (seed(floor(blockUV)) - .5) * (1. - smoothstep(.14,.52,pixel));
      diffuseColor.rgb *= 1. + face.w * (vec3(.28,.32,.38) * tint - .53 * joints);
      float relief = face.w * (.012 * grainMid + .0025 * grainFine - .011 * joints);
    `,
      )
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', reliefNormal)
  }
  return material
}

class Masonry {
  private parts: THREE.BufferGeometry[] = []
  private panes: THREE.BufferGeometry[] = []
  private frame = new THREE.Matrix4()

  faceOutward(x: number, z: number, yaw = 0) {
    this.frame.makeRotationY(yaw).setPosition(x, 0, z)
  }

  put(shape: THREE.BufferGeometry, color: number, x: number, y: number, z: number, shade = 1) {
    const geometry = shape.index ? shape.toNonIndexed() : shape
    if (color === ashlar && shape instanceof THREE.CylinderGeometry) geometry.computeVertexNormals()
    geometry.translate(x, y, z).applyMatrix4(this.frame)
    geometry.deleteAttribute('uv')
    const count = geometry.getAttribute('position').count
    const paint = new THREE.Color(color).multiplyScalar(shade)
    const colors = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) paint.toArray(colors, i * 3)
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    if (color === glass) {
      const center = new THREE.Vector3(x, y, z).applyMatrix4(this.frame)
      const centers = new Float32Array(count * 3)
      for (let i = 0; i < count; i++) center.toArray(centers, i * 3)
      geometry.setAttribute('paneCenter', new THREE.BufferAttribute(centers, 3))
      this.panes.push(geometry)
      return
    }
    geometry.setAttribute(
      '_coursed',
      new THREE.BufferAttribute(new Float32Array(count).fill(color === ashlar ? 1 : 0), 1),
    )
    this.parts.push(geometry)
  }

  mesh(uniformWindowGlow?: number) {
    const mesh = new THREE.Mesh(mergeGeometries(this.parts), stoneMaterial())
    mesh.castShadow = mesh.receiveShadow = true
    if (this.panes.length) {
      const material = windowGlass(uniformWindowGlow)
      material.vertexColors = true
      const panes = new THREE.Mesh(mergeGeometries(this.panes), material)
      panes.castShadow = panes.receiveShadow = true
      mesh.add(panes)
    }
    return mesh
  }

  box(color: number, x: number, bottom: number, z: number, w: number, h: number, d: number) {
    this.put(new THREE.BoxGeometry(w, h, d), color, x, bottom + h / 2, z)
  }

  round(color: number, bottom: number, h: number, r: number, top = r, sides = 16) {
    this.put(new THREE.CylinderGeometry(top, r, h, sides).rotateY(pi / sides), color, 0, bottom + h / 2, 0)
  }

  block(x: number, z: number, w: number, d: number, bottom: number, top: number) {
    this.faceOutward(x, z)
    this.box(ashlar, 0, bottom, 0, w, top - bottom, d)
    if (bottom < 0) this.box(base, 0, -1.2, 0, w + 0.14, 1.51, d + 0.14)
    this.box(trim, 0, top - 0.24, 0, w + 0.27, 0.18, d + 0.27)
  }
}

function arch(radius: number, rise: number, style: 'pointed' | 'round' = 'pointed') {
  const curve = new THREE.Shape()
  curve.moveTo(-radius, 0)
  if (style === 'round') {
    curve.bezierCurveTo(-radius, rise * 0.5523, -radius * 0.5523, rise, 0, rise)
    curve.bezierCurveTo(radius * 0.5523, rise, radius, rise * 0.5523, radius, 0)
    return curve
  }
  curve.bezierCurveTo(-radius, rise * 0.48, -radius * 0.6, rise * 0.8, 0, rise)
  curve.bezierCurveTo(radius * 0.6, rise * 0.8, radius, rise * 0.48, radius, 0)
  return curve
}

function solid(shape: THREE.Shape, depth: number) {
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 })
}

function voussoirs(
  m: Masonry,
  x: number,
  spring: number,
  z: number,
  radius: number,
  rise: number,
  border: number,
  style: 'pointed' | 'round' = 'pointed',
  depth = 0.1,
) {
  const segments = radius > 1 ? 9 : 5
  const inner = arch(radius, rise, style).getPoints(segments)
  const outer = arch(radius + border, rise + border, style).getPoints(segments)
  for (let i = 1; i < inner.length; i++) {
    const a = inner[i - 1],
      b = inner[i],
      c = outer[i],
      d = outer[i - 1]
    const wedge = new THREE.Shape([
      a.clone().lerp(b, 0.025),
      b.clone().lerp(a, 0.025),
      c.clone().lerp(d, 0.025),
      d.clone().lerp(c, 0.025),
    ])
    m.put(solid(wedge, depth), trim, x, spring, z, 0.91 + 0.09 * Math.sin(i * 4.4))
  }
  m.box(trim, x, spring + rise - 0.05, z + depth - 0.05, border * 1.1, border + 0.11, 0.2)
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
  inset = 0,
) {
  const band = arch(radius + border, rise + border)
  for (const p of arch(radius, rise).getPoints(6).reverse()) band.lineTo(p.x, p.y)
  m.put(solid(band, 0.07 - inset), base, x, spring, z + inset)
  voussoirs(m, x, spring, z + 0.07, radius, rise, border)
  for (const side of [-1, 1]) {
    const post = x + side * (radius + border / 2)
    m.box(ashlar, post, floor, z + (0.15 + inset) / 2, border, spring - floor, 0.15 - inset)
    m.box(trim, post - side * border * 0.35, floor, z + 0.16, 0.038, spring - floor - 0.09, 0.05)
    m.box(trim, post, spring - 0.09, z + 0.09, border + 0.1, 0.1, 0.18)
  }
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

function arcade(
  m: Masonry,
  count: number,
  span: number,
  top: number,
  style: 'pointed' | 'round' = 'pointed',
  endPiers = true,
) {
  const r = (span - 0.55) / 2
  const rise = style === 'round' ? r : r * 1.14
  const spring = top - rise - 0.39
  for (let i = 0; i <= count; i++) {
    const x = (i - count / 2) * span
    if (endPiers || (i > 0 && i < count)) {
      m.box(ashlar, x, 0.3, 0, 0.55, top - 0.3, 0.55)
      m.box(base, x, 0.3, 0, 0.75, 0.33, 0.75)
      m.box(trim, x, 0.63, 0, 0.68, 0.13, 0.68)
      m.box(trim, x, spring - 0.23, 0, 0.64, 0.105, 0.64)
      m.box(trim, x, spring - 0.125, 0, 0.78, 0.16, 0.78)
    }
    if (i === count) break
    const wall = arch(r, rise, style)
    wall.lineTo(r, top - spring)
    wall.lineTo(-r, top - spring)
    m.put(solid(wall, 0.55), ashlar, x + span / 2, spring, -0.275)
    voussoirs(m, x + span / 2, spring, 0.275, r, rise, 0.2, style, 0.12)
  }
}

function eye(m: Masonry, x: number, y: number, radius: number, z = 0.05) {
  m.put(new THREE.CircleGeometry(radius, 20), glass, x, y, z)
  m.put(new THREE.TorusGeometry(radius, 0.077, 5, 20), trim, x, y, z + 0.04)
  for (let i = 0; i < 4; i++)
    m.put(new THREE.BoxGeometry(radius * 2, 0.04, 0.04).rotateZ((i * pi) / 4), base, x, y, z + 0.03)
}

function mosqueBay(m: Masonry, x: number, span = 4.85, lower: 'grille' | 'blind' = 'grille') {
  const niche = arch(1.74, 2.02)
  niche.lineTo(1.74, -2.94)
  niche.lineTo(-1.74, -2.94)
  const front = new THREE.Shape()
  front.moveTo(-span / 2, 0.31)
  front.lineTo(span / 2, 0.31)
  front.lineTo(span / 2, 6.53)
  front.lineTo(-span / 2, 6.53)
  front.holes.push(new THREE.Path(niche.getPoints(6).map((p) => new THREE.Vector2(p.x, p.y + 4.12))))
  m.put(solid(front, 0.45), ashlar, x, 0, -0.01)
  surround(m, x, 1.18, 4.12, 1.74, 2.02, 0.42, 0.2, 0.02)

  const panel = new THREE.Shape()
  panel.moveTo(-1.83, 1.1)
  panel.lineTo(1.83, 1.1)
  panel.lineTo(1.83, 6.21)
  panel.lineTo(-1.83, 6.21)
  const eyelet = new THREE.Path()
  eyelet.absarc(0, 5.18, 0.43, 0, 2 * pi)
  panel.holes.push(eyelet)
  m.put(new THREE.CircleGeometry(0.46, 24), glass, x, 5.18, 0.02)
  m.put(new THREE.TorusGeometry(0.47, 0.06, 5, 24), trim, x, 5.18, 0.25)
  for (let i = 0; i < 4; i++)
    m.put(new THREE.BoxGeometry(0.85, 0.026, 0.03).rotateZ((i * pi) / 4), iron, x, 5.18, 0.085)

  for (const side of [-1, 1]) {
    const center = x + 0.69 * side
    const light = arch(0.44, 0.59)
    light.lineTo(0.44, -2.51)
    light.lineTo(-0.44, -2.51)
    const points = light.getPoints(6)
    panel.holes.push(new THREE.Path(points.map((p) => new THREE.Vector2(p.x + 0.69 * side, p.y + 4.03))))
    m.put(new THREE.ShapeGeometry(light, 6), glass, center, 4.03, 0.073)
    const band = arch(0.56, 0.71)
    for (const p of arch(0.44, 0.59).getPoints(6).reverse()) band.lineTo(p.x, p.y)
    m.put(solid(band, 0.064), trim, center, 4.03, 0.231)
    for (const post of [center - 0.5, center + 0.5]) {
      m.box(stone, post, 1.52, 0.2655, 0.12, 2.51, 0.069)
      m.box(trim, post, 3.93, 0.27, 0.19, 0.1, 0.14)
    }
    for (const offset of [-0.22, 0, 0.22]) {
      m.box(iron, center + offset, 3.57, 0.1, 0.033, offset ? 0.89 : 1.05, 0.033)
    }
    if (lower === 'blind') {
      m.box(ashlar, center, 1.52, 0.12, 0.89, 1.98, 0.16)
      m.box(trim, center, 3.46, 0.19, 0.92, 0.09, 0.11)
    } else {
      m.box(wood, center, 3.48, 0.11, 0.9, 0.09, 0.13)
      for (const offset of [-0.22, 0, 0.22])
        m.box(iron, center + offset, 1.52, 0.1, 0.033, 1.96, 0.033)
      for (let i = 1; i <= 5; i++) m.box(iron, center, 1.52 + i * 0.32, 0.11, 0.88, 0.033, 0.04)
    }
  }
  m.put(solid(panel, 0.25), ashlar, x, 0, -0.019, 0.8)
  m.box(trim, x, 1.37, 0.34, 3.49, 0.15, 0.57)
  m.box(base, x, 1.25, 0.3, 3.48, 0.12, 0.49)
  m.box(trim, x, 1.12, 0.29, span, 0.13, 0.61)
}

function mosqueEntrance(m: Masonry) {
  m.faceOutward(7.5, 6.55)
  m.box(ashlar, 0, 0.31, -0.26, 5, 6.12, 0.52)
  m.box(stone, 0, 0.31, 0.51, 4.99, 0.08, 1.08)
  m.box(base, 0, -0.6, 1.64, 3.08, 0.79, 0.78)
  m.box(trim, 0, 0.19, 1.42, 2.99, 0.15, 0.79)

  m.box(0x292420, 0, 0.39, 0.033, 2.23, 3.53, 0.05)
  const marble = 0xe4decc
  for (const side of [-1, 1]) {
    const center = side * 0.54
    for (let i = -2; i <= 2; i++)
      m.box(wood, center + 0.21 * i, 0.41, 0.09, 0.2, 3.44, 0.07)
    for (const offset of [-0.43, 0.43]) m.box(wood, center + offset, 0.41, 0.15, 0.14, 3.45, 0.08)
    for (const y of [0.46, 2.53, 3.63]) m.box(wood, center, y, 0.14, 1.04, 0.17, 0.073)
    for (const y of [0.53, 3.66]) m.box(iron, side * 0.82, y, 0.2, 0.54, 0.077, 0.04)
    m.put(new THREE.TorusGeometry(0.078, 0.016, 4, 12), iron, side * 0.23, 2.6, 0.22)
    m.box(ashlar, side * 1.44, 0.39, 0.18, 0.64, 3.5, 0.39)
    m.box(trim, side * 1.23, 0.39, 0.36, 0.21, 3.5, 0.13)
    m.box(base, side * 1.44, 0.39, 0.25, 0.74, 0.46, 0.53)
  }
  m.box(iron, 0.54, 0.61, 0.16, 0.79, 1.9, 0.13)
  for (let i = -2; i <= 2; i++) m.box(0x815a3c, 0.54 + 0.146 * i, 0.63, 0.24, 0.138, 1.84, 0.05)
  for (const y of [0.8, 2.21]) m.box(iron, 0.74, y, 0.28, 0.38, 0.065, 0.04)
  m.put(new THREE.TorusGeometry(0.065, 0.014, 4, 12), iron, 0.29, 1.52, 0.3)
  m.box(base, 0, 3.85, 0.23, 3.59, 0.15, 0.55)
  m.box(trim, 0, 4, 0.25, 3.6, 0.2, 0.57)
  m.put(solid(arch(1.64, 1.69), 0.23), stone, 0, 4.2, -0.02, 0.84)
  m.box(base, 0, 4.55, 0.23, 1.4, 0.49, 0.1)
  m.box(stone, 0, 4.62, 0.28, 1.26, 0.35, 0.04)

  m.faceOutward(7.5, 7.54)
  const portal = arch(1.64, 1.95)
  portal.lineTo(1.64, 2.46)
  portal.lineTo(-1.64, 2.46)
  m.put(solid(portal, 1.32), ashlar, 0, 4.05, -1.03)
  surround(m, 0, 0.39, 4.05, 1.64, 1.95, 0.28, 0.29, 0.01)
  for (const side of [-1, 1]) {
    m.box(ashlar, side * 1.97, 0.39, -0.37, 0.66, 6.1, 1.32)
    m.box(stone, side * 1.85, -0.41, 0.25, 0.78, 0.8, 0.93)
    m.box(base, side * 1.85, 0.39, 0.25, 0.72, 0.54, 0.86)
    for (const offset of [1.67, 2.01]) {
      const column = side * offset
      m.put(new THREE.CylinderGeometry(0.124, 0.148, 2.56, 12), marble, column, 2.37, 0.49)
      m.put(new THREE.CylinderGeometry(0.15, 0.177, 0.16, 12), marble, column, 1.01, 0.49)
      m.put(new THREE.CylinderGeometry(0.184, 0.13, 0.19, 12), marble, column, 3.745, 0.49)
    }
    m.box(trim, side * 1.84, 3.84, 0.44, 0.79, 0.17, 0.53)
  }
}

function mosquePortico(m: Masonry) {
  m.faceOutward(7.5, -5.94)
  m.box(ashlar, 0, 0.31, 0, 5, 6.12, 3.12)
  m.faceOutward(5, 0.84, pi / 2)
  door(m, 0, 0.34)
  for (const x of [-3.35, 3.35]) windowBay(m, x, 1.15, 1.17, 2.23)
  m.box(stone, 0, 0.31, 2.48, 10.48, 0.06, 5.04)
  m.box(base, 0, -0.54, 5.61, 4.58, 0.72, 1.05)
  m.box(trim, 0, 0.18, 5.4, 4.25, 0.17, 0.85)
  m.faceOutward(9.58, 0.84, pi / 2)
  arcade(m, 4, 2.57, 6.43)
  m.faceOutward(7.5, 6.03, pi)
  m.box(0x292420, 0, 0.37, 0.03, 2.23, 3.53, 0.05)
  for (const side of [-1, 1]) {
    const x = side * 0.54
    m.box(wood, x, 0.39, 0.09, 1.05, 3.46, 0.1)
    for (const y of [0.54, 2.51, 3.63]) m.box(iron, x, y, 0.15, 1.01, 0.1, 0.04)
    m.box(trim, side * 1.23, 0.37, 0.08, 0.21, 3.52, 0.22)
  }
  m.box(trim, 0, 3.89, 0.09, 2.94, 0.24, 0.28)
}

function mosque(m: Masonry) {
  m.faceOutward(0, 0)
  m.box(ashlar, -2.5, -1.2, 0, 15, 7.76, 15)
  m.box(base, 0, -1.2, 0, 21.05, 1.52, 16.05)
  for (const side of [-1, 1]) {
    m.faceOutward(-2.5, side * 7.5, side === 1 ? 0 : pi)
    for (const x of [-4.85, 4.85]) mosqueBay(m, x)
    mosqueBay(m, 0, 4.85, side === 1 ? 'blind' : 'grille')
    for (const x of [-2.425, 2.425]) {
      m.box(ashlar, x, 0.31, 0.34, 0.44, 6.13, 0.58)
      m.box(base, x, 0.31, 0.33, 0.61, 0.78, 0.61)
      m.box(trim, x, 6.17, 0.34, 0.71, 0.25, 0.66)
    }
  }
  m.faceOutward(-10, 0, -pi / 2)
  for (const x of [-3.75, 3.75]) mosqueBay(m, x, 7.5)
  mosquePortico(m)
  m.faceOutward(7.5, -7.5, pi)
  mosqueBay(m, 0)
  mosqueEntrance(m)
  m.faceOutward(0, 0)
  m.box(base, 0, 6.42, 0, 21.22, 0.15, 16.22)
  m.box(trim, 0, 6.57, 0, 21.45, 0.12, 16.45)
  m.box(stone, 0, 6.69, 0, 20.94, 0.2, 15.94)
  m.box(trim, 0, 6.89, 0, 21.23, 0.14, 16.23)
  for (const x of [-10.04, 4.92, 9.98]) {
    for (const z of [-7.52, 7.52]) {
      m.faceOutward(x, z)
      m.box(ashlar, 0, 0.24, 0, 1.07, 7.03, 1.09)
      m.box(trim, 0, 0.32, 0, 1.16, 0.25, 1.18)
      m.box(trim, 0, 3.95, 0, 1.22, 0.14, 1.24)
      m.box(trim, 0, 6.19, 0, 1.24, 0.22, 1.26)
      m.box(trim, 0, 7.24, 0, 1.19, 0.17, 1.19)
      m.round(base, 7.41, 0.2, 0.36, 0.17, 8)
      m.put(new THREE.SphereGeometry(0.15, 10, 6), stone, 0, 7.65, 0)
    }
  }
  const domeX = -2.5
  m.faceOutward(domeX, 0)
  m.round(ashlar, 7, 1.75, 2.94, 2.94, 8)
  m.round(trim, 7, 0.19, 3.19, 3.06, 8)
  m.round(base, 8.69, 0.14, 2.97, 3.06, 8)
  m.round(trim, 8.83, 0.17, 3.14, 3.14, 8)
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4
    m.faceOutward(domeX + Math.sin(a) * 2.72, Math.cos(a) * 2.72, a)
    opening(m, 0, 7.25, 8.13, 0.42, 0.46, glass)
    m.box(iron, 0, 7.25, 0.06, 0.06, 1.28, 0.05)
    for (const y of [7.58, 7.97]) m.box(iron, 0, y, 0.08, 0.84, 0.046, 0.052)
    m.box(trim, 0, 7.19, 0.09, 1.28, 0.1, 0.26)
    m.box(ashlar, 1.1, 7.16, -0.05, 0.23, 1.6, 0.22)
    m.box(stone, 1.13, 9, -0.02, 0.27, 0.22, 0.26)
  }
  m.faceOutward(domeX, 0)
  const profile = [
    new THREE.Vector2(2.53, 0),
    new THREE.Vector2(2.39, 0.46),
    new THREE.Vector2(2.01, 1.18),
    new THREE.Vector2(1.48, 1.91),
    new THREE.Vector2(0.93, 2.48),
    new THREE.Vector2(0.43, 2.81),
    new THREE.Vector2(0, 2.94),
  ]
  m.put(new THREE.LatheGeometry(profile, 48), 0xada897, 0, 8.98, 0)
  m.round(base, 9, 0.1, 2.62, 2.57, 48)
  m.round(iron, 11.87, 0.63, 0.095, 0.025)
  m.put(new THREE.SphereGeometry(0.115, 10, 8), base, 0, 12.13, 0)
  minaret(m, 7.43, -5.94)
}

function minaret(m: Masonry, x: number, z: number) {
  m.faceOutward(x, z)
  m.round(ashlar, 7, 9.49, 1.38, 1.27, 12)
  for (const y of [8.13, 12.81, 15.95]) {
    const radius = 1.45 - (y - 7.9) * 0.012
    m.round(base, y - 0.09, 0.11, radius - 0.05, radius - 0.012, 12)
    m.round(trim, y, 0.14, radius, radius, 12)
  }
  m.round(stone, 16.4, 0.69, 1.28, 1.6)
  m.round(trim, 17.06, 0.2, 1.66)
  m.round(ashlar, 17.2, 2.13, 0.94, 0.9)
  m.round(trim, 19.12, 0.17, 0.93, 0.99)
  m.round(0x898477, 19.26, 2.6, 0.97, 0.055)
  m.round(base, 21.81, 0.6, 0.08, 0.02)
  m.put(new THREE.SphereGeometry(0.12, 10, 8), base, 0, 21.86, 0)
  for (const y of [17.4, 17.98, 18.14]) {
    const rail = new THREE.TorusGeometry(1.49, y === 18.14 ? 0.062 : 0.033, 5, 32)
    m.put(rail.rotateX(pi / 2), iron, 0, y, 0)
  }
  for (let i = 0; i < 32; i++) {
    const a = (i * pi) / 16
    m.faceOutward(x + 1.49 * Math.sin(a), z + 1.49 * Math.cos(a), a)
    if (i % 4 === 0) {
      m.box(stone, 0, 17.24, 0, 0.22, 0.97, 0.22)
      m.box(trim, 0, 18.21, 0, 0.28, 0.12, 0.28)
      m.round(stone, 18.33, 0.23, 0.13, 0.04, 8)
    } else m.box(iron, 0, 17.24, 0, 0.045, 0.87, 0.045)
    if (i % 2 === 0) {
      m.put(new THREE.CylinderGeometry(0.21, 0.05, 0.42, 6), trim, 0, 16.86, -0.05)
      m.put(new THREE.CylinderGeometry(0.16, 0.03, 0.37, 6), stone, 0, 16.59, -0.19)
    }
    if (i % 2 === 1)
      m.put(new THREE.CylinderGeometry(0.15, 0.05, 0.3, 6), base, 0, 16.92, -0.02)
    if (i % 8 === 0) {
      m.box(glass, 0, 17.27, -0.58, 0.41, 1.46, 0.1)
      m.box(iron, 0, 14.35, -0.23, 0.15, 0.63, 0.06)
      m.box(iron, 0, 9.7, -0.17, 0.14, 0.7, 0.06)
    }
  }
}

function gable(m: Masonry, width: number, length: number, eaves: number, rise: number) {
  const r = width / 2
  const crossSection = new THREE.Shape()
  crossSection.moveTo(-r, 0)
  crossSection.lineTo(0, rise)
  crossSection.lineTo(r, 0)
  m.put(solid(crossSection, length), ashlar, 0, eaves - 0.025, -length / 2)
  const pitch = Math.atan2(rise, r)
  for (const side of [-1, 1]) {
    const angle = -side * pitch
    const run = Math.hypot(rise, r)
    const place = (part: THREE.BufferGeometry, color: number, u: number, y: number, z: number) =>
      m.put(part.translate(side * u, y, z).rotateZ(angle), color, 0, eaves + rise, 0)
    place(new THREE.BoxGeometry(run + 0.48, 0.14, length + 0.66), tile, run / 2 + 0.19, 0.052, 0)
    for (let u = 0.34; u < run + 0.42; u += 0.34) {
      place(new THREE.BoxGeometry(0.06, 0.04, length + 0.64), 0x91452f, u, 0.124, 0)
    }
    for (let z = -length / 2 - 0.23; z < length / 2 + 0.3; z += 0.23) {
      place(new THREE.BoxGeometry(run + 0.41, 0.076, 0.069), 0xa86748, run / 2 + 0.21, 0.13, z)
    }
    for (const end of [-1, 1]) {
      place(
        new THREE.BoxGeometry(run + 0.52, 0.19, 0.13),
        wood,
        run / 2 + 0.22,
        -0.05,
        end * (length / 2 + 0.33),
      )
    }
    for (let i = 0; i < length; i++) {
      const beam = new THREE.BoxGeometry(0.7, 0.15, 0.12)
      m.put(beam.rotateZ(angle), wood, side * r, eaves - 0.18, i - length / 2 + 0.5)
    }
  }
  m.box(0xc3724d, 0, eaves + rise - 0.035, 0, 0.23, 0.22, length + 0.75)
}

function railing(m: Masonry, x: number, width: number) {
  m.box(trim, x, 4.95, 0, width, 0.13, 0.34)
  m.box(base, x, 4.89, 0, width, 0.06, 0.29)
  m.box(stone, x, 4.15, 0, width, 0.12, 0.3)
  const n = Math.round(width / 0.34)
  const profile = [
    [0.089, 0],
    [0.089, 0.09],
    [0.055, 0.13],
    [0.079, 0.22],
    [0.08, 0.29],
    [0.045, 0.49],
    [0.084, 0.55],
    [0.084, 0.62],
  ].map(([radius, y]) => new THREE.Vector2(radius, y))
  for (let i = 0; i < n; i++) {
    const center = x + width * ((i + 0.5) / n - 0.5)
    m.put(new THREE.LatheGeometry(profile, 8), trim, center, 4.27, 0)
  }
}

function post(m: Masonry, x: number) {
  m.box(ashlar, x, 4.14, 0, 0.39, 1.01, 0.39)
  m.box(trim, x, 5.15, 0, 0.46, 0.11, 0.46)
}

function shutters(m: Masonry, x: number, sill: number, height: number, width: number, open: boolean) {
  const leaf = width / 2 - 0.025
  for (const side of [-1, 1]) {
    const center = x + side * (open ? width * 0.75 + 0.15 : width * 0.25)
    const paint = open ? 0x5d6455 : 0x696952
    m.box(paint, center, sill, 0.164, leaf, height, 0.07)
    for (const y of [0.04, height / 2, height - 0.14])
      m.box(0x484e42, center, sill + y, 0.217, leaf, 0.087, 0.05)
    for (const sign of [-1, 1])
      m.box(0x535544, center + sign * (leaf / 2 - 0.035), sill, 0.21, 0.06, height, 0.05)
    for (let j = 1; j < 5; j++)
      m.box(0x424136, center + (j / 5 - 0.5) * leaf, sill, 0.2, 0.011, height, 0.015)
  }
}

export function ceremonialGate(span: number) {
  const m = new Masonry()
  for (const x of [-span / 2, span / 2]) {
    m.faceOutward(x, 0)
    m.box(base, 0, -0.35, 0, 1.14, 0.91, 1.14)
    m.box(trim, 0, 0.56, 0, 1.06, 0.16, 1.06)
    m.box(ashlar, 0, 0.72, 0, 0.86, 2.31, 0.86)
    for (let side = 0; side < 4; side++) {
      m.faceOutward(x, 0, side * pi / 2)
      for (const u of [-0.37, 0.37]) m.box(trim, u, 0.72, 0.44, 0.14, 2.31, 0.096)
      for (const y of [0.72, 2.89]) m.box(trim, 0, y, 0.44, 0.6, 0.14, 0.096)
    }
    for (const [y, w] of [[3.03, 1.02], [3.16, 1.14], [3.29, 1.28], [3.42, 0.97]])
      m.box(trim, 0, y, 0, w, 0.13, w)
    m.put(new THREE.ConeGeometry(0.77, 0.66, 4).rotateY(pi / 4), stone, 0, 3.88, 0)
  }
  m.faceOutward(-1.4, -3.5)
  m.round(ashlar, -0.3, 1.2, 0.88, 0.88, 8)
  for (let i = 0; i < 8; i++) {
    const a = i * pi / 4
    m.box(trim, 0.76 * Math.cos(a), 0.9, 0.76 * Math.sin(a), 0.1, 1.16, 0.1)
  }
  m.round(trim, 2.06, 0.14, 1.04, 1.04, 8)
  m.put(new THREE.SphereGeometry(0.88, 24, 10, 0, 2 * pi, 0, pi / 2), stone, 0, 2.2, 0)
  m.round(iron, 3.08, 0.28, 0.044, 0.018)
  return m.mesh()
}

function shutteredWindow(m: Masonry, x: number) {
  m.box(glass, x, 5.15, 0.025, 1.04, 1.98, 0.07)
  m.box(trim, x, 5, 0.12, 1.43, 0.15, 0.32)
  m.box(trim, x, 7.13, 0.04, 1.35, 0.19, 0.21)
  m.box(wood, x, 5.15, 0.08, 0.06, 1.98, 0.06)
  m.box(wood, x, 6.59, 0.08, 1.04, 0.07, 0.06)
  for (const side of [-1, 1]) {
    const u = x + side * 0.79
    m.box(0x50483b, u, 5.15, 0.08, 0.48, 1.98, 0.12)
    for (const y of [5.23, 6.05, 6.91]) m.box(wood, u, y, 0.15, 0.49, 0.11, 0.04)
  }
}

function residence(m: Masonry) {
  m.block(0, -1.9, 10.6, 10.4, -1.2, 4.25)
  m.block(0, 0, 10.6, 14.2, 4.25, 8.4)
  m.faceOutward(0, 3.3)
  door(m, 0, 0.32)
  for (const x of [-3.36, 3.36]) windowBay(m, x, 1.09)
  m.faceOutward(0, 6.78)
  arcade(m, 3, 3.35, 4.26, 'round')
  m.box(base, 0, -1.14, -1.56, 10.7, 1.47, 3.88)
  m.faceOutward(0, 7.1)
  for (const x of [-4.15, -2, 2, 4.15]) shutteredWindow(m, x)
  door(m, 0, 4.45)
  m.box(trim, 0, 4.25, 0.74, 3.15, 0.22, 1.58)
  for (let i = -7; i <= 7; i++) m.box(iron, i * 0.21, 4.45, 1.46, 0.04, 0.96, 0.04)
  m.box(iron, 0, 5.4, 1.46, 3.02, 0.07, 0.07)
  for (const side of [-1, 1]) {
    m.faceOutward(0, 7.1)
    m.box(iron, side * 1.47, 5.4, 0.73, 0.07, 0.07, 1.5)
    m.faceOutward(side * 5, 5.2, side * pi / 2)
    arcade(m, 1, 3.16, 4.26, 'round', false)
    m.faceOutward(side * 5.3, 0, side * pi / 2)
    for (const z of [-5.2, -1.7, 1.7, 5.2]) {
      shutteredWindow(m, z)
      if (side * z > -3) windowBay(m, z, 1.12)
    }
  }
  m.faceOutward(0, -7.1, pi)
  for (const x of [-3.7, -1.25, 1.25, 3.7]) {
    windowBay(m, x, 1.15)
    shutteredWindow(m, x)
  }
  m.faceOutward(0, 0, pi / 2)
  m.box(wood, 0, 8.32, 0, 15.4, 0.18, 11.8)
  const ridge = 1.8, run = 5.9, eave = 8.5, rise = 2.85
  for (const side of [-1, 1]) {
    const x = (ridge + run) * side, z = run * side
    const a = [-x, eave, z], b = [x, eave, z], end = [x, eave, -z]
    const c = [ridge * side, eave + rise, 0], d = [-ridge * side, eave + rise, 0]
    const roof = new THREE.BufferGeometry()
    roof.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d, ...b, ...end, ...c], 3))
    roof.computeVertexNormals()
    m.put(roof, 0x573a30, 0, 0, 0)
    for (let row = 1; row <= 20; row++) {
      const r = row * run / 20
      const y = eave + rise * (1 - row / 20)
      m.box(0x724a3a, 0, y, side * r, 2 * (ridge + r), 0.044, 0.066)
      m.box(0x724a3a, side * (r + ridge), y, 0, 0.066, 0.044, 2 * r)
    }
  }
  m.box(0x754936, 0, eave + rise - 0.03, 0, 2 * ridge, 0.12, 0.17)
}

function gabledHouse(m: Masonry) {
  m.block(0, -2.5, 18, 9, -1.2, 4.15)
  m.block(0, -3, 16, 8, 4.15, 8.05)
  m.faceOutward(0, -3, pi / 2)
  gable(m, 8, 16, 8.05, 2.46)
  m.block(0, 3.6, 6.14, 5.94, 4.15, 8.07)
  gable(m, 6.14, 5.94, 8.07, 2.78)
  m.faceOutward(0, 6.57)
  for (const x of [-1.76, 0, 1.76]) {
    windowBay(m, x, 4.72, 1.17, 2.02)
    for (const dx of [-0.45, -0.22, 0.22, 0.45]) m.box(iron, x + dx, 4.72, 0.12, 0.027, 2.02, 0.028)
  }
  opening(m, 0, 8.59, 9.67, 0.22, 0.32, glass)
  m.box(trim, 0, 8.49, 0.1, 0.89, 0.13, 0.23)
  m.block(0, 4.34, 18, 4.68, -1.2, 4.15)
  m.faceOutward(0, 6.68)
  door(m, 0, 0.3)
  for (const x of [-6.3, -1.76, 1.76, 6.3]) windowBay(m, x, 1, 1.12, 1.8)
  m.box(stone, 0, 0.02, 0.48, 3.6, 0.15, 1)
  m.box(trim, 0, 0.17, 0.24, 3.6, 0.13, 0.58)
  for (const side of [-1, 1]) {
    m.faceOutward(0, 6.9)
    railing(m, side * 5.94, 5.8)
    post(m, side * 8.82)
    post(m, side * 3.16)
    m.faceOutward(side * 8.82, 4.43, (side * pi) / 2)
    railing(m, 0, 4.7)
    post(m, side * 2.34)
    m.faceOutward(side * 3.07, 3.3, (side * pi) / 2)
    door(m, -1 * side, 4.15)
    m.faceOutward(side * 9, -2.5, (side * pi) / 2)
    windowBay(m, 0, 1.03)
    m.faceOutward(side * 8, -3, (side * pi) / 2)
    windowBay(m, 0, 5.03)
    eye(m, 0, 8.91, 0.24)
    m.faceOutward(side * 5.93, 1)
    windowBay(m, 0, 5.03)
    shutters(m, 0, 5.03, 1.82, 1.1, true)
  }
  m.faceOutward(0, -7, pi)
  for (const x of [-6, -3, 0, 3, 6]) {
    windowBay(m, x, 1.03)
    windowBay(m, x, 5.03)
  }
}

function palace(m: Masonry, ottomanFlag: boolean) {
  m.block(0, -1.5, 17, 14, -1.2, 9.5)
  m.faceOutward(0, 5.5)
  m.put(new THREE.PlaneGeometry(9.08, 4.43), ashlar, 0, 2.56, 0.012, 0.36)
  door(m, 0, 0.36)
  for (const side of [-1, 1]) {
    const x = side * 6.52
    windowBay(m, side * 2.84, 1.15, 1.15, 2.05)
    windowBay(m, x, 1.08, 1.32, 1.83)
    shutters(m, x, 1.08, 1.81, 1.32, true)
    windowBay(m, x, 5.71, 1.18, 2.17)
    shutters(m, x, 5.71, 2.14, 1.18, false)
    for (const dx of [-1.73, 1.73]) m.box(stone, x + dx, 0.31, 0.11, 0.34, 9.03, 0.27)
    for (const y of [4.72, 8.86]) m.box(trim, x, y, 0.15, 4.11, 0.16, 0.42)
  }
  m.block(0, 7, 9.1, 3, 4.77, 11.41)
  m.faceOutward(0, 8.17)
  arcade(m, 3, 2.84, 4.81, 'round')
  m.box(base, 0, -1.2, -1.17, 9.16, 1.56, 3)
  m.box(stone, 0, -0.42, 0.64, 8.92, 0.55, 0.7)
  m.box(trim, 0, 0.13, 0.48, 8.8, 0.13, 0.49)
  m.box(stone, 0, 0.26, 0.34, 8.7, 0.1, 0.24)
  m.faceOutward(0, 8.5)
  for (const x of [-2.84, 0, 2.84]) {
    surround(m, x, 5.44, 8.38, 1.02, 1.11, 0, 0.14)
    windowBay(m, x, 5.74, 1.37, 2.47)
    shutters(m, x, 5.74, 2.45, 1.37, false)
    for (let j = -3; j <= 3; j++)
      m.box(iron, x + j * 0.205, 5.68, 0.34, 0.038, 1.03, 0.038)
    m.box(iron, x, 6.7, 0.34, 1.42, 0.058, 0.064)
    m.box(stone, x, 5.56, 0.21, 1.57, 0.13, 0.46)
  }
  for (const x of [-4.26, -1.42, 1.42, 4.26]) {
    m.box(stone, x, 4.87, 0.13, 0.33, 6.43, 0.31)
    m.box(trim, x, 9.83, 0.18, 0.52, 0.19, 0.42)
  }
  for (const y of [4.72, 9.91, 10.41, 11.28])
    m.box(trim, 0, y, 0.09, 9.42, 0.19, 0.57)
  m.put(solid(arch(0.99, 0.91, 'round'), 0.46), stone, 0, 11.4, -0.39)
  m.put(new THREE.TorusGeometry(0.89, 0.085, 6, 18, pi), trim, 0, 11.4, 0.09)
  if (ottomanFlag) {
    m.box(wood, 0, 11.38, -0.27, 0.084, 5.5, 0.084)
    const flag = new THREE.PlaneGeometry(1, 1, 12, 4)
    const cloth = flag.getAttribute('position')
    for (let i = 0; i < cloth.count; i++) {
      const t = 0.5 - cloth.getX(i), drop = 0.5 - cloth.getY(i)
      cloth.setXYZ(i, -0.5 * t, -0.24 * t - (0.47 - 0.21 * t) * drop, 0.09 * Math.sin(10 * t) * (0.6 + drop))
    }
    flag.computeVertexNormals()
    m.put(flag, 0xa33026, 0, 16.72, -0.27)
    const back = flag.clone()
    back.setIndex(Array.from(flag.getIndex()!.array).reverse())
    back.computeVertexNormals()
    m.put(back, 0x92281f, 0, 16.72, -0.27)
  }
  for (const side of [-1, 1]) {
    m.faceOutward(side * 8.5, -1.5, (side * pi) / 2)
    for (const x of [-4.9, -1.62, 1.62, 4.9]) {
      windowBay(m, x, 1.07)
      windowBay(m, x, 5.59, 1.23, 2.01)
    }
    m.box(trim, 0, 4.72, 0, 14.25, 0.19, 0.32)
    m.faceOutward(side * 4.55, 7, (side * pi) / 2)
    m.box(ashlar, 0, 4.78, 0.02, 3.02, 5.3, 0.09)
    m.box(trim, 0, 4.72, 0.06, 3.37, 0.19, 0.4)
    m.box(trim, 0, 9.91, 0.06, 3.37, 0.19, 0.4)
  }
  m.faceOutward(0, -8.5, pi)
  for (const x of [-4.5, -1.5, 1.5, 4.5]) {
    windowBay(m, x, 1.07)
    windowBay(m, x, 5.59)
  }
  m.faceOutward(0, -1.5)
  m.put(
    new THREE.CylinderGeometry(1.1, 10.2, 2.66, 4).rotateY(pi / 4).scale(1.20, 1, 1),
    0x8b5d48,
    0,
    10.82,
    0,
  )
}

function waterTower(m: Masonry) {
  const radius = 2.95
  function course(color: number, bottom: number, height: number, ledge = 0) {
    const r = radius + ledge
    const outline = new THREE.Shape()
    outline.absarc(radius, 0, r, -pi / 2, pi / 2, false)
    outline.absarc(-radius, 0, r, pi / 2, 1.5 * pi, false)
    m.put(solid(outline, height).rotateX(-pi / 2), color, 0, bottom, 0)
  }
  course(base, -1, 1.46, 0.14)
  course(ashlar, 0.46, 7.54)
  course(trim, 4.18, 0.18, 0.1)
  course(base, 7.73, 0.27, 0.12)
  course(trim, 8, 0.18, 0.23)
  for (const sign of [-1, 1]) {
    m.faceOutward(sign * radius, 0)
    m.round(0x534c42, 8.18, 2.25, 2.48, 2.48, 32)
    for (const y of [8.3, 9.27, 10.36]) m.round(iron, y, 0.09, 2.55, 2.55, 32)
    m.faceOutward(0, sign * radius, sign === 1 ? 0 : pi)
    if (sign === 1) door(m, 0, 0.15)
    else windowBay(m, 0, 1.32)
    for (const x of [-1.98, 1.98]) {
      windowBay(m, x, 5.12, 0.77, 1.28)
      m.box(iron, x, 0.05, 0.22, 0.14, 4.9, 0.14)
      for (const y of [0.84, 2.93, 4.74]) m.box(iron, x, y, 0.14, 0.26, 0.11, 0.34)
    }
  }
}

function railwayHouse(m: Masonry) {
  m.block(0, 0, 24, 9, -1.2, 3.98)
  m.faceOutward(0, 0, pi / 2)
  gable(m, 9, 24, 3.98, 1.76)
  for (const side of [-1, 1]) {
    m.faceOutward(0, side * 4.5, side === 1 ? 0 : pi)
    door(m, 0, 0.3)
    for (const x of [-9, -5, 5, 9]) windowBay(m, x, 1.34, 1.04, 1.63)
    m.faceOutward(side * 12, 0, side * pi / 2)
    m.box(trim, 0, 3.76, 0, 9.4, 0.2, 0.36)
    for (const x of [-2.2, 2.2]) windowBay(m, x, 1.2)
    m.box(ashlar, 1.55, 4.56, -2.1, 0.84, 1.96, 0.8)
    m.box(trim, 1.55, 6.52, -2.1, 0.99, 0.17, 0.96)
  }
}

function station(m: Masonry) {
  const stoneTone = random(142)
  m.block(0, 0, 24, 10, -1.2, 8.18)
  m.faceOutward(0, 0, pi / 2)
  gable(m, 10, 24, 8.18, 2.58)
  for (const side of [-1, 1]) {
    m.faceOutward(side * 12, 0, (side * pi) / 2)
    eye(m, 0, 9.57, 0.28)
    m.box(0x74604d, 0, 7.94, 0.14, 2.42, 1, 0.17)
    m.box(trim, 0, 8.04, 0.24, 2.2, 0.8, 0.09)
    m.box(0xc6b192, 0, 8.14, 0.29, 2, 0.6, 0.03)
    for (let row = 10; row < 21; row++) {
      const y = row * 0.38
      for (let i = -5; i <= 5; i++) {
        const x = (i + (row % 2) * 0.5) * 0.75
        if (Math.abs(x + 1.13) < 0.86 && Math.abs(y - 5.4) < 0.64) continue
        const shade = 0.75 + stoneTone() * 0.43
        m.put(new THREE.BoxGeometry(0.73, 0.354, 0.05 + 0.08 * stoneTone()),
          0xc0a987, x, y + 0.177, 0, shade)
      }
    }
    for (const x of [-2.5, 2.5]) windowBay(m, x, 1.04)
    eye(m, -1.13, 5.56, 0.35)
    m.faceOutward(0, side * 5, side === 1 ? 0 : pi)
    for (let i = -3; i <= 3; i++) {
      const x = i * 3.28
      if (i % 2 === 0) door(m, x, 0.32)
      else windowBay(m, x, 1.06)
      windowBay(m, x, 4.92)
    }
    m.box(trim, 0, 3.97, 0, 24.2, 0.21, 0.37)
    for (const corner of [-1, 1]) {
      for (let j = 1; j < 21; j++) {
        const w = j % 2 ? 0.58 : 0.85
        m.box(trim, corner * (12.09 - w / 2), j * 0.38, w / 2 - 0.63, w, 0.36, 1.44 - w)
      }
    }
  }
}
