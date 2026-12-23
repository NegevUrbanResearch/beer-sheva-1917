import * as T from 'three'
import { finishes, footprintShade, surface } from './facades'
import { weatherStone, windowGlass } from './lighting'
import { ceremonialGate, landmark, size, stoneMaterial } from './landmarks'
import type { Scenery } from './scenery'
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

  draw(scene: T.Object3D, cast = true) {
    const batch = new T.InstancedMesh(this.geometry, this.material, this.matrices.length)
    this.matrices.forEach((matrix, i) => {
      batch.setMatrixAt(i, matrix)
      batch.setColorAt(i, this.colors[i])
    })
    batch.castShadow = cast
    batch.receiveShadow = true
    scene.add(batch)
    return batch
  }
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
const wood = [0x80634a, 0x8d7050, 0x566863, 0x855f47, 0x61513e]

function buildingParts(era: string, height: Terrain['height']) {
  const masonry = surface('stone')
  const solid = (shape: T.Shape) =>
    new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5)
  const gable = new T.Shape()
  gable.moveTo(-0.5, 0).lineTo(0, 1).lineTo(0.5, 0)
  const spandrel = new T.Shape()
  spandrel.absarc(0, 0, 0.5, Math.PI, 0, true)
  spandrel.lineTo(0.5, 0.5).lineTo(-0.5, 0.5)
  return {
    era,
    shelves: era === '1930' || era === '1948' ? new Batch() : undefined,
    glass: new Batch(new T.BoxGeometry(), windowGlass()),
    shade: footprintShade(height),
    walls: new Batch(new T.BoxGeometry(), masonry),
    gables: new Batch(solid(gable).rotateY(Math.PI / 2), masonry),
    spandrels: new Batch(solid(spandrel), masonry),
    timber: new Batch(new T.BoxGeometry(), surface('boards')),
    sacks: new Batch(sackGeometry()),
    detail: new Batch(),
    limestone: new Batch(new T.BoxGeometry(), surface('limestone')),
  }
}

type Parts = ReturnType<typeof buildingParts>

function roof(b: Building, y: number, h: number, color: number, parts: Parts, gardenHouse: boolean, rng: () => number) {
  const { width: w, depth: d, at: [x, z], bearing: a } = b
  const part = local(parts.detail, x, y + h, z, a)
  const wall = local(parts.walls, x, y + h, z, a)
  const lip = rng() < 0.35 ? 0.12 : 0.035
  part(0xcab393, 0, -0.09, 0, w + lip * 2, 0.18, d + lip * 2)
  if (b.inferredForm === 'tiled') {
    const rise = Math.min(d * (0.14 + rng() * 0.04), 2.35)
    const pitch = Math.atan2(rise, d / 2)
    const run = d / 2 + 0.26
    const slope = run / Math.cos(pitch)
    const mid = rise + 0.06 - run * Math.tan(pitch) / 2
    const tile = rng() < 0.5 ? 0x98593f : 0x8e5038
    parts.gables.add(color, x, y + h, z, w, rise, d, a)
    for (const sign of [-1, 1]) {
      const t = sign * run / 2
      part(tile, 0, mid, t, w + 0.28, 0.16, slope, 0, sign * pitch)
      for (let u = -w / 2; u <= w / 2; u += 0.26)
        part(0xb57150, u, mid + 0.09, t, 0.064, 0.052, slope, 0, sign * pitch)
      for (let r = 0.36; r < run; r += 0.36)
        part(0x7e422d, 0, rise + 0.15 - r * Math.tan(pitch), sign * r, w + 0.28, 0.024, 0.046)
      part(0x614535, 0, -0.08, sign * (run - 0.075), w + 0.24, 0.15, 0.11)
    }
    part(0xbd7956, 0, rise + 0.15, 0, w + 0.33, 0.18, 0.21)
    return
  }
  if (b.kind === 'shed') {
    for (const sign of [-1, 1])
      part(0x936049, 0, d * 0.063, (sign * d) / 4, w + 0.42, 0.22, d * 0.54, 0, sign * 0.25)
    return
  }
  const finish = b.inferredFacade && finishes[b.inferredFacade]
  const parapet = finish ? finish.parapet + rng() * 0.13
    : b.inferredForm === 'shopfront' ? 0.15 + rng() * 0.07 : 0.12 + rng() * 0.56
  wall(0xae9273, 0, 0, 0, w - 0.32, 0.12, d - 0.32)
  for (const sign of [-1, 1]) {
    wall(color, 0, parapet / 2, sign * (d / 2 - 0.12), w, parapet, 0.24)
    wall(color, sign * (w / 2 - 0.12), parapet / 2, 0, 0.24, parapet, d - 0.48)
    if (finish && b.inferredFacade !== 'plain') {
      part(finish.coping, 0, parapet + 0.065, sign * (d / 2 - 0.12), w + 0.12, 0.13, 0.36)
      part(finish.coping, sign * (w / 2 - 0.12), parapet + 0.065, 0, 0.36, 0.13, d - 0.6)
    }
  }
  if (gardenHouse) {
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 36; i++)
        part(color, (i - 17.5) * (w - 0.3) / 35, parapet + 0.12, sign * (d / 2 - 0.12), 0.25, 0.24, 0.24)
      for (let i = 1; i < 23; i++)
        part(color, sign * (w / 2 - 0.12), parapet + 0.12, (i - 11.5) * d / 23, 0.24, 0.24, 0.25)
    }
    return
  }
  if (!b.inferredFacade && !b.inferredForm && w > 8 && d > 6 && b.kind !== 'hospital' && rng() < 0.18) {
    const u = (rng() < 0.5 ? -1 : 1) * (w * 0.29 - 0.34)
    const v = 1.93 - d / 2
    wall(color, u, 1.24, v, w * 0.42, 2.4, 3.2)
    part(0xd6c0a0, u, 2.52, v, w * 0.42 + 0.2, 0.16, 3.4)
    part(0x42362c, u - 0.55, 1.03, v + 1.62, 0.93, 1.94, 0.07)
    part(0x473b32, u + 0.75, 1.58, v + 1.62, 0.51, 0.58, 0.07)
  }
  if (rng() < 0.48) {
    for (const sign of [-1, 1]) {
      const u = sign * (w / 2 - 0.57)
      part(0x806749, u, -0.08, d / 2 + 0.23, 0.23, 0.14, 0.56)
      part(0x473d31, u, -0.065, d / 2 + 0.51, 0.15, 0.08, 0.02)
    }
  }
}

