import * as T from 'three'
import { portrait } from './portrait'
import type { Scenery } from './scenery'
import { tailoring } from './tailoring'

type Outfit = Scenery['outfits'][string]

export function dress(body: T.SkinnedMesh, outfit: Outfit) {
  const kit = tailoring(body)
  const { attach, panel, joint } = kit
  const { coat, cloth, linen, sash, trousers, skin, carry } = outfit
  const dress = coat === 'dress' || coat === 'patterned-dress'
  const uniform = coat === 'uniform-shorts' || coat === 'uniform-trousers'
  const suit = coat === 'suit'
  const tailored = uniform || suit
  const long = coat === 'robe' || coat === 'cloak' || dress
  const cloak = coat === 'cloak'
  const vest = coat === 'vest'
  const outer = vest || cloak ? trousers : cloth
  const shadow = new T.Color(outer).multiplyScalar(0.65)
  const seam = new T.Color(sash).lerp(new T.Color(linen), 0.32)
  portrait(kit, outfit)

  const garment = panel(tailored ? [
    [-168, 208, 153], [-153, 208, 153], [-82, 196, 150], [0, 184, 143],
    [55, 181, 140], [68, 182, 142], [85, 181, 141], [98, 183, 142],
    [152, 180, 144], [255, 195, 156], [341, 211, 153], [420, 214, 126],
    [483, 173, 106], [497, 88, 80], [501, 73, 72], [532, 71, 70], [535, 52, 51],
  ] : [
    [0, 181, 137], [9, 188, 146], [27, 187, 146], [32, 189, 147], [38, 188, 146],
    [76, 181, 142], [85, 180, 142], [91, 180, 141], [97, 178, 139],
    [111, 182, 143], [156, 176, 140], [254, 193, 152], [341, 211, 153],
    [420, 214, 126], [483, 173, 106], [497, 88, 80], [501, 73, 72],
    [532, 71, 70], [535, 52, 51],
  ], 16, (row, col) => {
    if (tailored) {
      if (uniform && row >= 4 && row <= 6) return sash
      if (col === 0 && row >= 13) return linen
      if (suit && col === 0) return shadow
      return row === 0 ? shadow : cloth
    }
    if (coat === 'patterned-dress' && col === 0 && row > 9 && row % 2 === 0) return sash
    if (dress) return cloth
    if (row <= 8 && !(cloak && col >= 2)) return [3, 6].includes(row) ? seam : sash
    if (row >= 16) return linen
    if (col < 2 && row >= 12 && vest) return cloth
    if (cloak && col < 2) return cloth
    if (col === 0 && row >= 10) return shadow
    if (col === 2 && (cloak || vest) && row > 11) return shadow
    return outer
  }, ({ point, column, row, angle }) => {
    if (!tailored && (column === 2 || column === 14)) {
      const inset = cloak ? 0.52 : vest && row >= 11 ? 0.16 + Math.min(3, row - 11) * 0.12 : 0.41
      point.x *= inset
      point.z *= 1.405 - 0.26 * inset * inset
    }
    if (!tailored && (column === 1 || column === 15)) {
      const fraction = cloak ? 0.71 : vest ? [0, 0.12, 0.32, 0.56, 0.67][Math.max(0, Math.min(4, row - 11))] : 0.055
      point.x *= fraction + 0.06
      point.z *= 1.084 - 0.06 * fraction
    }
    if (!tailored && row <= 8) point.y += 6 * Math.sin(angle + row / 10)
    point.z -= 24
  })
  const trunk = attach('hips', garment)
  const torso = joint('torso')
  for (let i = 0; i < trunk.position.count; i++) {
    const blend = T.MathUtils.smoothstep(trunk.position.getY(i), 0.97, 1.15)
    trunk.joints.setY(i, torso)
    trunk.weights.setXY(i, 1 - blend, blend)
  }

  if (coat === 'patterned-dress') {
    for (let row = 0; row < 7; row++) {
      for (const column of [-1, 0, 1]) {
        const y = 172 + row * 17
        const z = y < 240 ? 143 : 143 - (y - 240) * 0.39
        const stitch = new T.BoxGeometry(9, 9, 3).rotateZ(Math.PI / 4)
          .translate(column * 19, y, z - Math.abs(column) * 1.5)
        attach('torso', stitch, row % 2 ? linen : sash)
      }
    }
  }

  if (tailored) {
    if (outfit.hat === 'service-cap') {
      attach('hips', new T.BoxGeometry(79, 84, 48).translate(-153, 60, 94), sash)
      attach('hips', new T.BoxGeometry(82, 24, 52).translate(-153, 86, 96), shadow)
    }
    for (const side of [-1, 1]) {
      const collar = new T.BoxGeometry(36, 54, 13).rotateZ(side * 0.47).translate(side * 43, 389, 66)
      attach('torso', collar, suit ? linen : cloth)
      if (uniform) {
        attach('torso', new T.BoxGeometry(62, 56, 8).translate(side * 91, 248, 120), cloth)
        attach('torso', new T.BoxGeometry(68, 14, 12).translate(side * 91, 275, 119), sash)
        attach('torso', new T.BoxGeometry(65, 8, 26).translate(side * 177, 335, 8), sash)
      } else {
        const lapel = new T.BufferGeometry()
        lapel.setAttribute('position', new T.Float32BufferAttribute([
          side * 58, 377, 71, side * 133, 326, 98, side * 25, 154, 137,
        ], 3))
        lapel.setIndex([0, 1, 2])
        lapel.computeVertexNormals()
        attach('torso', lapel, new T.Color(cloth).multiplyScalar(1.2))
      }
    }
    if (suit) attach('torso', new T.BoxGeometry(19, 130, 9).translate(0, 299, 115), sash)
    else attach('hips', new T.BoxGeometry(45, 29, 14).translate(0, 77, 121), 0x9d8959)
    for (const height of [260, 214, 168])
      attach('torso', new T.SphereGeometry(5, 5, 3).translate(0, height, 135), suit ? sash : 0x8d7952)
  }

  if (long) {
    const patterned = coat === 'patterned-dress'
    const skirt = panel(patterned ? [
      [-749, 261, 217], [-740, 261, 217], [-728, 259, 217], [-710, 257, 216],
      [-703, 256, 216], [-689, 255, 215], [-683, 254, 215], [-653, 251, 213],
      [-638, 250, 212], [-616, 247, 210], [-604, 246, 209], [-594, 245, 208],
      [-582, 244, 207], [-470, 232, 200], [-230, 211, 169], [-94, 202, 158], [-26, 188, 141], [18, 175, 128],
    ] : [[-749, 261, 217], [-740, 261, 217], [-728, 259, 217],
      [-470, 232, 200], [-230, 211, 169], [-94, 202, 158], [-26, 188, 141], [18, 175, 128]],
    16, (row, col) => {
      if (patterned) {
        if (row === 1 || row === 4 || row === 5 || row === 11) return sash
        if (row === 8 || row === 7 && col % 2 === 0 || row === 9 && col % 2) return seam
        return cloth
      }
      if (cloak && col < 2) return cloth
      if (col === 2 && cloak) return shadow
      return row === 1 || col === 0 ? shadow : outer
    }, ({ point, angle, row, column }) => {
      if (column === 2 || column === 14) {
        point.x *= 0.61
        point.z *= 1.31
      }
      const drape = patterned ? Math.max(0, -point.y / 107) : 7 - row
      const fold = 1 + drape * 0.009 * Math.sin(angle * 7 + 0.6)
      point.x *= fold
      point.z = point.z * fold - 24
      point.y += drape * Math.sin(angle * 3)
    })
    const { joints, weights, position } = attach('hips', skirt)
    const left = joint('foot_l'), right = joint('foot_r')
    for (let i = 0; i < position.count; i++) {
      const amount = 0.91 * T.MathUtils.smoothstep(0.85 - position.getY(i), 0, 0.71)
      const l = T.MathUtils.smoothstep(position.getX(i), -0.19, 0.19)
      joints.setY(i, left)
      joints.setZ(i, right)
      weights.setXYZ(i, 1 - amount, amount * l, amount * (1 - l))
    }
  }

  for (const side of [-1, 1]) {
    const suffix = side === 1 ? '_l' : '_r'
    if (coat === 'uniform-shorts') {
      const shorts = panel([[-345, 83, 91], [-338, 86, 94], [-322, 86, 94],
        [-190, 93, 98], [-70, 100, 106], [27, 96, 107]], 10,
      row => row === 0 ? shadow : trousers)
      attach('thigh' + suffix, shorts)
    }
    if (long) {
      const boot = panel([[-26, 56, 57], [39, 55, 53], [205, 55, 52]],
        8, () => trousers)
      attach('foot' + suffix, boot)
    }
    const wrist = new T.CylinderGeometry(29, 32, 85, 7).rotateZ(1.57)
    attach('hand' + suffix, wrist, skin)
    const sleeve = panel([[-63, 8, 8], [-35, 54, 58], [2, 73, 76], [58, 78, 82],
      [187, 68, 72], [266, 63, 65], [349, 64, 69],
      [482, 58, 58], [491, 47, 49], [528, 45, 47], [529, 26, 28]],
    8, row => tailored || dress ? cloth : row > 7 ? linen : cloak ? outer : cloth,
    ({ point }) => {
      const lower = T.MathUtils.clamp(point.y / 268, 0, 1)
      point.x += side * (47 * lower + Math.max(0, point.y - 268) * 0.102)
      point.z -= lower * 19
    }).rotateZ(-side * Math.PI / 2)
    const { joints, weights, position } = attach('arm' + suffix, sleeve)
    const elbow = joint('elbow' + suffix)
    for (let i = 0; i < position.count; i++) {
      const x = Math.abs(position.getX(i))
      const forearm = T.MathUtils.smoothstep(x, 0.39, 0.52)
      const shoulder = 1 - T.MathUtils.smoothstep(x, 0.13, 0.23)
      joints.setY(i, elbow)
      joints.setZ(i, torso)
      weights.setXYZ(i, 1 - forearm - shoulder, forearm, shoulder)
    }
  }
  if (carry === 'parcel') {
    attach('hand_r', new T.BoxGeometry(205, 162, 219).translate(-193, -44, 39), 0x926c46)
    attach('hand_r', new T.BoxGeometry(212, 170, 23).translate(-193, -44, 39), linen)
  } else if (carry === 'jug') {
    const jar = panel([[-220, 56, 56], [-131, 103, 103], [-80, 94, 94], [0, 31, 31],
      [37, 33, 33], [41, 44, 44], [43, 28, 28]], 8, () => 0xa05f3d)
    attach('hand_r', jar.rotateZ(-1.23).translate(-91, -46, 64))
    attach('hand_r', new T.TorusGeometry(54, 11, 3, 8).rotateX(1.57).translate(-121, -42, 13), 0x8c5836)
  }
  return kit.finish(long, skin, trousers, coat === 'uniform-shorts')
}
