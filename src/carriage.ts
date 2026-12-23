import * as T from 'three'
import { civicGarden } from './garden'
import type { Point, Terrain } from './world'

type Visible = (position: T.Vector3, radius: number, range: number) => boolean

export function carriage(parent: T.Group, { height, world }: Terrain, coach?: T.Group,
                         donkey?: T.Group, truck?: T.Group) {
  const parked: ReturnType<typeof place>[] = []
  function place(model: T.Group, [x, z]: Point, bearing: number, length: number, width: number) {
    const c = Math.cos(bearing), s = Math.sin(bearing)
    const span = length * 0.6
    const slopeX = (height(x + span * c, z + span * s) - height(x - span * c, z - span * s)) / (2 * span)
    const slopeZ = (height(x - s, z + c) - height(x + s, z - c)) / 2
    model.position.set(x, height(x, z) - (model === truck ? 0 : 0.005), z)
    const roll = model === truck ? Math.atan2(slopeX, Math.hypot(1, slopeZ)) : Math.atan(slopeX)
    model.rotation.set(-Math.atan(slopeZ), -bearing, roll, 'YXZ')
    parent.add(model)
    const motions: ((time: number) => void)[] = []
    model.traverse(node => {
      if (node instanceof T.Mesh) node.castShadow = node.receiveShadow = true
      if (!(node instanceof T.Bone)) return
      const ear = node.name.startsWith('Ear1')
      if (!ear && !node.name.startsWith('Tail3')) return
      const rest = node.quaternion.clone()
      const phase = motions.length * 2.73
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
    parked.push(place(coach, garden.point(...placement.at), bearing, 3.25, 1.22))
  }
  const pack = world.config.scenery.donkey
  if (pack && donkey) parked.push(place(donkey, pack.at, T.MathUtils.degToRad(pack.angle), 1.25, 0.8))
  const lorry = world.config.scenery.lorry
  if (lorry && truck) parked.push(place(truck, lorry.at, T.MathUtils.degToRad(lorry.angle), 3.25, 1.34))

  function update(seconds: number, inView: Visible) {
    let visible = false
    for (const animal of parked) if (animal.update(seconds, inView)) visible = true
    return visible
  }
  return { blocked: (x: number, z: number) => parked.some(animal => animal.blocked(x, z)), update }
}