type Face = ReturnType<typeof local>

function arch(face: Face, u: number, top: number, edge: number, opening: number, trim: number, depth = 0.15) {
  const radius = opening / 2 + 0.09
  const count = 13
  const span = Math.PI / count
  for (let i = 0; i < count; i++) {
    const angle = (i + 0.5) * span
    const key = i === (count - 1) / 2
    face(
      key ? 0xe6d3b3 : trim,
      u + Math.cos(angle) * radius,
      top + Math.sin(angle) * radius,
      edge + 0.057 + (i % 2) * 0.006,
      key ? 0.29 : 0.19,
      2 * (radius + 0.045) * Math.tan(span / 2),
      key ? depth + 0.06 : depth,
      angle,
    )
  }
}

type Bay = {
  u: number
  edge: number
  floor: number
  top: number
  width: number
  shutter: number
  kind: 'shop' | 'cloth' | 'closed' | 'door' | 'window'
}

function joinery(face: Face, boards: Face, glass: Face, bay: Bay, rng: () => number) {
  const { u, edge, floor, top, width, shutter, kind } = bay
  const h = top - floor
  const mid = (floor + top) / 2
  const store = kind === 'shop' || kind === 'cloth' || kind === 'closed'
  const window = kind === 'window'
  const back = edge - (store ? 0.72 : 0.29)
  face(0x201d19, u, mid, back, width + 0.02, h + 0.02, 0.06)
  if (kind === 'cloth' || (kind === 'shop' && rng() < 0.78)) {
    for (const sign of [-1, 1]) {
      const x = u + sign * (width / 2 - 0.14)
      boards(shutter, x, mid, back + 0.31, 0.26, h - 0.08, 0.52)
      for (const y of [floor + 0.38, top - 0.38])
        face(0x433529, x, y, back + 0.58, 0.28, 0.09, 0.045)
    }
    face(0x5a422f, u, top - 0.12, back + 0.38, width, 0.22, 0.17)
    return true
  }
  if (window && rng() < 0.57) {
    glass(0x39423f, u, mid, back + 0.04, width - 0.09, h - 0.1, 0.05)
    face(shutter, u, mid, back + 0.1, 0.064, h, 0.07)
    for (const sign of [-1, 1])
      face(shutter, u, mid + sign * h / 6, back + 0.1, width, 0.046, 0.07)
    if (rng() < 0.5) {
      for (const sign of [-1, 1]) {
        const x = u + sign * (width * 0.75 + 0.055)
        boards(shutter, x, mid, edge + 0.07, width * 0.48, h, 0.082)
        for (const y of [floor + 0.23, top - 0.23])
          face(0x413b30, x, y, edge + 0.12, width * 0.44, 0.055, 0.03)
      }
    }
    return false
  }
  for (const sign of [-1, 1]) {
    const x = u + sign * width / 4
    boards(shutter, x, mid, back + 0.086, width / 2 - 0.028, h - 0.048, 0.086)
    for (const y of [floor + h * 0.18, top - h * 0.18])
      face(0x473a2d, x, y, back + 0.149, width / 2 - 0.061, 0.086, 0.056)
  }
  if (!window) {
    face(0x292620, u - 0.055, floor + 1.13, back + 0.15, 0.3, 0.068, 0.07)
    face(0x53483b, u - 0.075, floor + 1.07, back + 0.21, 0.052, 0.16, 0.06)
  }
  return false
}

function clothShelves(face: Face, boards: Face, edge: number) {
  const dyes = [0x93523b, 0xa4906c, 0x40535a, 0x765844, 0xc8b796]
  for (const x of [-0.77, -0.2])
    boards(0x60432c, x, 1.09, edge - 0.48, 0.055, 2.25, 0.34)
  for (let i = 0; i < 4; i++) {
    const y = 0.53 + i * 0.51
    face(0x765037, -0.48, y, edge - 0.49, 0.56, 0.042, 0.35)
    for (let j = 0; j < 4 - i % 3; j++)
      face(dyes[(i * 2 + j) % dyes.length], -0.48 + 0.013 * j, y + 0.065 + 0.084 * j, edge - 0.5,
        0.44 - 0.012 * j, 0.086, 0.31)
  }
}

