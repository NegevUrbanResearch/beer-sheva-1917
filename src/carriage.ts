import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { civicGarden } from './garden'
import { rootShade } from './trees'
import type { Point, Terrain } from './world'

type Visible = (position: T.Vector3, radius: number, range: number) => boolean

type Models = Partial<Record<'coach' | 'donkey' | 'truck' | 'car' | 'sheep', T.Group>>

export function carriage(parent: T.Group, { height, world }: Terrain, { coach, donkey, truck, car, sheep }: Models) {
  const { square, lorry, saloon } = world.config.scenery
  const shade = (square || coach || truck || car) && rootShade()
  const parked: ReturnType<typeof place>[] = []
  function place(model: T.Object3D, [x, z]: Point, bearing: number, length: number, width: number,
    axles: [offset: number, halfTrack: number][] = []) {
    const c = Math.cos(bearing), s = Math.sin(bearing)
    const span = length * 0.6
    const slopeX = (height(x + span * c, z + span * s) - height(x - span * c, z - span * s)) / (2 * span)
    const slopeZ = (height(x - s, z + c) - height(x + s, z - c)) / 2
    const fitted = model === truck || model === car || square !== undefined
    model.position.set(x, height(x, z) - (fitted ? 0 : 0.005), z)
    const roll = fitted ? Math.atan2(slopeX, Math.hypot(1, slopeZ)) : Math.atan(slopeX)
    model.rotation.set(-Math.atan(slopeZ), -bearing, roll, 'YXZ')
    if (model.name === 'pack-donkey') {
      const rearHoofRise = 0.00154, hoofSpacing = 1.013, frontHoofOffset = 0.233
      const pitch = rearHoofRise / hoofSpacing
      model.rotation.z += pitch
      model.position.y -= frontHoofOffset * pitch
    }
    if (shade) {
      shade.add(0xffffff, x, height(x, z) + 0.012, z, length * 2.27, 1, width * 2.4,
        bearing, roll, -Math.atan(slopeZ))
      for (const [u, track] of axles) {
        for (const v of [-track, track]) {
          const a = x + u * c - v * s, b = z + u * s + v * c
          shade.add(0xffffff, a, height(a, b) + 0.014, b, 0.92, 1, 0.7, bearing, roll, -Math.atan(slopeZ))
        }
      }
    }
    parent.add(model)
    const motions: ((time: number) => void)[] = []
    model.traverse(node => {
      if (node instanceof T.Mesh) node.castShadow = node.receiveShadow = true
      if (!(node instanceof T.Bone)) return
      const ear = node.name.startsWith('Ear1')
      if (!ear && !node.name.startsWith('Tail3')) return
      const rest = node.quaternion.clone()
      const phase = motions.length * 2.73 + (square ? parked.length * 1.37 : 0)
      motions.push(time => {
        const t = time + phase
        const flick = Math.max(0, Math.sin(t * 1.13)) ** 6
        node.quaternion.copy(rest)
        if (ear) node.rotateX(0.36 * flick * Math.sin(7 * t))
        else node.rotateZ(0.31 * flick * Math.sin(4 * t))
      })
    })
    function blocked(px: number, pz: number) {
      const along = (px - x) * c + (pz - z) * s
      const across = (pz - z) * c - (px - x) * s
      return Math.abs(along) < length && Math.abs(across) < width
    }
    function update(seconds: number, inView: Visible) {
      if (!motions.length) return false
      if (!inView(model.position, length + 1, 140)) return false
      for (const motion of motions) motion(seconds)
      return true
    }
    return { blocked, update }
  }
  const placement = world.config.scenery.carriage
  if (placement && coach) {
    const garden = civicGarden(world)
    const bearing = garden.angle + T.MathUtils.degToRad(placement.angle)
    parked.push(place(coach, garden.point(...placement.at), bearing, 3.25, 1.22, [[-2.22, 0.75], [-0.36, 0.75]]))
  }
  const pack = world.config.scenery.donkey
  if (pack && donkey) parked.push(place(donkey, pack.at, T.MathUtils.degToRad(pack.angle), 1.25, 0.8))
  if (lorry && truck) parked.push(place(truck, lorry.at, T.MathUtils.degToRad(lorry.angle), 3.25, 1.34,
    [[-1.67, 0.855], [1.67, 0.82]]))
  if (saloon && car) {
    car.name = 'saloon'
    parked.push(place(car, saloon.at, T.MathUtils.degToRad(saloon.angle), 2.6, 1.25,
      [[-1.33, 0.705], [1.33, 0.705]]))
  }
  if (square && donkey && sheep) {
    for (const [i, { at, angle }] of square.donkeys.entries()) {
      const pack = i ? clone(donkey) : donkey
      pack.name = 'pack-donkey'
      parked.push(place(pack, at, T.MathUtils.degToRad(angle), 1.3, 0.78))
    }
    for (const { at, angle } of square.sheep) {
      const animal = sheep.clone()
      animal.name = 'market-sheep'
      parked.push(place(animal, at, T.MathUtils.degToRad(angle), 0.96, 0.54))
    }
  }

  if (shade) shade.draw(parent, false).name = 'contact'

  function update(seconds: number, inView: Visible) {
    let visible = false
    for (const animal of parked) if (animal.update(seconds, inView)) visible = true
    return visible
  }
  return { blocked: (x: number, z: number) => parked.some(animal => animal.blocked(x, z)), update }
}
