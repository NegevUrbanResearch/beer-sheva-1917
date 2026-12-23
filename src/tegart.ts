import * as T from 'three'
import { footprintShade, surface } from './facades'
import { windowGlass } from './lighting'
import { Batch } from './structures'
import { tegartPlan } from './tegartPlan'
import type { Height, World } from './world'

type Plan = NonNullable<World['config']['tegart']>

export function policeStation(scene: T.Scene, height: Height, plan: Plan) {
  const { at: [x, z], bearing, width, depth } = plan
  const { wing, passage, towers, rear } = tegartPlan(plan)
  const fort = new T.Group()
  fort.position.set(x, height(x, z), z)
  fort.rotation.y = -bearing
  scene.add(fort)
  const stone = new Batch(new T.BoxGeometry(), surface('limestone'))
  const detail = new Batch()
  const trim = new Batch(new T.BoxGeometry(), surface('limestone'))
  const fittings = new Batch()
  const glass = new Batch(new T.BoxGeometry(), windowGlass())
  const c = Math.cos(bearing), s = Math.sin(bearing)
  const ground = (u: number, v: number) => height(x + c * u - s * v, z + s * u + c * v) - fort.position.y
  const contact = footprintShade(ground)
  const w = width / 2, d = depth / 2
  const cream = 0xdac9ac, buff = 0xc1aa8b, coping = 0xebdabe, shade = 0x282626
  const solids: { u: number, v: number, halfWidth: number, halfDepth: number }[] = []

  function block(u: number, v: number, a: number, b: number, h: number, color: number) {
    contact.add(u, v, a + 0.16, b + 0.16)
    solids.push({ u, v, halfWidth: a / 2 + 0.36, halfDepth: b / 2 + 0.36 })
    stone.add(color, u, h / 2 - 0.8, v, a, h + 1.6, b)
    stone.add(0xa08c71, u, -0.16, v, a + 0.16, 1.62, b + 0.16)
    detail.add(0xb7a58b, u, h + 0.04, v, a + 0.18, 0.14, b + 0.18)
    for (const sign of [-1, 1]) {
      const side = u + sign * (a / 2 - 0.16), end = v + sign * (b / 2 - 0.16)
      stone.add(color, side, h + 0.38, v, 0.32, 0.64, b)
      stone.add(color, u, h + 0.38, end, a - 0.64, 0.64, 0.32)
      detail.add(coping, side, h + 0.75, v, 0.39, 0.1, b + 0.07)
      detail.add(coping, u, h + 0.75, end, a - 0.71, 0.1, 0.39)
    }
  }

  function row(u: number, v: number, angle: number, level: number, length: number, count: number,
               aperture = 0.84, rise = 1.47) {
    const c = Math.cos(angle), s = Math.sin(angle)
    for (let i = 0; i < count; i++) {
      const offset = length * ((i + 0.5) / count - 0.5)
      const a = u + c * offset, b = v + s * offset
      detail.add(shade, a, level, b, aperture, rise, 0.045, angle)
      stone.add(buff, a, level - rise / 2 - 0.075, b, aperture + 0.32, 0.15, 0.36, angle)
      stone.add(coping, a, level + rise / 2 + 0.09, b, aperture + 0.45, 0.18, 0.4, angle)
      const sill = level - rise / 2, lintel = level + rise / 2
      glass.add(i % 3 ? 0x465253 : 0x404b4d, a, level, b, aperture - 0.07, rise - 0.08, 0.07, angle)
      if (aperture > 0.6) {
        fittings.add(0x796d59, a, level + 0.14 * rise, b, aperture, 0.045, 0.12, angle)
        trim.add(coping, a, sill - 0.04, b, aperture + 0.4, 0.094, 0.48, angle)
        trim.add(0xc2ac8c, a, lintel + 0.195, b, aperture + 0.51, 0.055, 0.47, angle)
      }
      for (const sign of [-1, 1]) {
        const reveal = sign * (aperture / 2 - 0.025)
        fittings.add(0x756754, a + c * reveal, level, b + s * reveal, 0.052, rise, 0.19, angle)
        const jamb = sign * (aperture / 2 + 0.08)
        stone.add(cream, a + c * jamb, level, b + s * jamb, 0.16, rise, 0.26, angle)
        if (aperture > 0.6) {
          const bar = sign * aperture / 6
          detail.add(0x6c6453, a + c * bar, level, b + s * bar, 0.035, rise, 0.1, angle)
        }
      }
    }
  }

  function entrance(u: number, v: number) {
    stone.add(coping, u, 3.33, v, 2.82, 0.24, 1.8)
    detail.add(shade, u, 1.24, v - 0.11, 1.93, 3.42, 0.14)
    for (let i = 0; i < 10; i++)
      detail.add(i % 2 ? 0x5c594c : 0x57544a, u - 0.8 + i * 0.178, 1.06, v - 0.19, 0.17, 2.94, 0.08)
    for (const sign of [-1, 1]) {
      stone.add(cream, u + sign * 1.08, 1.37, v - 0.11, 0.27, 3.67, 0.47)
      for (const y of [0.55, 2.26])
        detail.add(0x373934, u + sign * 0.46, y, v - 0.24, 0.83, 0.095, 0.05)
    }
  }

  const turn = Math.PI / 2
  const span = w - passage
  for (const side of [-1, 1]) {
    const mid = side * (w + passage) / 2
    block(mid, -d + wing / 2, span, wing, 8.15, cream)
    for (const level of [2.47, 6.23]) {
      row(mid, -d, 0, level, span - 4, 6)
      row(mid, -d + wing, 0, level, span - 5, 5)
    }
    const sideLength = depth - 2 * wing
    block(side * (w - wing / 2), 0, wing, sideLength, 6.88, 0xcab79c)
    row(side * w, 0, turn, 5.35, sideLength - 2, 9, 1.21, 0.74)
    row(side * w, 0, turn, 2.35, sideLength - 3, 8, 0.32, 0.85)
    row(side * (w - wing), 0, turn, 2.28, sideLength - 2, 7)
    row(side * (w - wing), 0, turn, 5.45, sideLength - 2, 7)
  }
  block(0, d - wing / 2, width, wing, 7.43, buff)
  row(0, d - wing, 0, 5.75, width - 20, 9)
  for (const side of [-1, 1]) {
    row(side * 8.4, d - wing, 0, 2.3, 13.2, 4)
    entrance(side * 12, d + 13)
    row(side * 12, d, 0, 5.6, 18, 6, 1.1, 0.67)
  }
  entrance(0, d - wing)
  stone.add(cream, -5, 8.53, d - 4.1, 8.7, 2.32, 5.1)
  detail.add(coping, -5, 9.8, d - 4.1, 9.1, 0.24, 5.49)
  row(-5, d - 6.65, 0, 8.98, 7, 3, 0.8, 0.41)

  const cap = new T.Shape()
  cap.absarc(0, 0, passage, Math.PI, 0, true)
  cap.lineTo(passage, 5.55).lineTo(-passage, 5.55).closePath()
  const arch = new Batch(new T.ExtrudeGeometry(cap, { depth: wing, bevelEnabled: false }), surface('limestone'))
  arch.add(cream, 0, 2.6, -d, 1, 1, 1)
  arch.draw(fort)
  stone.add(buff, 0, 5.47, -d - 0.12, 6.53, 0.23, 0.86)
  trim.add(coping, 0, 5.615, -d - 0.16, 6.71, 0.08, 0.88)
  for (const sign of [-1, 1]) {
    for (const u of [1.42, 2.87]) {
      trim.add(buff, sign * u, 5.08, -d - 0.115, 0.27, 0.54, 0.43)
      trim.add(cream, sign * u, 5.27, -d - 0.225, 0.36, 0.17, 0.51)
    }
    detail.add(0x403f38, sign * (passage - 0.11), 1.17, -d + 2.53, 0.09, 2.97, 2.12)
    for (const y of [0.59, 1.98])
      detail.add(0x605f54, sign * (passage - 0.16), y, -d + 2.53, 0.09, 0.13, 2.07)
  }
  for (const side of [-1, 1]) {
    stone.add(cream, side * (passage + 0.26), 1.03, -d - 0.14, 0.52, 3.14, 0.53)
    stone.add(coping, side * (passage + 0.26), 2.56, -d - 0.16, 0.62, 0.18, 0.65)
  }
  for (let i = 0; i < 19; i++) {
    const a = (i + 0.5) * Math.PI / 19
    stone.add(i % 3 ? coping : 0xd2b99a, 2.37 * Math.cos(a), 2.6 + 2.37 * Math.sin(a),
      -d - 0.11, 0.49, i === 9 ? 0.68 : 0.46, 0.46, 0, a - Math.PI / 2)
  }
  stone.add(cream, 0, 8.42, -d + wing / 2, 5.4, 0.65, wing + 0.45)
  detail.add(coping, 0, 8.87, -d + wing / 2, 5.65, 0.25, wing + 0.7)
  row(0, -d, 0, 6.35, 3.7, 3, 0.38, 1.15)

  function bastion(u: number, v: number, size: number, h: number) {
    block(u, v, size, size, h, 0xd5c09e)
    detail.add(buff, u, h - 2.52, v, size + 0.48, 0.24, size + 0.48)
    for (const sign of [-1, 1]) {
      row(u, v + sign * size / 2, 0, h - 1.18, size - 1.75, 3, 1.16, 0.44)
      row(u + sign * size / 2, v, turn, h - 1.18, size - 1.75, 3, 1.16, 0.44)
      for (const level of [2.4, 6.25]) {
        row(u, v + sign * size / 2, 0, level, size - 2.5, 2, 0.22, 0.89)
        row(u + sign * size / 2, v, turn, level, size - 2.5, 2, 0.22, 0.89)
      }
    }
  }
  bastion(...towers[0], 13.6)
  bastion(...towers[1], 10.9)

  block(...rear[0], 4.29, 0xc8b290)
  block(...rear[1], 4.46, 0xdac6a3)
  block(...rear[2], 4.12, 0xd6be98)
  block(...rear[3], 3.61, buff)
  row(w + 10, d - 11.5, 0, 2.3, 17, 5)
  row(w + 29, d + 3, turn, 2.6, 26, 8, 0.41, 0.84)
  row(14.5, d + 22, 0, 2.42, width + 21, 18, 0.47, 0.83)
  row(0, d + 13, 0, 2.15, 20, 5)
  row(29, d + 13, 0, 2.15, 28, 7)

  const court = d - wing
  for (const sign of [-1, 1]) {
    const end = sign < 0 ? w : towers[1][0] - towers[1][2] / 2
    const count = Math.ceil((end - passage) / 1.2)
    const length = (end - passage) / count
    for (let i = 0; i < count; i++) {
      const u = sign * (passage + (i + 0.5) * length), v = -d - 0.16
      fittings.add(0x927c64, u, ground(u, v) - 0.04, v, length - 0.005, 0.28, 0.29)
    }
    for (const v of [-court + 0.74, court - 0.74]) {
      const u = sign * (w - wing - 0.13)
      fittings.add(0x686557, u, 3.25, v, 0.134, 7.42, 0.134)
      for (const y of [0.49, 3.65, 6.75])
        fittings.add(0x443e35, u + sign * 0.04, y, v, 0.27, 0.082, 0.19)
    }
    const u = 7.55 * sign, v = court - 0.62, y = ground(u, v)
    solids.push({ u, v, halfWidth: 1.62, halfDepth: 0.68 })
    for (const offset of [-0.81, 0.81]) {
      trim.add(buff, u + offset, y + 0.16, v, 0.19, 0.5, 0.53)
      fittings.add(0x625046, u + offset, y + 0.6, v + 0.2, 0.09, 0.68, 0.085)
    }
    for (const offset of [-0.165, 0, 0.165])
      fittings.add(0x87664a, u, y + 0.449, v + offset, 2.45, 0.078, 0.148)
    for (const level of [0.705, 0.87])
      fittings.add(0x775740, u, y + level, v + 0.114, 2.45, 0.14, 0.09)
  }
  const step = ground(0, court - 1)
  trim.add(buff, 0, step - 0.06, court - 0.71, 3.08, 0.39, 1.38)
  trim.add(cream, 0, step + 0.205, court - 0.5, 2.82, 0.14, 0.98)
  solids.push({ u: 0, v: court - 0.71, halfWidth: 1.9, halfDepth: 1.05 })

  contact.draw(fort)
  glass.draw(fort).name = 'ground-detail'
  stone.draw(fort)
  detail.draw(fort)
  trim.draw(fort).name = 'ground-detail'
  fittings.draw(fort).name = 'ground-detail'
  return (a: number, b: number) => {
    const u = (a - x) * c + (b - z) * s, v = (b - z) * c - (a - x) * s
    return solids.some(part => Math.abs(u - part.u) < part.halfWidth && Math.abs(v - part.v) < part.halfDepth)
  }
}