function shopShelves(shelf: Face, { u, edge, top, width, shutter }: Bay, bay: number) {
  for (let i = -2; i <= 2; i++) {
    const angle = i * Math.PI / 6
    shelf(shutter, u - Math.sin(angle) * width / 4, top + Math.cos(angle) * width / 4,
      edge - 0.28, 0.045, width / 2, 0.09, angle)
  }
  const cloth = [0xb6905d, 0x8d4737, 0x425855, 0x784337, 0xb6a383, 0x776040]
  for (const side of [-1, 1])
    shelf(0x644733, u + side * 0.79, 1.02, edge - 0.47, 0.065, 2.19, 0.41)
  for (let row = 0; row < 4; row++) {
    const y = 0.39 + row * 0.49
    shelf(0x8a6544, u, y, edge - 0.47, 1.53, 0.046, 0.4)
    for (let col = -1; col <= 1; col++) {
      const n = 1 + col + bay * 5 + row * 3
      const x = u + col * 0.49
      if (n % 5 === 0) continue
      for (let i = 0; i < 2 + n % 3; i++)
        shelf(cloth[(n + i) % cloth.length], x + 0.012 * i, y + 0.072 + i * 0.096, edge - 0.46 + 0.015 * i,
          0.44 - 0.014 * i, 0.096, 0.34)
    }
  }
}

function sackGeometry() {
  const profile = [[0, 0], [0.38, 0], [0.48, 0.13], [0.49, 0.4], [0.42, 0.68],
    [0.22, 0.81], [0.09, 0.84], [0.1, 0.88], [0.19, 0.98], [0, 0.93]]
  const mesh = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 12)
  const pos = mesh.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
    const fold = 1 + 0.1 * Math.sin(5 * Math.atan2(x, z) + 3 * y)
    pos.setXYZ(i, x * fold - 0.12 * y ** 3, y, z * fold)
  }
  mesh.computeVertexNormals()
  return mesh
}

function shopBrackets(face: Face, bay: Bay) {
  for (const sign of [-1, 1]) {
    const x = bay.u + sign * (bay.width / 2 + 0.24)
    face(0x604530, x, 3.03, bay.edge + 0.55, 0.082, 0.1, 1.18)
    face(0x70543d, x, 2.65, bay.edge + 0.47, 0.074, 0.08, 1.14, 0, -0.64)
    face(0x534433, x, 2.64, bay.edge + 0.06, 0.105, 0.9, 0.1)
  }
}

function stall(face: Face, boards: Face, goods: Face, bay: Bay, awning: boolean, rng: () => number) {
  const { u, edge } = bay
  if (awning) {
    const cloth = [0x8d4630, 0xc6ab71, 0x736f52][Math.floor(rng() * 3)]
    face(cloth, u, 2.85, edge + 1.13, 3.31, 0.075, 2.35, 0, 0.18)
    face(cloth, u, 2.55, edge + 2.26, 3.31, 0.28, 0.075)
    for (const sign of [-1, 1]) face(0x705039, u + sign * 1.54, 1.13, edge + 2.18, 0.08, 3.04, 0.08)
    for (let j = -3; j <= 3; j++)
      face(0xe1c18c, u + j * 0.46, 2.89, edge + 1.13, 0.055, 0.015, 2.34, 0, 0.18)
  }
  if (!awning && rng() < 0.42) return
  const center = u + (rng() < 0.5 ? -0.35 : 0.35)
  const stand = edge + (awning ? 0.65 : -0.29)
  if (rng() < 0.5) {
    const fabric = [0x7a3728, 0x385052, 0xe2cda4, 0x805843]
    boards(0x704f35, center, 0.33, stand, 0.93, 0.81, 0.58)
    face(0x966943, center, 0.76, stand, 1, 0.074, 0.63)
    const count = 2 + Math.floor(rng() * 4)
    for (let j = 0; j < count; j++) {
      const cloth = fabric[Math.floor(rng() * fabric.length)]
      face(cloth, center + rng() * 0.09 - 0.045, 0.84 + j * 0.083, stand, 0.82 - j * 0.03, 0.083, 0.51)
    }
  } else {
    for (let j = 0; j < (awning ? 4 : 2); j++) {
      const u0 = center - 0.26 + (j % 2) * 0.53
      const t0 = stand + Math.floor(j / 2) * 0.54
      goods(j % 2 ? 0xae8d5c : 0xc4a97b, u0, -0.07, t0, 0.53, j % 2 ? 0.84 : 0.93, 0.54)
    }
  }
}

function groundOpenings(b: Building, gardenHouse: boolean, rng: () => number) {
  if (gardenHouse) return {
    door: { width: 1.28, floor: 0.9, top: 4 },
    window: { width: 1.12, floor: 1.78, top: 4 },
  }
  if (b.inferredForm === 'institution') return {
    door: { width: 1.84, floor: -0.09, top: 3.03 },
    window: { width: 1.22, floor: 1.1, top: 3.6 },
  }
  if (b.inferredFacade && b.kind === 'house') {
    const round = b.inferredFacade === 'round'
    const plain = b.inferredFacade === 'plain'
    return {
      door: { width: plain ? 1.54 : 1.28, floor: -0.09, top: round ? 2.37 : 2.7 },
      window: { width: plain ? 0.87 : 1.18, floor: plain ? 1.38 : 0.93, top: round ? 2.38 : 2.68 },
    }
  }
  const width = 0.78 + rng() * 0.37
  const floor = 1.02 + rng() * 0.37
  const shopTop = b.inferredForm === 'shopfront' ? (b.arched ? 2.44 : 2.92) : 2.67
  return {
    door: b.kind === 'shop' ? { width: 2.29, floor: -0.09, top: shopTop } : { width: 1.34, floor: -0.09, top: 2.59 },
    window: { width, floor, top: floor + 1.36 },
  }
}

