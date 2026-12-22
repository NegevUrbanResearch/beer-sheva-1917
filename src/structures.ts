import * as T from 'three'
import plan from '../data/annex.json'
import { landmark, size, stoneMaterial } from './landmarks'
import { random, type Building, type Terrain } from './world'

export class Batch {
  private readonly matrices: T.Matrix4[] = []
  private readonly colors: T.Color[] = []
  private readonly part = new T.Object3D()

  constructor(
    private geometry: T.BufferGeometry = new T.BoxGeometry(),
    private material: T.Material = new T.MeshLambertMaterial(),
  ) {}

  add(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
    roll = 0,
    pitch = 0,
  ) {
    this.part.rotation.set(pitch, -angle, roll, 'YXZ')
    this.part.position.set(x, y, z)
    this.part.scale.set(w, h, d)
    this.part.updateMatrix()
    this.matrices.push(this.part.matrix.clone())
    this.colors.push(new T.Color(color))
  }

  draw(scene: T.Scene, cast = true) {
    const batch = new T.InstancedMesh(this.geometry, this.material, this.matrices.length)
    this.matrices.forEach((matrix, i) => {
      batch.setMatrixAt(i, matrix)
      batch.setColorAt(i, this.colors[i])
    })
    batch.castShadow = cast
    batch.receiveShadow = true
    scene.add(batch)
  }
}

function masonry() {
  const material = new T.MeshLambertMaterial()
  material.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec2 faceUV;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 p = position * vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      faceUV = vec2(dot(p.xz,abs(normal.zx)),p.y);
    `,
      )
    s.fragmentShader =
      'varying vec2 faceUV;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 uv=faceUV*vec2(1.32,3.1);
      uv.x+=mod(floor(uv.y),2.)*.5;
      float value=fract(sin(dot(floor(uv),vec2(12.9898,78.233)))*43758.5453);
      vec2 dist=abs(fract(uv)-.5);
      vec2 seam=smoothstep(vec2(.481,.46)-fwidth(uv),vec2(.49,.48)+fwidth(uv),dist);
      float detail=1.-smoothstep(.03,.8,length(fwidth(uv)));
      diffuseColor.rgb*=1.+detail*((value-.5)*.29-.36*max(seam.x,seam.y));
    `,
      )
  }
  return material
}

function local(parts: Batch, x: number, y: number, z: number, a: number) {
  const c = Math.cos(a),
    s = Math.sin(a)
  return (
    color: number,
    u: number,
    v: number,
    t: number,
    w: number,
    h: number,
    d: number,
    roll = 0,
    pitch = 0,
  ) => parts.add(color, x + c * u - s * t, y + v, z + s * u + c * t, w, h, d, a, roll, pitch)
}

const stone = [0xc1a282, 0xbba084, 0xe0cdae, 0xc9ac85, 0xd7ba97, 0xd3b994]
const wood = [0x544238, 0x5a4934, 0x45534b, 0x75503b, 0x42362c]

