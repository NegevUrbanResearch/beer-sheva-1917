import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export function carrotStick(material: T.Material) {
  const parts: T.BufferGeometry[] = []
  function add(g: T.BufferGeometry, color: number) {
    const tint = new T.Color(color)
    const n = g.attributes.position.count
    const rgb = new T.Float32BufferAttribute(new Float32Array(n * 3), 3)
    for (let i = 0; i < n; ++i) rgb.setXYZ(i, tint.r, tint.g, tint.b)
    parts.push(g.setAttribute('color', rgb))
  }
  function mesh() {
    return new T.Mesh(mergeGeometries(parts.splice(0)), material)
  }
  const twine = 0xc69552
  add(new T.CylinderGeometry(0.95, 1.8, 130, 10).translate(0, -62, 0), 0x7d4621)
  for (let i = -2; i <= 2; ++i)
    add(new T.TorusGeometry(1, 0.32, 6, 12).rotateX(1.45).translate(0, i * 0.59, 0), twine)
  const rod = mesh()
  rod.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), new T.Vector3(42, -71, 101).normalize())

  add(new T.CylinderGeometry(0.34, 0.33, 30, 6).translate(0, -15, 0), 0x754523)
  add(new T.TorusGeometry(2, 0.53, 6, 14).translate(0, -31.6, 0), 0x945a29)
  const string = mesh()

  const profile = [[0, -22], [0.8, -21], [2.6, -13], [3.2, -10], [3.9, -4], [3.5, -2], [2, -1], [0, -1]]
  add(new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 14), 0xff7319)
  for (const [y, r, tilt] of [[-5, 3.8, 0.1], [-9, 3.36, -0.14], [-14, 2.44, 0.2]])
    add(new T.TorusGeometry(r, 0.18, 4, 10, 1.65).rotateX(1.57).rotateY(-0.8 + tilt * 4)
      .rotateZ(tilt).translate(0, y, 0), 0xbc4312)
  for (let i = -2; i <= 2; i++) {
    const angle = i * 0.42 + 0.12
    const leaf = new T.SphereGeometry(1, 7, 6).scale(1.3, 4.2, 0.55)
    add(leaf.translate(0, 5.8 - Math.abs(i), 0).rotateZ(angle), i % 2 ? 0x54832a : 0x84b73d)
    add(new T.CylinderGeometry(0.35, 0.51, 6, 6).translate(0, 1, 0).rotateZ(angle), 0x689332)
  }
  const carrot = mesh()
  carrot.position.y = -31
  string.add(carrot)
  const stick = new T.Group()
  stick.add(rod, string)
  stick.visible = false
  return { stick, string, carrot }
}