function build(b: Building, y: number, parts: Parts, scenery: Scenery) {
  const { detail, sacks, timber } = parts
  const finish = b.inferredFacade && finishes[b.inferredFacade]
  const walls = b.inferredFacade === 'lintel' ? parts.limestone : parts.walls
  let seed = scenery.seed
  for (const c of b.id) seed = Math.imul(16777619, seed ^ c.charCodeAt(0))
  const rng = random(seed)
  const {
    width: w,
    depth: d,
    bearing: a,
    at: [x, z],
    kind,
  } = b
  const part = local(detail, x, y, z, a)
  const gardenHouse = b.id === scenery.gardenHouse
  const color = weatherStone(gardenHouse ? 0xefe2ca : stone[Math.floor(rng() * stone.length)], seed)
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
  if (kind === 'ruin') {
    const h = 0.5 + rng() * 1.3
    walls.add(color, x, y + (h - 1.6) / 2, z, w, h + 1.6, d, a)
    return
  }
  const shop = kind === 'shop'
  const shopfront = b.inferredForm === 'shopfront'
  const institution = b.inferredForm === 'institution'
  const levels = b.inferredForm === 'twoStorey' ? 2 : 1
  const arched = shopfront ? b.arched : shop && rng() > 0.56
  const h = shopfront ? 3.92 + rng() * 0.2
    : kind === 'hospital' || gardenHouse ? 5.1
    : levels === 2 ? 3.55 + rng() * 0.45
    : (arched ? 4.21 : 3.55) + rng() * 0.94
  roof(b, y, levels * h, color, parts, gardenHouse, rng)
  const trim = finish?.coping ?? (institution || shopfront ? 0xe0cbaa : rng() < 0.36 ? color : 0xe1c9a3)
  const palette = finish?.shutters ?? wood
  const shutter = palette[Math.floor(rng() * palette.length)]
  const openings = groundOpenings(b, gardenHouse, rng)
  const upperWindow = { width: 1.14, floor: 0.86, top: b.inferredFacade === 'round' ? 2.43 : 2.8 }
  const wallDepth = 0.35
  const frontDepth = shop ? 0.79 : wallDepth
  const bottom = 0.41
  const ceiling = h - 0.18
  const spacing = b.inferredFacade === 'plain' ? 5.2
    : kind === 'hospital' || levels === 2 ? 3.2 : 3.3 + rng() * 1.45
  for (let level = 0; level < levels; level++) {
    for (let side = 0; side < 4; side++) facade(level, side)
  }
  function facade(level: number, side: number) {
    const upper = level > 0
    const baseY = y + level * h
    const angle = a + (side * Math.PI) / 2
    const length = side % 2 ? d : w
    const edge = (side % 2 ? w : d) / 2
    const face = local(detail, x, baseY, z, angle)
    const glass = local(parts.glass, x, baseY, z, angle)
    const wall = local(walls, x, baseY, z, angle)
    const boards = local(timber, x, baseY, z, angle)
    const goods = local(sacks, x, baseY, z, angle)
    // The return in JNF 025765 has a shop opening down to the pavement.
    const cornerShop = parts.era === '1948' && b.id === 'garden-east.0.3' && side === 3
    const frontage = (side === 0 && shop) || cornerShop
    if (upper) {
      face(0x94765a, 0, -0.22, edge, length + 0.18, 0.09, 0.22)
      face(trim, 0, -0.08, edge, length + 0.3, 0.22, 0.32)
    }
    if (upper || institution || (shopfront && frontage) || b.inferredFacade === 'lintel') {
      face(trim, 0, h - 0.12, edge, length + 0.17, 0.15, 0.21)
      face(0xb09373, 0, h - 0.25, edge, length + 0.1, 0.1, 0.14)
    }
    if (b.id === scenery.goodsShed && side === 0) {
      wall(color, 0, 1.25, edge - 0.2, w, 5.5, 0.4)
      for (const bay of [-6.8, 0, 6.8]) {
        face(trim, bay, 3.34, edge, 4.12, 0.28, 0.42)
        for (const sign of [-1, 1]) {
          const u = bay + sign * 0.86
          boards(0x725239, u, 1.8, edge + 0.07, 1.69, 2.82, 0.13)
          for (const y of [0.72, 2.91]) face(0x4d3c2e, u, y, edge + 0.16, 1.71, 0.14, 0.08)
          face(0x58432e, u, 1.82, edge + 0.16, 2.65, 0.14, 0.08, sign * 0.96)
          face(trim, bay + sign * 1.85, 1.8, edge, 0.24, 2.82, 0.34)
        }
      }
      return
    }
    if (gardenHouse) {
      face(trim, 0, h - 0.26, edge, length + 0.18, 0.14, 0.23)
      face(trim, 0, 0.78, edge, length + 0.12, 0.1, 0.16)
      for (const sign of [-1, 1])
        for (let course = 0; course < 12; course++) {
          const width = course % 2 ? 0.38 : 0.55
          face(trim, sign * (length - width) / 2, 0.61 + course * 0.36, edge, width, 0.34, 0.13)
        }
    }
    const depth = side === 0 || cornerShop ? frontDepth : wallDepth
    const center = edge - depth / 2
    const n = cornerShop ? 1 : gardenHouse ? (side % 2 ? 3 : 5)
      : frontage && shopfront ? Math.round(length / 3.6)
      : institution && side === 0 ? 2 * Math.floor(length / 6.4) + 1
      : Math.max(1, Math.floor(length / (frontage ? 3.5 : spacing)))
    const entrance = Math.floor(n / 2)
    const left = -length / 2 + (side === 3 ? frontDepth : side === 1 ? wallDepth : 0)
    const right = length / 2 - (side === 1 ? frontDepth : side === 3 ? wallDepth : 0)
    let cursor = left, baseStart = left
    function pier(end: number) {
      const u = (end + cursor) / 2
      wall(color, u, (ceiling + bottom) / 2, center, end - cursor, ceiling - bottom, depth)
    }
    function base(end: number) {
      if (upper) wall(color, 0, bottom / 2, center, end - baseStart, bottom, depth)
      else wall(0xaf9575, (end + baseStart) / 2, bottom - 1, center + 0.012, end - baseStart, 2, depth + 0.024)
    }
    for (let i = 0; i < n; i++) {
      const door = !upper && (frontage || (side === 0 && i === entrance))
      if (!gardenHouse && !institution && !upper && !door && side && rng() < 0.48) continue
      const u = gardenHouse && !side ? (i - entrance) * w * 0.173 : left + (right - left) * ((i + 0.5) / n)
      const { width: opening, floor, top } = upper ? upperWindow : door ? openings.door : openings.window
      const mid = (top + floor) / 2
      pier(u - opening / 2)
      cursor = u + opening / 2
      const roundHead = (frontage && shopfront && arched) || (institution && door)
        || (b.inferredFacade === 'round' && !shop && side === 0 && (door || levels === 2))
      const head = roundHead ? top + opening / 2 : top
      wall(color, u, (head + ceiling) / 2, center, opening, ceiling - head, depth)
      if (roundHead) {
        const spandrel = local(parts.spandrels, x, baseY, z, angle)
        spandrel(color, u, top, center, opening, opening, depth)
        face(0x282420, u, top + opening / 4, edge - depth + 0.05, opening, opening / 2, 0.05)
        boards(shutter, u, top, center, opening, 0.14, depth - 0.08)
        arch(face, u, top, edge, opening, trim)
        if (finish && !shop) {
          for (const theta of [-Math.PI / 4, 0, Math.PI / 4])
            face(shutter, u - Math.sin(theta) * opening / 4, top + Math.cos(theta) * opening / 4,
              edge - 0.21, 0.046, opening / 2, 0.055, theta)
        }
      }
      if (door) {
        base(u - opening / 2)
        baseStart = cursor
        wall(0xaf9575, u, floor - 0.75, center, opening, 1.5, depth)
        if (gardenHouse) {
          for (const sign of [-1, 1]) {
            face(trim, u + sign * 0.91, 1.33, edge + 0.34, 0.09, 0.08, 0.76)
            for (let j = 0; j < 4; j++)
              face(trim, u + sign * 0.91, 0.92, edge + 0.11 + j * 0.19, 0.063, 0.82, 0.063)
          }
          for (let step = 0; step < 6; step++) {
            const rise = (step + 1) * 0.15
            face(0xcab393, u, rise / 2 - 0.16, edge + (5.5 - step) * 0.28, 1.96, rise + 0.32, 0.28)
          }
        }
      } else {
        wall(color, u, (floor + bottom) / 2, center, opening, floor - bottom, depth)
      }
      for (const sign of [-1, 1])
        face(trim, u + sign * (opening / 2 + 0.083), mid, edge - 0.13, 0.18, top - floor, 0.36)
      if (b.inferredFacade === 'lintel' && door && !shop) {
        for (const sign of [-1, 1]) {
          for (let row = 0; row < 8; row++) {
            const width = row % 2 ? 0.28 : 0.44
            wall(trim, u + sign * (opening + width) / 2, floor + (row + 0.5) * (top - floor) / 8,
              edge + 0.04, width, (top - floor) / 8 - 0.012, 0.13)
          }
        }
        face(trim, u, top + 0.25, edge + 0.08, opening + 0.95, 0.12, 0.37)
      }
      if ((frontage && shopfront) || cornerShop || (institution && door)) {
        for (const sign of [-1, 1]) {
          const jamb = u + sign * (opening / 2 + 0.12)
          wall(0xb89c7e, jamb, 0.12, edge, 0.41, 0.86, 0.31)
          face(trim, jamb, top - 0.085, edge, 0.42, 0.17, 0.33)
        }
      }
      if (!roundHead) {
        if (frontage && arched) arch(face, u, top, edge, opening, trim)
        face(trim, u, top + 0.1, edge + 0.04, opening + 0.49, 0.22, 0.18)
      }
      face(0xb29977, u, floor - 0.058, center + 0.08, opening + 0.46, 0.16, depth + 0.21)
      if (gardenHouse) {
        for (const sign of [-1, 1])
          face(trim, u + sign * (opening / 2 - 0.037), top - 0.036, edge - 0.115, 0.18, 0.11, 0.35, sign * -0.65)
      }
      if (gardenHouse && !door) {
        glass(0x292420, u, mid, edge - 0.24, opening, top - floor, 0.07)
        for (const offset of [-0.18, 0, 0.18])
          face(0x625549, u + offset, mid, edge - 0.13, 0.025, top - floor, 0.032)
        face(0x705e4a, u, top - 0.46, edge - 0.12, opening, 0.05, 0.04)
        continue
      }
      if (cornerShop) {
        face(0x271e17, u, mid, edge - 0.73, opening, top - floor, 0.06)
        boards(0x634533, u, 0.91, edge - 0.13, opening, 0.12, 0.74)
        for (const sign of [-1, 1]) {
          boards(shutter, u + sign * 1.01, mid, edge - 0.32, 0.22, top - floor, 0.59)
          boards(0x584331, u + sign * 0.8, 0.39, edge, 0.08, 0.95, 0.08)
        }
        continue
      }
      const firstShop = b.id === scenery.clothShop && frontage
      const shopKind = firstShop && i === entrance ? 'cloth' : firstShop && i === 0 ? 'closed' : 'shop'
      const bay: Bay = {
        u, edge, floor, top, width: opening, shutter,
        kind: frontage ? shopKind : door ? 'door' : 'window',
      }
      const openShop = joinery(face, boards, glass, bay, rng)
      if (!openShop) continue
      if (shopfront) {
        if (parts.shelves) shopShelves(local(parts.shelves, x, baseY, z, angle), bay, i)
        continue
      }
      if (firstShop) shopBrackets(face, bay)
      if (bay.kind === 'cloth') {
        clothShelves(face, boards, edge)
        continue
      }
      if (firstShop) {
        for (const sign of [-1, 1])
          goods(sign < 0 ? 0xbca178 : 0xa6895c, u + sign * 0.27, -0.08, edge - 0.18,
            0.54, sign < 0 ? 0.86 : 0.76, 0.56)
        continue
      }
      const awning = !arched && length / n > 3.32 && rng() < 0.64
      stall(face, boards, goods, bay, awning, rng)
    }
    pier(right)
    base(right)
  }
}