function build(b: Building, y: number, walls: Batch, detail: Batch, sacks: Batch, rng: () => number) {
  const {
    width: w,
    depth: d,
    bearing: a,
    at: [x, z],
    kind,
  } = b
  const part = local(detail, x, y, z, a)
  const color = stone[Math.floor(rng() * stone.length)]
  if (kind === 'hangar') {
    const h = Math.min(w * 0.35, 7)
    part(0x3c352c, 0, 0.72, 0, w, 3.2, d - 0.44)
    for (let i = -6; i <= 6; i++) {
      const u = i / 13
      const top = 2.25 + h * (1 - 4 * u * u)
      const slope = Math.atan((-8 * u * h) / w)
      part(0x83735d, w * u, top, 0, w / 13 / Math.cos(slope) + 0.12, 0.25, d + 0.32, slope)
      part(0x5e5444, w * u, top / 2 - 0.2, -d / 2, w / 13 + 0.02, top + 0.4, 0.18)
      for (let j = 0; j <= 6; j++)
        part(
          0x4d4337,
          w * u,
          top + 0.13,
          d * (j / 6 - 0.5),
          w / 13 / Math.cos(slope) + 0.14,
          0.12,
          0.12,
          slope,
        )
    }
    return
  }
  const ruin = kind === 'ruin',
    shop = kind === 'shop',
    shed = kind === 'shed'
  const h = ruin ? 0.5 + rng() * 1.3 : kind === 'hospital' ? 5.1 : 3.63 + rng() * 1.15
  const wallTop = ruin ? h : h - 0.22
  walls.add(color, x, y + (wallTop - 1.6) / 2, z, w, wallTop + 1.6, d, a)
  if (ruin) return
  part(0xa78e6c, 0, -0.22, 0, w + 0.16, 1.2, d + 0.16)
  part(0xe4caa8, 0, h - 0.11, 0, w + 0.28, 0.22, d + 0.28)
  if (shed) {
    for (const sign of [-1, 1])
      part(0x936049, 0, h + d * 0.063, (sign * d) / 4, w + 0.42, 0.22, d * 0.54, 0, sign * 0.25)
  } else {
    part(0xaa8f71, 0, h, 0, w - 0.12, 0.08, d - 0.12)
    for (const sign of [-1, 1]) {
      part(color, 0, h + 0.19, sign * (d / 2 - 0.12), w, 0.42, 0.24)
      part(color, sign * (w / 2 - 0.12), h + 0.19, 0, 0.24, 0.42, d - 0.48)
    }
  }
  const trim = 0xe1c9a3,
    shutter = wood[Math.floor(rng() * wood.length)]
  for (let side = 0; side < 4; side++) {
    const length = side % 2 ? d : w,
      face = local(detail, x, y, z, a + (side * Math.PI) / 2)
    const edge = (side % 2 ? w : d) / 2
    const goods = local(sacks, x, y, z, a + (side * Math.PI) / 2)
    const n = Math.max(1, Math.floor(length / (shop ? 3.6 : 4.3)))
    const entrance = Math.floor(n / 2)
    for (let i = 0; i < n; i++) {
      const door = side === 0 && (shop || i === entrance)
      if (!door && side && rng() < 0.45) continue
      const u = length * ((i + 0.5) / n - 0.5)
      const opening = door ? (shop ? 2.31 : 1.38) : 0.94
      const floor = door ? -0.17 : 1.24
      const top = door ? 2.82 : 2.6
      face(0x342d24, u, (top + floor) / 2, edge + 0.03, opening, top - floor, 0.09)
      for (const sign of [-1, 1]) {
        face(
          trim,
          u + (sign * (opening + 0.17)) / 2,
          (top + floor) / 2,
          edge + 0.11,
          0.18,
          top - floor,
          0.27,
        )
        if (!door || !shop)
          face(
            shutter,
            u + sign * opening * 0.232,
            (top + floor) / 2,
            edge + 0.085,
            opening * 0.44,
            top - floor - 0.12,
            0.06,
          )
      }
      face(trim, u, top + 0.11, edge + 0.13, opening + 0.58, 0.24, 0.33)
      face(0xb29977, u, floor, edge + 0.13, opening + 0.52, 0.17, 0.37)
      if (shop && door && rng() < 0.63) {
        const cloth = [0x8d4630, 0xc6ab71, 0x736f52][Math.floor(rng() * 3)]
        face(cloth, u, 2.85, edge + 1.13, 3.31, 0.075, 2.35, 0, 0.18)
        face(cloth, u, 2.55, edge + 2.26, 3.31, 0.28, 0.075)
        for (const sign of [-1, 1]) face(0x705039, u + sign * 1.54, 1.13, edge + 2.18, 0.08, 3.04, 0.08)
        const fabric = [0x7a3728, 0x385052, 0xe2cda4, 0x805843]
        for (let j = -3; j <= 3; j++)
          face(0xe1c18c, u + j * 0.46, 2.89, edge + 1.13, 0.055, 0.015, 2.34, 0, 0.18)
        if (i % 2 === 0) {
          face(0x603d24, u - 0.5, 0.36, edge + 0.65, 1.1, 0.75, 0.8)
          for (let j = 0; j < 5; j++) {
            face(fabric[j % 4], u - 0.5, 0.8 + j * 0.083, edge + 0.66, 1 + (j % 2) * 0.07, 0.09, 0.75)
          }
        } else {
          for (let j = 0; j < 4; j++) {
            const u0 = u - 0.84 + (j % 2) * 0.51,
              t0 = edge + 0.58 + Math.floor(j / 2) * 0.54
            goods(0xb59867, u0, 0.35, t0, 0.56, 0.81, 0.59, 0.16)
            goods(0xd1b488, u0 - 0.05, 0.72, t0, 0.18, 0.18, 0.15, -0.18)
          }
        }
      }
    }
  }
}

