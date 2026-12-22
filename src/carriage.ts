import * as T from 'three'
import { civicGarden } from './garden'
import type { Terrain } from './world'

export function carriage(parent: T.Group, { height, world }: Terrain, coach?: T.Group) {
  const placement = world.config.scenery.carriage
  if (!placement || !coach) return () => false
  const garden = civicGarden(world)
  const [x, z] = garden.point(...placement.at)
  const bearing = garden.angle + T.MathUtils.degToRad(placement.angle)
  const c = Math.cos(bearing), s = Math.sin(bearing)
  const slopeX = (height(x + 2 * c, z + 2 * s) - height(x - 2 * c, z - 2 * s)) / 4
  const slopeZ = (height(x - s, z + c) - height(x + s, z - c)) / 2
  coach.position.set(x, height(x, z) - 0.005, z)
  coach.rotation.set(-Math.atan(slopeZ), -bearing, Math.atan(slopeX), 'YXZ')
  coach.traverse(mesh => { mesh.castShadow = mesh.receiveShadow = true })
  parent.add(coach)
  return (px: number, pz: number) => {
    const along = (px - x) * c + (pz - z) * s
    const across = (pz - z) * c - (px - x) * s
    return Math.abs(along) < 3.25 && Math.abs(across) < 1.22
  }
}