function courtyard(b: Extract<Building, { inferredForm: 'courtyard' }>, terrain: Terrain['height'], parts: Parts, scenery: Scenery) {
  const { at: [x, z], bearing, court: { gate, front, parts: rectangles } } = b
  const c = Math.cos(bearing), s = Math.sin(bearing)
  const y = terrain(x - s * front, z + c * front)
  const wall = local(parts.walls, x, y, z, bearing)
  const trim = local(parts.detail, x, y, z, bearing)
  const canopy = b.court.canopy
  if (canopy) {
    const wood = local(parts.timber, x, y, z, bearing)
    const span = canopy.width / 2, pitch = 0.15
    const slope = span / Math.cos(pitch)
    const ridge = 3.39 + span / 2 * Math.tan(pitch)
    wood(0x58432f, 0, ridge - 0.16, canopy.v, 0.22, 0.28, canopy.depth)
    for (const side of [-1, 1]) {
      wood(0x897257, side * span / 2, 3.39, canopy.v, slope + 0.06, 0.16, canopy.depth, -side * pitch)
      for (let j = 1 - canopy.depth / 2; j < canopy.depth / 2; j++)
        wood(0x564435, side * span / 2, 3.27, canopy.v + j, slope, 0.12, 0.1, -side * pitch)
    }
  }
  for (const { kind, u, v, width, depth } of rectangles) {
    const at: Building['at'] = [x + c * u - s * v, z + s * u + c * v]
    if (kind !== 'post') parts.shade.add(...at, width, depth, bearing)
    if (kind === 'boundary') {
      wall(0xc4a985, u, 0.6, v, width, 3.8, depth)
      trim(0xe1caac, u, 2.55, v, width + 0.04, 0.15, depth + 0.04)
      continue
    }
    if (kind === 'post') {
      trim(0x5a4734, u, 1.24, v, width, 3.9, depth)
      continue
    }
    if (kind === 'wall') {
      const postWidth = 0.32
      const shift = Math.sign(u) * postWidth / 2
      wall(0xc2a57f, u + shift, 0.48, v, width - postWidth, 3.54, depth)
      trim(0xe2cbac, u + shift, 2.25, v, width - postWidth, 0.17, depth + 0.12)
      const post = Math.sign(u) * gate / 2 + shift
      wall(0xdac19c, post, 0.64, v, postWidth, 3.78, 0.61)
      trim(0xe2cbac, post, 2.45, v, 0.47, 0.17, 0.73)
      continue
    }
    const wing = kind === 'wing'
    build({
      id: b.id + '.' + kind + Math.sign(u),
      inferredFacade: b.inferredFacade,
      ...(kind === 'shop'
        ? { kind: 'shop', inferredForm: 'shopfront', arched: true } as const
        : { kind: 'house' } as const),
      at,
      width: wing ? depth : width,
      depth: wing ? width : depth,
      bearing: wing ? bearing + Math.sign(u) * Math.PI / 2 : bearing,
    }, terrain(...at), parts, scenery)
  }
  const spring = 2.53, crown = spring + gate / 2
  const fill = local(parts.spandrels, x, y, z, bearing)
  fill(0xc2a57f, 0, spring, front, gate, gate, 0.49)
  for (const side of [-1, 1])
    wall(0xc2a57f, side * (gate / 2 + 0.16), (spring + crown) / 2, front, 0.32, gate / 2, 0.49)
  wall(0xc2a57f, 0, crown + 0.14, front, gate + 0.64, 0.28, 0.49)
  arch(trim, 0, spring, front - 0.057, gate, 0xd8ba91, 0.63)
  trim(0xe2cbac, 0, crown + 0.37, front, gate + 0.82, 0.18, 0.73)
  return (px: number, pz: number) => {
    const across = (px - x) * c + (pz - z) * s
    const along = (pz - z) * c - (px - x) * s
    return rectangles.some(({ u, v, width, depth }) =>
      Math.abs(across - u) < width / 2 + 0.37 && Math.abs(along - v) < depth / 2 + 0.37)
  }
}

