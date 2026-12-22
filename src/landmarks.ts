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
const ashlar = 0xd6c3a3
const glass = 0x2b3431
const wood = 0x694735
const iron = 0x453e32
const tile = 0xaa5639
const pi = Math.PI

function stoneMaterial() {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93 })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      `
      attribute float coursed;
      varying vec4 face;
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec2 wall = vec2(dot(position.xz, vec2(normal.z, -normal.x)), position.y);
      face = vec4(abs(normal.y) > 0.7 ? position.xz : wall, position.y, coursed);
    `,
      )
    shader.fragmentShader =
      `
      varying vec4 face;
      float seed(vec2 p) {
        vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
      float grain(vec2 p) {
        vec2 cell = floor(p), t = fract(p);
        t *= t * (3.0 - 2.0 * t);
        return mix(mix(seed(cell), seed(cell + vec2(1.,0.)), t.x),
                   mix(seed(cell + vec2(0.,1.)), seed(cell + 1.), t.x), t.y) - .5;
      }
    ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 p = face.xy;
      float pixel = length(fwidth(p));
      float grainFine = grain(p * 92.) * (1. - smoothstep(.002,.025,pixel));
      float grainMid = grain(p * 13.) * (1. - smoothstep(.025,.13,pixel));
      float streak = grain(p * vec2(2.7, .58));
      float patina = .18 * streak + .19 * grainMid + .25 * grainFine;
      float dust = 1. - smoothstep(.1, 1.85, face.z + streak * .7);
      diffuseColor.rgb *= 1. + patina - vec3(.27,.32,.38) * dust;
      vec2 blockUV = p * vec2(1.27, 3.14) + grainMid * .026;
      vec2 aa = max(fwidth(blockUV) * .55, vec2(.003));
      blockUV.x += seed(vec2(floor(blockUV.y), 4.));
      vec2 edge = min(fract(blockUV), 1. - fract(blockUV));
      vec2 gap = vec2(.011,.024);
      vec2 slab = smoothstep(gap - aa, gap + aa, edge);
      float joints = (1. - slab.x * slab.y) * (1. - smoothstep(.04,.21,pixel));
      float tint = (seed(floor(blockUV)) - .5) * (1. - smoothstep(.14,.52,pixel));
      diffuseColor.rgb *= 1. + face.w * (.27 * tint - .43 * joints);
    `,
      )
  }
  return material
}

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
    geometry.setAttribute(
      'coursed',
      new THREE.BufferAttribute(new Float32Array(count).fill(color === ashlar ? 1 : 0), 1),
    )
    this.parts.push(geometry)
  }

  mesh() {
    const mesh = new THREE.Mesh(mergeGeometries(this.parts), stoneMaterial())
    mesh.castShadow = mesh.receiveShadow = true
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
    m.put(solid(wedge, 0.15), trim, x, spring, z, 0.91 + 0.09 * Math.sin(i * 4.4))
  }
  m.box(trim, x, spring + rise - 0.05, z + 0.1, border * 1.1, border + 0.11, 0.2)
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
  m.put(solid(band, 0.07), base, x, spring, z)
  voussoirs(m, x, spring, z + 0.02, radius, rise, border)
  for (const side of [-1, 1]) {
    const post = x + side * (radius + border / 2)
    m.box(ashlar, post, floor, z + 0.075, border, spring - floor, 0.15)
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
) {
  const r = (span - 0.55) / 2
  const rise = style === 'round' ? r : r * 1.14
  const spring = top - rise - 0.39
  for (let i = 0; i <= count; i++) {
    const x = (i - count / 2) * span
    if (style === 'pointed' || (i > 0 && i < count)) {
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
    voussoirs(m, x + span / 2, spring, 0.245, r, rise, 0.2, style)
  }
}

function eye(m: Masonry, x: number, y: number, radius: number, z = 0.05) {
  m.put(new THREE.CircleGeometry(radius, 20), glass, x, y, z)
  m.put(new THREE.TorusGeometry(radius, 0.077, 5, 20), trim, x, y, z + 0.04)
  for (let i = 0; i < 4; i++)
    m.put(new THREE.BoxGeometry(radius * 2, 0.04, 0.04).rotateZ((i * pi) / 4), base, x, y, z + 0.03)
}

function mosqueBay(m: Masonry, x: number, span = 4.85) {
  const front = new THREE.Shape()
  front.moveTo(-span / 2, 0.31)
  front.lineTo(span / 2, 0.31)
  front.lineTo(span / 2, 6.53)
  front.lineTo(-span / 2, 6.53)
  const niche = arch(1.77, 2.03)
  niche.lineTo(1.77, -2.97)
  niche.lineTo(-1.77, -2.97)
  const openingPath = new THREE.Path(niche.getPoints(6).map((p) => new THREE.Vector2(p.x, p.y + 4.07)))
  front.holes.push(openingPath)
  m.put(solid(front, 0.27), ashlar, x, 0, -0.015)
  surround(m, x, 1.1, 4.07, 1.77, 2.03, 0.235, 0.23)
  for (const side of [-1, 1]) {
    const center = x + 0.7 * side
    opening(m, center, 1.29, 3.88, 0.48, 0.7, glass)
    for (const offset of [-0.24, 0, 0.24])
      m.box(iron, center + offset, 1.29, 0.108, 0.032, offset ? 2.91 : 3.2, 0.032)
    for (let i = 1; i <= 6; i++) m.box(iron, center, 1.29 + i * 0.42, 0.11, 0.96, 0.035, 0.04)
  }
  eye(m, x, 5.11, 0.39)
  m.box(trim, x, 1.08, 0.21, 4.13, 0.17, 0.48)
  m.box(base, x, 0.94, 0.15, 3.98, 0.14, 0.36)
  m.box(trim, x, 0.85, 0.18, 3.89, 0.09, 0.39)
}

function mosque(m: Masonry) {
  m.faceOutward(0, 0)
  m.box(ashlar, 0, -1.2, -1.5, 20, 7.76, 12)
  m.box(ashlar, -2.5, -1.2, 6, 15, 7.76, 3)
  m.box(base, 0, -1.2, 0, 20.57, 1.52, 15.57)
  for (const side of [-1, 1]) {
    m.faceOutward(-2.5, side * 7.5, side === 1 ? 0 : pi)
    for (const x of [-4.85, 0, 4.85]) mosqueBay(m, x)
    m.faceOutward(side * 10, side === 1 ? -1.5 : 0, (side * pi) / 2)
    const half = side === 1 ? 3 : 3.75
    for (const x of [-half, half]) mosqueBay(m, x, half * 2)
  }
  m.faceOutward(7.5, -7.5, pi)
  mosqueBay(m, 0)
  m.faceOutward(7.5, 4.5)
  door(m, 0, 0.36)
  m.box(stone, 0, 0.31, 1.52, 4.99, 0.08, 3.07)
  m.box(base, 0, -0.6, 3.47, 3.58, 0.79, 0.57)
  m.box(trim, 0, 0.19, 3.31, 3.4, 0.15, 0.31)
  m.faceOutward(7.5, 7.15)
  arcade(m, 1, 4.12, 6.6)
  m.faceOutward(0, 0)
  m.box(base, 0, 6.42, 0, 20.64, 0.15, 15.64)
  m.box(trim, 0, 6.57, 0, 20.84, 0.12, 15.84)
  m.box(stone, 0, 6.69, 0, 20.56, 0.2, 15.56)
  m.box(trim, 0, 6.89, 0, 20.97, 0.14, 15.97)
  for (const x of [-9.8, 4.87, 9.74]) {
    for (const z of [-7.27, 7.27]) {
      m.faceOutward(x, z)
      m.box(ashlar, 0, 0.24, 0, 1.07, 7.03, 1.09)
      m.box(trim, 0, 0.32, 0, 1.16, 0.25, 1.18)
      m.box(trim, 0, 7.24, 0, 1.19, 0.17, 1.19)
      m.round(base, 7.41, 0.2, 0.36, 0.17, 8)
      m.put(new THREE.SphereGeometry(0.15, 10, 6), stone, 0, 7.65, 0)
    }
  }
  m.faceOutward(-2.5, 0)
  m.round(ashlar, 7, 1.94, 3.28, 3.28, 8)
  m.round(trim, 7, 0.19, 3.62, 3.45, 8)
  m.round(base, 8.74, 0.15, 3.29, 3.41, 8)
  m.round(trim, 8.88, 0.24, 3.47, 3.47, 8)
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4
    m.faceOutward(-2.5 + Math.sin(a) * 3.03, Math.cos(a) * 3.03, a)
    opening(m, 0, 7.25, 8.13, 0.42, 0.46, glass)
    m.box(iron, 0, 7.25, 0.06, 0.06, 1.28, 0.05)
    for (const y of [7.58, 7.97]) m.box(iron, 0, y, 0.08, 0.84, 0.046, 0.052)
    m.box(trim, 0, 7.19, 0.09, 1.28, 0.1, 0.26)
    m.box(ashlar, 1.23, 7.16, -0.03, 0.29, 1.67, 0.26)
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
  m.put(new THREE.LatheGeometry(profile, 48), 0xb8ae99, 0, 9.1, 0)
  m.round(base, 9.11, 0.12, 3.14, 3.08, 48)
  for (let i = 0; i < 16; i++) {
    const a = (i * pi) / 8
    const seam = new THREE.CatmullRomCurve3(
      profile.map((p) => new THREE.Vector3(p.x * Math.sin(a), p.y, p.x * Math.cos(a))),
    )
    m.put(new THREE.TubeGeometry(seam, 16, 0.021, 4), 0x938b7d, 0, 9.1, 0)
  }
  m.round(iron, 12.37, 0.73, 0.095, 0.025)
  m.put(new THREE.SphereGeometry(0.115, 10, 8), base, 0, 12.67, 0)
  minaret(m, 7.43, -5.94)
}

function minaret(m: Masonry, x: number, z: number) {
  m.faceOutward(x, z)
  m.round(ashlar, 7, 9.49, 1.28, 1.14, 12)
  for (const y of [7.9, 12.16, 15.95]) {
    const radius = 1.35 - (y - 7.9) * 0.014
    m.round(base, y - 0.09, 0.11, radius - 0.05, radius - 0.012, 12)
    m.round(trim, y, 0.14, radius, radius, 12)
  }
  m.round(stone, 16.4, 0.69, 1.16, 1.64)
  m.round(trim, 17.06, 0.2, 1.69)
  m.round(ashlar, 17.2, 2.13, 0.86, 0.7)
  m.round(trim, 19.12, 0.17, 0.79, 0.89)
  m.round(iron, 19.26, 2.4, 0.83, 0.055)
  m.round(base, 21.55, 0.6, 0.08, 0.02)
  m.put(new THREE.SphereGeometry(0.12, 10, 8), base, 0, 21.69, 0)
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
      m.box(trim, 0, 16.65, -0.12, 0.17, 0.44, 0.34)
      m.box(stone, 0, 16.48, -0.22, 0.15, 0.17, 0.21)
    }
    if (i % 8 === 0) {
      m.box(glass, 0, 17.27, -0.67, 0.37, 1.4, 0.09)
      m.box(iron, 0, 14.35, -0.34, 0.14, 0.7, 0.06)
      m.box(iron, 0, 9.21, -0.28, 0.14, 0.7, 0.06)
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
      place(new THREE.BoxGeometry(run + 0.41, 0.076, 0.069), 0xb46141, run / 2 + 0.21, 0.13, z)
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

function residence(m: Masonry) {
  m.block(0, -2.5, 18, 9, -1.2, 4.15)
  m.block(0, -3, 16, 8, 4.15, 8.05)
  m.faceOutward(0, -3, pi / 2)
  gable(m, 8, 16, 8.05, 2.46)
  m.block(0, 3.6, 6.14, 5.94, 4.15, 8.07)
  gable(m, 6.14, 5.94, 8.07, 2.78)
  m.faceOutward(0, 2)
  door(m, 0, 0.39)
  for (const side of [-1, 1]) {
    windowBay(m, side * 2.93, 1.03)
    windowBay(m, side * 6.68, 1.03)
  }
  m.faceOutward(0, 6.57)
  for (const x of [-1.76, 0, 1.76]) {
    windowBay(m, x, 4.72, 1.17, 2.02)
    for (const dx of [-0.45, -0.22, 0.22, 0.45]) m.box(iron, x + dx, 4.72, 0.12, 0.027, 2.02, 0.028)
  }
  opening(m, 0, 8.59, 9.67, 0.22, 0.32, glass)
  m.box(trim, 0, 8.49, 0.1, 0.89, 0.13, 0.23)
  m.faceOutward(0, 6.54)
  arcade(m, 4, 2.43, 4.12)
  m.box(base, 0, -1.19, -2.14, 10.6, 1.58, 5)
  m.box(stone, 0, 3.76, -2.24, 10.44, 0.22, 5.22)
  m.box(trim, 0, 3.98, -2.0375, 10.67, 0.17, 5.005)
  m.faceOutward(0, 6.9)
  railing(m, 0, 10.15)
  for (const x of [-5.1, -2.43, 0, 2.43, 5.1]) post(m, x)
  for (const side of [-1, 1]) {
    m.faceOutward(side * 4.86, 4.27, (side * pi) / 2)
    arcade(m, 2, 2.27, 4.12, 'round')
    m.faceOutward(side * 5.1, 4.43, (side * pi) / 2)
    railing(m, 0, 4.7)
    post(m, 0)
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