function enclosure(b: Building, terrain: Terrain['height'], walls: Batch, detail: Batch) {
  const c = Math.cos(b.bearing),
    s = Math.sin(b.bearing)
  const [x, z] = b.at
  // The aerial shows a compound. The two short returns leave its garden side open.
  const runs = [
    [-27, -27, 27, -27],
    [-27, -27, -27, 5],
    [27, -27, 27, 5],
    [-27, 5, -11, 5],
    [11, 5, 27, 5],
  ]
  for (const [left, back, right, front] of runs) {
    const n = Math.round(Math.hypot(right - left, front - back) / 4)
    const angle = b.bearing + Math.atan2(front - back, right - left)
    const length = Math.hypot(right - left, front - back) / n
    for (let j = 0; j < n; j++) {
      const u = left + ((right - left) * (j + 0.5)) / n,
        v = back + ((front - back) * (j + 0.5)) / n
      const a = x + c * u - s * v,
        e = z + s * u + c * v
      const y = terrain(a, e) + 1.85
      walls.add(0xcdb995, a, y - 1.35, e, length, 2.7, 0.48, angle)
      detail.add(0xe0cfb0, a, y + 0.08, e, length - 0.014, 0.16, 0.58, angle)
      if (left === right && j === 0) continue
      const px = a - (Math.cos(angle) * length) / 2,
        pz = e - (Math.sin(angle) * length) / 2
      pier(px, pz)
    }
    if (left !== right) pier(x + c * right - s * front, z + s * right + c * front)
  }
  function pier(px: number, pz: number) {
    const y = terrain(px, pz) + 1.85
    detail.add(0xb8a080, px, y - 1.25, pz, 0.67, 3.02, 0.67, b.bearing)
    detail.add(0xe5d4b0, px, y + 0.33, pz, 0.8, 0.14, 0.8, b.bearing)
  }
  return (a: number, e: number) => {
    const u = c * (a - x) + s * (e - z),
      v = c * (e - z) - s * (a - x)
    return runs.some(([l, b, r, f]) => u > l - 0.61 && u < r + 0.61 && v > b - 0.61 && v < f + 0.61)
  }
}

export function structures(scene: T.Scene, { world, height }: Terrain, annex: T.Group) {
  const walls = new Batch(new T.BoxGeometry(), masonry()),
    detail = new Batch()
  const sacks = new Batch(new T.SphereGeometry(0.5, 9, 7))
  const rng = random(1917)
  const footprints: ((x: number, z: number) => boolean)[] = []
  for (const b of world.buildings) {
    const [x, z] = b.at,
      y = height(x, z)
    let { width, depth } = b
    if (b.kind === 'mosque' || b.kind === 'residence' || b.kind === 'palace' || b.kind === 'station') {
      if (b.kind === 'residence') footprints.push(enclosure(b, height, walls, detail))
      const model = landmark(b.kind, width, depth)
      model.position.set(x, y, z)
      model.rotation.y = -b.bearing
      if (b.kind === 'mosque') {
        annex.position.set(plan.x, 0, plan.z)
        annex.traverse((node) => {
          if (node instanceof T.Mesh) {
            node.material = stoneMaterial()
            node.castShadow = node.receiveShadow = true
          }
        })
        model.add(annex)
      }
      scene.add(model)
      const footprint = size(b.kind, width, depth)
      width = footprint[0]
      depth = footprint[1]
    } else build(b, y, walls, detail, sacks, rng)
    const c = Math.cos(b.bearing),
      s = Math.sin(b.bearing)
    footprints.push((u, v) => {
      const across = (u - x) * c + (v - z) * s,
        along = (v - z) * c - (u - x) * s
      if (
        b.kind === 'mosque' &&
        Math.abs(across - plan.x) < plan.width / 2 + 0.37 &&
        Math.abs(along - plan.z) < plan.depth / 2 + 0.37 &&
        (across > plan.x + plan.width / 2 - plan.roomWidth - 0.37 ||
          Math.abs(along - plan.z) > plan.depth / 2 - plan.wallDepth - 0.37)
      )
        return true
      if (b.kind === 'mosque') return Math.abs(across) < width / 2 + 0.82 && Math.abs(along) < depth / 2 + 0.82
      return (
        Math.abs(across) < width / 2 + 0.37 &&
        along > -depth / 2 - 0.37 &&
        along < depth / 2 + (b.kind === 'shop' ? 1.18 : 0.37)
      )
    })
  }
  for (const [x, z] of world.wells) {
    const y = height(x, z)
    for (let i = 0; i < 22; i++) {
      const a = (Math.PI * i) / 11
      detail.add(stone[i % 6], x + 1.45 * Math.sin(a), y + 0.2, z - 1.45 * Math.cos(a), 0.44, 1.3, 0.37, a)
    }
    const hole = new T.Mesh(new T.CircleGeometry(1.38, 32), new T.MeshBasicMaterial({ color: 0x28211c }))
    hole.rotation.x = -Math.PI / 2
    hole.position.set(x, y + 0.17, z)
    scene.add(hole)
    footprints.push(
      (u, v) => Math.hypot(u - x, v - z) < 2 || (Math.abs(u - x - 3) < 0.78 && Math.abs(v - z) < 2.75),
    )
    detail.add(0xbda487, x + 3, y + 0.12, z, 0.98, 0.58, 5)
    detail.add(0x655c45, x + 3, y + 0.418, z, 0.71, 0.03, 4.74)
  }
  sacks.draw(scene)
  walls.draw(scene)
  detail.draw(scene)
  return (x: number, z: number) => footprints.some((hit) => hit(x, z))
}