function enclosure(
  scene: T.Scene, b: Building, terrain: Terrain['height'], walls: Batch, detail: Batch,
  { gate: [gateLeft, gateRight], front, walls: runs }: NonNullable<Scenery['enclosure']>,
) {
  const c = Math.cos(b.bearing), s = Math.sin(b.bearing)
  const [x, z] = b.at
  const mid = (gateLeft + gateRight) / 2
  const gate = ceremonialGate(gateRight - gateLeft)
  const gx = x + c * mid - s * front, gz = z + s * mid + c * front
  gate.position.set(gx, terrain(gx, gz), gz)
  gate.rotation.y = -b.bearing
  scene.add(gate)
  for (const [left, back, right, end, railing] of runs) {
    const distance = Math.hypot(right - left, end - back)
    const n = Math.round(distance / (railing ? 3.42 : 4))
    const angle = b.bearing + Math.atan2(end - back, right - left)
    const length = distance / n
    const dx = Math.cos(angle), dz = Math.sin(angle)
    const startX = x + c * left - s * back, startZ = z + s * left + c * back
    for (let j = 0; j <= n; j++) {
      const px = startX + j * length * dx, pz = startZ + j * length * dz
      const corner = left === right && (j === n || (j === 0 && !railing))
      const portal = (j === 0 && left === gateRight) || (j === n && right === gateLeft)
      if (!corner && !portal) pier(px, pz, railing)
      if (j === n) break
      const a = px + dx * length / 2, e = pz + dz * length / 2
      const top = terrain(a, e) + (railing ? 0.19 : 1.68)
      const thick = railing ? 0.28 : 0.46
      const height = railing ? 0.54 : 2.3
      walls.add(0xc3ad89, a, top - height / 2, e, length, height, thick, angle)
      const slabs = Math.round(length / 0.68)
      for (let i = 0; i < slabs; i++) {
        const offset = length * ((i + 0.5) / slabs - 0.5)
        detail.add(i % 3 ? 0xe0cfb0 : 0xd4be9f, a + dx * offset, top + 0.06, e + dz * offset,
          length / slabs - 0.012, 0.12, thick + 0.1, angle)
      }
      if (!railing) continue
      for (const level of [0.21, 0.83])
        detail.add(0x494239, a, top + level, e, length, 0.028, 0.038, angle)
      const bars = Math.round(length / 0.2)
      for (let i = 1; i < bars; i++) {
        const t = length * i / bars
        detail.add(0x484139, px + dx * t, top + 0.53, pz + dz * t, 0.019, 0.85, 0.019, angle)
      }
    }
  }
  function pier(px: number, pz: number, railing: boolean) {
    const y = terrain(px, pz)
    const width = railing ? 0.29 : 0.57
    const h = railing ? 1.2 : 1.92
    walls.add(0xeddcbd, px, y + h / 2, pz, width, h, width, b.bearing)
    detail.add(0xcdb797, px, y + 0.06, pz, width + 0.12, 0.6, width + 0.12, b.bearing)
    detail.add(0xeadabc, px, y + h, pz, width + 0.13, 0.11, width + 0.13, b.bearing)
    if (!railing) return
    for (let k = 0; k < 4; k++) {
      const size = (width + 0.1) * (1 - k * 0.23)
      detail.add(0xe6d6bb, px, y + h + 0.1 + k * 0.055, pz, size, 0.06, size, b.bearing)
    }
  }

  return (a: number, e: number) => {
    const u = c * (a - x) + s * (e - z),
      v = c * (e - z) - s * (a - x)
    if (Math.hypot(u - mid + 1.4, v - front + 3.5) < 1.25) return true
    if (Math.abs(v - front) < 0.95 && Math.min(Math.abs(u - gateLeft), Math.abs(u - gateRight)) < 0.95) return true
    return runs.some(([l, b, r, f]) => u > l - 0.61 && u < r + 0.61 && v > b - 0.61 && v < f + 0.61)
  }
}

