import * as T from 'three'
import type { Scenery } from './scenery'
import type { Tailoring } from './tailoring'

export function portrait({ attach, panel, joint }: Tailoring, outfit: Scenery['outfits'][string]) {
  const { skin, hair, hat, linen } = outfit
  const beard = hair === 'beard'
  const dark = outfit.hairColor
  const shade = new T.Color(skin).multiplyScalar(0.64)
  const lip = new T.Color(skin).lerp(new T.Color(0x612820), 0.55)
  const deep = new T.Color(linen).multiplyScalar(0.62)
  const oval = (x: number, y: number, z: number) => new T.SphereGeometry(1, 6, 3).scale(x, y, z)
  const head = panel([
    [beard ? -9 : 14, 17, 24, 49], [beard ? 1 : 21, 42, 48, 37], [34, 61, 63, 22],
    [52, 69, 80, 10], [68, 74, 91, 1], [91, 79, 96, -2], [108, 80, 94, -6],
    [122, 82, 97, -5], [139, 83, 101, -7], [158, 83, 102, -7], [183, 80, 98, -7],
  ], 20, (row, col) => {
    if ((row >= 6 && col >= 5) || (col >= 7 && row >= 4) || (row >= 8 && col >= 4)) return dark
    if (beard && (row <= 2 || (row <= 4 && col >= 3))) return dark
    if (row === 6 && col > 0 && col < 3) return shade
    return skin
  }, ({ point, angle, row }) => {
    if ((hat === 'keffiyeh' || hat === 'headscarf') && row >= 8) {
      point.z *= 0.78
      point.x *= 0.88
    }
    if (row <= 4) point.x *= hair === 'shaven' ? 0.91 : beard ? 1.06 : 1
    if (Math.cos(angle) > 0) {
      point.z += 6 * Math.sin(2 * angle) ** 2
      if (row === 6) point.z -= 3 * Math.sin(3 * angle) ** 2
    }
  })
  attach('head', head)
  attach('torso', new T.CylinderGeometry(52, 61, 135, 9).translate(0, 456, -14), skin)
  const nose = panel([[63, 6, 6, 94], [70, 15, 13, 98], [77, 12, 16, 99],
    [87, 10, 12, 94], [121, 8, 5, 89]], 8, row => row < 1 ? shade : skin)
  attach('head', nose)
  for (const side of [-1, 1]) {
    if (hat !== 'keffiyeh' && hat !== 'headscarf') attach('head', oval(12, 24, 14).translate(side * 80, 86, -8), skin)
    const eye = (shape: T.BufferGeometry, x: number, y: number, z: number, tint: T.ColorRepresentation) =>
      attach('face', shape.rotateY(side * 0.29).translate(side * x, y - 72, z - 115), tint)
    eye(oval(16, 6.5, 6), 33, 105, 83, 0xc9b7a0)
    eye(oval(5.8, 6, 4), 32, 105, 88, 0x271c16)
    eye(oval(17, 2.1, 6), 33, 109, 84, dark)
    eye(oval(21, 4, 7).rotateZ(side * (beard ? 0.04 : -0.05)), 34, 119, 85, dark)
    if (hair !== 'shaven')
      eye(oval(18, 6, 7).rotateZ(-side * 0.28), 15, 56, 93, dark)
  }
  attach('face', oval(23, 3, 5).translate(0, -26, -26), lip)
  attach('face', oval(22, 1.6, 5).translate(0, -23, -25), 0x512b23)
  if (hat === 'fez') {
    const fez = panel([[148, 85, 104], [151, 91, 109], [160, 90, 109], [250, 75, 91],
      [255, 70, 86], [256, 0, 0]], 16, row => row <= 1 ? 0x51201d : 0x852d28)
    attach('head', fez.translate(0, 0, -7))
    const tassel = new T.CatmullRomCurve3([new T.Vector3(0, 260, 0), new T.Vector3(76, 255, -16),
      new T.Vector3(86, 224, -24), new T.Vector3(94, 162, -30)])
    attach('head', new T.TubeGeometry(tassel, 8, 4, 5), dark)
    attach('head', new T.CylinderGeometry(5, 9, 42, 7).rotateZ(0.1).translate(95, 167, -30), dark)
  } else if (hat === 'turban') {
    const folds = panel([[145, 81, 102], [151, 102, 117], [162, 112, 122], [173, 114, 124],
      [178, 109, 120], [181, 112, 124], [194, 115, 123], [209, 109, 116],
      [213, 102, 110], [218, 100, 107], [232, 78, 92], [241, 36, 51], [243, 0, 0]],
    12, row => [0, 4, 8].includes(row) ? deep : linen, ({ point, row, angle }) => {
      point.y += Math.sin(angle) * (row < 5 ? -9 : row < 9 ? 7 : 0)
      point.z -= 6
    })
    attach('head', folds)
  } else if (hat === 'pith') {
    const helmet = panel([[142, 161, 186], [148, 163, 187], [161, 111, 132],
      [174, 112, 131], [196, 106, 126], [229, 80, 97], [246, 38, 52], [249, 0, 0]],
    20, row => row === 0 || row === 3 ? deep : linen,
    ({ point, row, angle }) => {
      point.z -= 7
      if (row < 2) point.y -= 13 * Math.cos(angle) ** 2
    })
    attach('head', helmet)
    attach('head', new T.SphereGeometry(1, 8, 4).scale(14, 6, 14).translate(0, 252, -7), deep)
  } else if (hat === 'service-cap') {
    const crown = panel([[138, 87, 105], [143, 92, 111], [164, 94, 114],
      [178, 109, 131], [202, 112, 134], [213, 101, 123], [218, 0, 0]],
      20, row => row < 2 ? 0x413832 : outfit.cloth, ({ point, row }) => {
        if (row >= 3) point.y += point.z * 0.11
      })
    attach('head', crown.translate(0, 0, -6))
    attach('head', oval(87, 5, 66).rotateX(0.17).translate(0, 136, 83), 0x382f2a)
    attach('head', oval(12, 14, 4).translate(0, 174, 118), 0xb79951)
  } else if (hat === 'felt') {
    const felt = panel([[146, 142, 165], [150, 143, 167], [158, 93, 112],
      [165, 92, 111], [184, 91, 109], [233, 81, 99], [243, 54, 74], [245, 0, 0]],
    20, row => row === 3 || row === 4 ? dark : linen, ({ point, angle, row }) => {
      point.z -= 7
      if (row > 4) point.y -= 12 * Math.cos(angle * 2) ** 2
    })
    attach('head', felt)
  } else {
    const hood = panel([[-184, 228, 211], [-87, 210, 181], [-42, 163, 147], [22, 119, 128],
      [122, 99, 123], [146, 97, 116], [156, 100, 117], [158, 103, 120],
      [168, 103, 120], [170, 99, 117], [174, 100, 117], [176, 103, 120],
      [186, 103, 120], [188, 101, 118], [193, 98, 114], [222, 81, 98], [239, 40, 58], [242, 0, 0]],
    12, row => hat === 'headscarf'
      ? [0, 6, 13].includes(row) ? deep : linen
      : [7, 8, 11, 12].includes(row) ? dark : [0, 6, 13].includes(row) ? deep : linen,
    ({ point, angle, row, width, depth }) => {
      if (row < 5) {
        const opening = [0.51, 0.63, 0.69, 0.77, 0.63][row]
        const theta = opening + angle * (1 - opening / Math.PI)
        const fold = 1 + (5 - row) * 0.018 * Math.sin(theta * 9)
        point.set(width * fold * Math.sin(theta),
          point.y + Math.min(1, (5 - row) / 4) * (45 * Math.sin(theta) ** 2 + 9 * Math.sin(theta * 5)),
          depth * fold * Math.cos(theta))
      }
      point.z -= 8
    })
    const { joints, weights, position } = attach('head', hood)
    const torso = joint('torso')
    for (let i = 0; i < position.count; i++) {
      const blend = T.MathUtils.smoothstep(position.getY(i), 1.4, 1.57)
      joints.setY(i, torso)
      weights.setXY(i, blend, 1 - blend)
    }
  }
}
