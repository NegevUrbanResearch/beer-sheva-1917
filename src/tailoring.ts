import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Row = [heightMm: number, radiusXmm: number, radiusZmm: number, forwardMm?: number]
type Dye = T.ColorRepresentation
type Vertex = { point: T.Vector3; angle: number; width: number; depth: number; row: number; column: number }

export function tailoring(body: T.SkinnedMesh) {
  const bones = body.skeleton.bones
  const joint = (name: string) => bones.findIndex(bone => bone.name === name)
  const parts: T.BufferGeometry[] = []
  function attach(socket: string, shape: T.BufferGeometry, dye?: Dye) {
    const index = joint(socket)
    const center = bones[index].getWorldPosition(new T.Vector3())
    shape.scale(0.001, 0.001, 0.001).translate(center.x, center.y, center.z)
    shape.deleteAttribute('uv')
    const n = shape.attributes.position.count
    const joints = new T.Uint8BufferAttribute(new Uint8Array(n * 4), 4)
    const weights = new T.Float32BufferAttribute(new Float32Array(n * 4), 4)
    if (dye !== undefined) {
      const color = new T.Float32BufferAttribute(new Float32Array(n * 3), 3)
      const tint = new T.Color(dye)
      for (let i = 0; i < n; i++) color.setXYZ(i, tint.r, tint.g, tint.b)
      shape.setAttribute('color', color)
    }
    for (let i = 0; i < n; i++) {
      joints.setX(i, index)
      weights.setX(i, 1)
    }
    shape.setAttribute('skinIndex', joints)
    shape.setAttribute('skinWeight', weights)
    parts.push(shape)
    return { joints, weights, position: shape.attributes.position }
  }

  function panel(rows: Row[], segments: number, dye: (row: number, column: number) => Dye,
                 cut?: (vertex: Vertex) => void) {
    const points: number[] = [], colors: number[] = [], indices: number[] = []
    const point = new T.Vector3()
    const tint = new T.Color()
    for (const [row, [y, w, d, forward = 0]] of rows.entries()) {
      for (let column = 0; column <= segments; column++) {
        const angle = 2 * Math.PI * column / segments
        point.set(w * Math.sin(angle), y, d * Math.cos(angle) + forward)
        cut?.({ point, angle, width: w, depth: d, row, column })
        points.push(point.x, point.y, point.z)
        tint.set(dye(row, Math.min(column, segments - column)))
        colors.push(tint.r, tint.g, tint.b)
        if (row && column) {
          const i = row * (segments + 1) + column
          indices.push(i - segments - 2, i - segments - 1, i, i, i - 1, i - segments - 2)
        }
      }
    }
    const shape = new T.BufferGeometry()
    shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    shape.setIndex(indices)
    shape.computeVertexNormals()
    for (let i = 0; i < points.length / 3; i += segments + 1) {
      if (points[i * 3] !== 0) continue
      const normal = shape.attributes.normal
      point.fromBufferAttribute(normal, i).add(new T.Vector3().fromBufferAttribute(normal, i + segments)).normalize()
      for (const j of [i, i + segments]) normal.setXYZ(j, point.x, point.y, point.z)
    }
    return shape
  }

  function finish(long: boolean, skin: string, trousers: string, shorts = false) {
    const base = body.geometry.clone()
    const { position, _slot } = base.attributes
    const handColor = new T.Color(skin), pants = new T.Color(trousers), leather = new T.Color('#37271f')
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i)
      if (Math.abs(x) > 0.735) {
        const length = Math.abs(x) - 0.735
        position.setX(i, Math.sign(x) * (0.735 + length * 0.84))
        position.setY(i, 1.246 + (position.getY(i) - 1.246) * 0.89)
        position.setZ(i, -0.038 + (position.getZ(i) + 0.038) * 0.9)
      }
    }
    const colors = new T.Float32BufferAttribute(new Float32Array(position.count * 3), 3)
    const faces: number[] = []
    const index = base.getIndex()!
    for (let i = 0; i < index.count; i += 3) {
      const triangle = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
      const hand = triangle.some(j => Math.abs(position.getX(j)) >= 0.72)
      if (!hand && triangle.some(j => position.getY(j) > (long ? 0.16 : 0.98))) continue
      faces.push(...triangle)
      for (const j of triangle) {
        const y = position.getY(j)
        const color = hand || (shorts && y > 0.21 && y < 0.49) ? handColor : _slot.getX(j) === 3 ? leather : pants
        colors.setXYZ(j, color.r, color.g, color.b)
      }
    }
    base.setIndex(faces)
    base.setAttribute('color', colors)
    base.deleteAttribute('_slot')
    parts.push(base)
    return mergeGeometries(parts)
  }
  return { attach, panel, joint, finish }
}

export type Tailoring = ReturnType<typeof tailoring>