// The side windows in Matson 10391 have their upper shutters folded back.
function seraiShutters(parts: Parts, b: Building, y: number) {
  const [x, z] = b.at
  const boards = local(parts.timber, x, y, z, b.bearing)
  const pane = local(parts.glass, x, y, z, b.bearing)
  const edge = 5.5 * b.depth / 17 + 0.34
  for (const side of [-1, 1]) {
    const u = side * 6.52 * b.width / 17
    pane(0x34413f, u, 7.18, edge, 1.26, 2.3, 0.06)
    boards(0x534535, u, 7.18, edge + 0.05, 0.07, 2.3, 0.05)
    for (const v of [6.8, 7.56]) boards(0x534535, u, v, edge + 0.05, 1.26, 0.06, 0.05)
    for (const sign of [-1, 1]) {
      const leaf = u + sign * 1.02
      boards(0x515943, leaf, 7.18, edge - 0.08, 0.59, 2.3, 0.1)
      for (const v of [6.26, 8.1]) boards(0x403b31, leaf, v, edge, 0.58, 0.08, 0.07)
    }
  }
}

// JNF 025766 shows a masonry arch, an overhead lifting beam and a raised trough.
function coveredWell(scene: T.Scene, parts: Parts, x: number, y: number, z: number) {
  const bearing = 0.12
  const wall = local(parts.limestone, x, y, z, bearing)
  const fill = local(parts.spandrels, x, y, z, bearing)
  const detail = local(parts.detail, x, y, z, bearing)
  const stone = 0xdac7a6
  for (const sign of [-1, 1]) {
    wall(stone, sign * 0.92, 1.18, 0, 0.56, 2.76, 3)
    wall(0xb59b7c, sign * 1.82, 0.33, -1.43, 0.3, 1.46, 6.9)
    wall(0xe2cfb2, sign * 1.82, 1.1, -1.43, 0.36, 0.1, 6.96)
    wall(0xb59b7c, 0, 0.33, -1.43 + sign * 3.3, 3.34, 1.46, 0.3)
    wall(0xe2cfb2, 0, 1.1, -1.43 + sign * 3.3, 3.28, 0.1, 0.36)
  }
  fill(stone, 0, 1.67, 0, 1.28, 1.78, 3)
  wall(stone, 0, 2.66, 0, 2.46, 0.2, 3.08)
  detail(0x252722, 0, 1.31, 1.32, 1.3, 2.54, 0.08)
  const water = new T.Mesh(new T.PlaneGeometry(3.35, 6.31), new T.MeshLambertMaterial({ color: 0x52635c }))
  water.name = 'trough-water'
  water.rotation.set(-Math.PI / 2, -bearing, 0, 'YXZ')
  water.position.set(x + 1.43 * Math.sin(bearing), y + 0.96, z - 1.43 * Math.cos(bearing))
  scene.add(water)
  wall(stone, 0, 1.16, -6.06, 0.76, 3.02, 0.7)
  detail(0x4b4032, 0, 2.78, -3.76, 0.21, 0.21, 5.36)
  detail(0x493d30, 0, 1.87, -3.1, 0.04, 1.66, 0.04)
  detail(0x463b30, 0, 2.89, -0.62, 0.66, 0.26, 0.65)
  parts.shade.add(x, z, 2.5, 3.1, bearing)
  const c = Math.cos(bearing), s = Math.sin(bearing)
  return (a: number, b: number) => {
    const u = (a - x) * c + (b - z) * s
    const v = (b - z) * c - (a - x) * s
    return (Math.abs(u) < 2.34 && Math.abs(v + 1.43) < 3.82) ||
      (Math.abs(u) < 0.75 && Math.abs(v + 6.06) < 0.72)
  }
}

export function structures(scene: T.Scene, daily: T.Group, { world, height }: Terrain, annex: T.Group, cloth?: T.Group) {
  const { scenery } = world.config
  const { annex: plan, clothShop, counterOffset } = scenery
  const parts = buildingParts(world.era, height)
  const { walls, detail, timber, sacks, limestone, shade } = parts
  const footprints: ((x: number, z: number) => boolean)[] = []
  for (const b of world.buildings) {
    if (b.inferredForm === 'courtyard') {
      footprints.push(courtyard(b, height, parts, scenery))
      continue
    }
    const [x, z] = b.at,
      y = height(x, z)
    let { width, depth } = b
    const kind = b.id === scenery.railwayHouse ? 'railwayHouse' : b.kind
    if (kind === 'mosque' || kind === 'residence' || kind === 'gabled' ||
        kind === 'palace' || kind === 'station' || kind === 'waterTower' || kind === 'railwayHouse') {
      if (b.id === scenery.enclosure?.building)
        footprints.push(enclosure(scene, b, height, limestone, detail, scenery.enclosure))
      const model = landmark(kind, width, depth, scenery.ottomanFlag)
      model.position.set(x, y, z)
      model.rotation.y = -b.bearing
      if (b.id === scenery.mosque) {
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
      const footprint = size(kind, width, depth)
      width = footprint[0]
      depth = footprint[1]
    } else build(b, y, parts, scenery)
    const c = Math.cos(b.bearing),
      s = Math.sin(b.bearing)
    if (kind === 'palace') {
      if (world.era === '1930') seraiShutters(parts, b, y)
      const unit = depth / 17
      shade.add(x + s * 1.5 * unit, z - c * 1.5 * unit, width, 14 * unit, b.bearing)
      shade.add(x - s * 7 * unit, z + c * 7 * unit, width * 9.16 / 17, 3 * unit, b.bearing)
    } else {
      const plinth = kind === 'mosque' ? 1.05 : 0
      shade.add(x, z, width + plinth, depth + plinth, b.bearing)
    }
    if (cloth && b.id === clothShop) {
      const inset = depth / 2 + counterOffset
      const a = x - inset * s, e = z + inset * c
      cloth.position.set(a, height(a, e) - 0.016, e)
      cloth.rotation.y = -b.bearing
      cloth.traverse(mesh => { mesh.castShadow = mesh.receiveShadow = true })
      scene.add(cloth)
    }
    footprints.push((u, v) => {
      const across = (u - x) * c + (v - z) * s,
        along = (v - z) * c - (u - x) * s
      if (
        b.id === scenery.mosque &&
        Math.abs(across - plan.x) < plan.width / 2 + 0.37 &&
        Math.abs(along - plan.z) < plan.depth / 2 + 0.37 &&
        (across > plan.x + plan.width / 2 - plan.roomWidth - 0.37 ||
          Math.abs(along - plan.z) > plan.depth / 2 - plan.wallDepth - 0.37)
      )
        return true
      if (b.id === clothShop && Math.abs(across) < 1.18 && along > 0 && along < depth / 2 + counterOffset + 1.15)
        return true
      if (b.id === scenery.gardenHouse && Math.abs(across) < 1.2 && along > 0 && along < depth / 2 + 2.05)
        return true
      if (b.kind === 'mosque') return Math.abs(across) < width / 2 + 0.82 && Math.abs(along) < depth / 2 + 0.82
      return (
        Math.abs(across) < width / 2 + 0.37 &&
        along > -depth / 2 - 0.37 &&
        along < depth / 2 + (b.kind === 'shop' && b.inferredForm !== 'shopfront' ? 1.18 : 0.37)
      )
    })
  }
  for (const [x, z] of world.wells) {
    const y = height(x, z)
    if (world.era === '1948' && x === 647.88 && z === 813.79) {
      footprints.push(coveredWell(scene, parts, x, y, z))
      continue
    }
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
  shade.draw(scene)
  parts.glass.draw(scene)
  timber.draw(scene)
  sacks.draw(scene)
  limestone.draw(scene)
  walls.draw(scene)
  detail.draw(scene)
  parts.gables.draw(scene)
  parts.spandrels.draw(scene)
  parts.shelves?.draw(daily)
  return (x: number, z: number) => footprints.some((hit) => hit(x, z))
}
