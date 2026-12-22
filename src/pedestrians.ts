import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Height, Point } from './world'

type Activity = { walk: [Point, Point] } | { talk: [Point, Point] }

const civic: Activity[] = [
  { talk: [[-380.3, 119.7], [-379.3, 120.2]] },
  { walk: [[-375.5, 151.6], [-338.8, 185.4]] },
  { talk: [[-363.1, 188.6], [-362.9, 189.8]] },
  { walk: [[-408.35, 174.2], [-407.8, 191.8]] },
  { walk: [[-404.2, 203.3], [-377.7, 227.7]] },
]
const market: Activity[] = [
  { walk: [[-338.4, 282], [-372, 251]] },
  { walk: [[-323.7, 295.6], [-287, 329.4]] },
  { walk: [[-237.8, 374.7], [-272.3, 342.9]] },
  { talk: [[-245.85, 346.22], [-244.97, 347.06]] },
]

const outfits = [
  [0x534a41, 0x383638, 0x873c34],
  [0xd0b997, 0x58443a, 0x465458],
  [0x48585b, 0x473d30, 0xb98b55],
  [0x834634, 0x49342f, 0xc29661],
  [0x8b795c, 0x534940, 0x65332b],
  [0x35373b, 0x4c4142, 0xad864b],
  [0xac9373, 0x484341, 0x754135],
]

function joint(parent: T.Bone | null, x: number, y: number) {
  const bone = new T.Bone()
  bone.position.set(x, y, 0)
  parent?.add(bone)
  return bone
}

function figure(index: number, bones: T.Bone[], parts: T.BufferGeometry[]) {
  const [shirt, trousers, sash] = outfits[index % outfits.length]
  const skin = [0x9b5c3c, 0xb2724c, 0x89492f, 0xb97f59][index % 4]
  const hair = index % 5 ? 0x30221d : 0x706259
  const shoe = 0x36271f
  const vest = index % 3 === 2 ? 0x413334 : shirt
  const ivory = 0xe2c79f
  const wrap = index % 3 !== 0
  const hips = joint(null, 0, 0.89)
  const chest = joint(hips, 0, 0.1)
  const head = joint(chest, 0, 0.49)
  const oval = new T.SphereGeometry(1, 8, 5)
  function add(bone: T.Bone, color: number, geometry: T.BufferGeometry, x = 0, y = 0, z = 0) {
    const origin = bone.getWorldPosition(new T.Vector3())
    geometry.translate(origin.x + x, origin.y + y, origin.z + z)
    const count = geometry.attributes.position.count
    const colors = new T.BufferAttribute(new Float32Array(count * 3), 3)
    const joints = new T.BufferAttribute(new Uint16Array(count * 4), 4)
    const weights = new T.BufferAttribute(new Float32Array(count * 4), 4)
    const tint = new T.Color(color)
    let slot = bones.indexOf(bone)
    if (slot < 0) slot = bones.push(bone) - 1
    for (let i = 0; i < count; i++) {
      colors.setXYZ(i, tint.r, tint.g, tint.b)
      joints.setX(i, slot)
      weights.setX(i, 1)
    }
    geometry.setAttribute('color', colors)
    geometry.setAttribute('skinIndex', joints)
    geometry.setAttribute('skinWeight', weights)
    geometry.deleteAttribute('uv')
    parts.push(geometry)
  }
  function cloth(bone: T.Bone, color: number, depth: number, profile: Point[]) {
    const shape = new T.LatheGeometry(profile.map(([y, r]) => new T.Vector2(r, y)), 12)
    add(bone, color, shape.scale(1, 1, depth))
  }
  cloth(chest, vest, 0.69, [[-0.02, 0.162], [0.11, 0.177], [0.27, 0.212], [0.34, 0.217], [0.38, 0.176], [0.409, 0.075]])
  for (const y of [0.15, 0.21, 0.27, 0.33])
    add(chest, 0xb59561, oval.clone().scale(0.009, 0.009, 0.008), 0, y, 0.12 + 0.028 * T.MathUtils.smoothstep(y, 0.105, 0.25))
  cloth(hips, sash, 0.8, [[0.017, 0.195], [0.031, 0.192], [0.08, 0.182], [0.117, 0.18], [0.13, 0.141]])
  cloth(hips, ivory, 0.8, [[0.036, 0.193], [0.044, 0.192]])
  cloth(chest, ivory, 0.96, [[0.39, 0.089], [0.434, 0.079], [0.427, 0.055]])
  add(chest, skin, new T.CylinderGeometry(0.064, 0.068, 0.15, 8), 0, 0.466)
  add(head, skin, oval.clone().scale(0.095, 0.135, 0.111), 0, 0.075, 0.014)
  add(head, hair, oval.clone().scale(0.099, 0.124, 0.092), 0, 0.094, -0.025)
  add(head, skin, oval.clone().scale(0.019, 0.036, 0.024), 0, 0.056, 0.115)
  add(head, hair, oval.clone().scale(0.052, 0.012, 0.019), 0, 0.021, 0.109)
  if (index % 2) add(head, hair, oval.clone().scale(0.079, 0.07, 0.071), 0, -0.01, 0.041)
  if (wrap) {
    const linen = index % 4 === 1 ? 0xc3ad89 : 0xe4d6bc
    add(head, linen, oval.clone().scale(0.125, 0.08, 0.138), 0, 0.161)
    add(head, linen, new T.TorusGeometry(0.108, 0.028, 6, 14).rotateX(1.49).rotateZ(-0.15), 0, 0.15)
    add(head, linen, new T.TorusGeometry(0.108, 0.024, 6, 14).rotateX(1.55).rotateZ(0.12), 0, 0.177)
  } else {
    add(head, 0x742e29, new T.CylinderGeometry(0.085, 0.105, 0.123, 12), 0, 0.194)
    add(head, hair, new T.CylinderGeometry(0.008, 0.013, 0.104, 5).rotateX(0.18), 0, 0.206, -0.098)
  }

  const limbs = [-1, 1].map(side => {
    add(head, hair, oval.clone().scale(0.017, 0.006, 0.009), side * 0.039, 0.083, 0.11)
    add(head, hair, oval.clone().scale(0.024, 0.004, 0.008), side * 0.039, 0.097, 0.109)
    add(head, skin, oval.clone().scale(0.015, 0.029, 0.021), side * 0.093, 0.059, 0.005)
    const shoulder = joint(chest, side * 0.198, 0.319)
    const elbow = joint(shoulder, 0, -0.285)
    const thigh = joint(hips, side * 0.097, 0)
    const shin = joint(thigh, 0, -0.43)
    const ankle = joint(shin, 0, -0.43)
    if (vest !== shirt) {
      const trim = new T.BoxGeometry(0.018, 0.153, 0.014).rotateZ(-side * 0.415).rotateX(-0.355)
      add(chest, ivory, trim, side * 0.036, 0.329, 0.126)
    }
    cloth(shoulder, shirt, 1.1, [[-0.32, 0.05], [-0.24, 0.067], [-0.04, 0.079], [0.032, 0.067], [0.06, 0]])
    cloth(elbow, shirt, 1.1, [[-0.23, 0.048], [-0.219, 0.051], [-0.2, 0.064], [-0.02, 0.061], [0.035, 0.052]])
    add(elbow, ivory, new T.CylinderGeometry(0.052, 0.047, 0.038, 8), 0, -0.247)
    add(elbow, skin, oval.clone().scale(0.037, 0.095, 0.044), 0, -0.316)
    add(elbow, skin, oval.clone().scale(0.018, 0.045, 0.019).rotateX(-0.35), -side * 0.016, -0.319, 0.039)
    cloth(shin, trousers, 1.1, [[-0.429, 0.061], [-0.38, 0.057], [-0.1, 0.086], [0.058, 0.082]])
    add(ankle, shoe, oval.clone().scale(0.069, 0.059, 0.145), 0, -0.024, 0.056)
    return { side, shoulder, elbow, thigh, shin, ankle }
  })
  function joinTrousers() {
    const points: number[] = [], faces: number[] = []
    function vertex(x: number, y: number, z: number) {
      points.push(x, y, z)
      return points.length / 3 - 1
    }
    function join(lower: number[], upper: number[]) {
      for (let i = 0; i < lower.length; i++) {
        const j = (i + 1) % lower.length
        faces.push(lower[i], lower[j], upper[i], upper[j], upper[i], lower[j])
      }
    }
    function waist(y: number, radius: number) {
      return Array.from({ length: 16 }, (_, i) => {
        const a = i * Math.PI / 8
        return vertex(radius * Math.sin(a), y, 0.72 * radius * Math.cos(a))
      })
    }
    const seat = waist(-0.054, 0.202)
    join(seat, waist(0.046, 0.185))
    const inseam = [vertex(0, -0.098, -0.076), vertex(0, -0.11, 0), vertex(0, -0.098, 0.076)]
    const legs = limbs.map(({ side, thigh }) => {
      const start = points.length / 3
      function leg(y: number, radius: number) {
        return Array.from({ length: 12 }, (_, i) => {
          const a = (i - 1) * Math.PI / 6
          return vertex(thigh.position.x + side * radius * Math.sin(a), y, side * radius * 1.14 * Math.cos(a))
        })
      }
      const knee = leg(-0.46, 0.075), lower = leg(-0.36, 0.094), upper = leg(-0.2, 0.097)
      join(knee, lower)
      join(lower, upper)
      const opening = side > 0
        ? [...seat.slice(0, 9), ...inseam]
        : [...seat.slice(8), seat[0], ...inseam.slice().reverse()]
      join(upper, opening)
      return { start, end: points.length / 3, slot: bones.push(thigh) - 1 }
    })
    const shape = new T.BufferGeometry()
    shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    shape.setIndex(faces)
    shape.computeVertexNormals()
    add(hips, trousers, shape)
    for (const { start, end, slot } of legs)
      for (let i = start; i < end; i++) shape.attributes.skinIndex.setX(i, slot)
  }
  joinTrousers()
  function pose(seconds: number, stride: number, pace: number) {
    const t = seconds * (0.84 + index % 5 * 0.048) + index * 2.05
    const sway = Math.sin(2 * Math.PI * stride)
    hips.position.y = 0.932 + pace * (sway ** 2 * 0.031 - 0.042)
    chest.rotation.set(0.07 + Math.sin(t * 1.7) * 0.018, T.MathUtils.lerp(0.12 * Math.sin(t), 0.09 * sway, pace), 0.022 * Math.cos(t))
    head.rotation.set(-0.046 + 0.055 * Math.cos(t * 2.7), 0.17 * Math.sin(t * 0.91), 0.02)
    for (const { side, shoulder, elbow, thigh, shin, ankle } of limbs) {
      const phase = (stride + (side > 0 ? 0.5 : 0)) % 1
      const swing = Math.max(0, phase * 2 - 1)
      const reach = T.MathUtils.lerp(0.058 * side, 0.25 - phase + T.MathUtils.smootherstep(swing, 0, 1), pace)
      const drop = hips.position.y - 0.078 - 0.078 * pace * Math.sin(Math.PI * swing) ** 2
      const knee = Math.acos(Math.min(1, Math.hypot(drop, reach) / 0.86))
      thigh.rotation.x = -Math.atan2(reach, drop) - knee
      shin.rotation.x = 2 * knee
      ankle.rotation.x = -thigh.rotation.x - shin.rotation.x
      const gesture = side === 1 ? (0.5 + 0.5 * Math.sin(t * 1.65)) ** 2 : 0
      shoulder.rotation.z = side * 0.125
      shoulder.rotation.x = T.MathUtils.lerp(0.04 - gesture * 0.34, 0.116 + reach * 1.24, pace)
      elbow.rotation.x = -0.32 - gesture * 0.91 * (1 - pace)
    }
  }
  return { hips, pose }
}

function contactShadows(count: number) {
  const disk = new T.CircleGeometry(0.53, 12).rotateX(-Math.PI / 2)
  const colors = new T.BufferAttribute(new Float32Array(disk.attributes.position.count * 4), 4)
  colors.setW(0, 0.34)
  disk.setAttribute('color', colors)
  const material = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, vertexColors: true })
  return new T.InstancedMesh(disk, material, 2 * count)
}

export function pedestrians(parent: T.Group, height: Height) {
  const updates: ((seconds: number) => void)[] = []
  let index = 0
  const meshes = [civic, market].map(activities => {
    const bones: T.Bone[] = [], parts: T.BufferGeometry[] = []
    const actors = activities.flatMap(activity => {
      if ('walk' in activity) return [{ from: activity.walk[0], to: activity.walk[1], walking: true }]
      const [a, b] = activity.talk
      return [{ from: a, to: b, walking: false }, { from: b, to: a, walking: false }]
    })
    const shade = contactShadows(actors.length)
    const bounds = new T.Box3()
    const roots = actors.map(({ from: [x, z], to: [a, b], walking }, i) => {
      const id = index++
      const { hips, pose } = figure(id, bones, parts)
      const root = new T.Group()
      root.add(hips)
      const size = 0.94 + id * 0.043 % 0.1
      const length = Math.hypot(a - x, b - z)
      const heading = Math.atan2(a - x, b - z)
      const speed = 0.87 + id * 0.07 % 0.19
      const ramp = 0.58
      const travel = length / speed + ramp
      const leg = travel + 2.4
      for (const [u, v] of [[x, z], [a, b]]) bounds.expandByPoint(new T.Vector3(u, height(u, v), v))
      const shadow = new T.Matrix4()
      root.scale.setScalar(size)
      function setFeet(progress: number, yaw: number) {
        const px = x + (a - x) * progress
        const pz = z + (b - z) * progress
        const y = height(px, pz)
        root.position.set(px, y, pz)
        root.rotation.y = yaw
        for (const side of [0, 1]) {
          const r = side ? -0.105 : 0.105
          shadow.makeTranslation(px + Math.cos(yaw) * r, y + 0.014, pz - Math.sin(yaw) * r)
          shade.setMatrixAt(2 * i + side, shadow)
        }
      }
      updates.push(seconds => {
        if (!walking) {
          setFeet(0, heading)
          pose(seconds, 0, 0)
          return
        }
        const time = seconds + (id * 9.6) % travel
        const back = Math.floor(time / leg) % 2
        const t = time % leg
        const nearEnd = Math.max(0, Math.min(t, travel - t))
        const pace = Math.min(nearEnd / ramp, 1)
        const distance = speed * (nearEnd < ramp ? nearEnd * pace / 2 : nearEnd - ramp / 2)
        const along = t < travel / 2 ? distance : length - distance
        const turn = T.MathUtils.smoothstep(t - travel, 0.5, 1.9)
        setFeet(Math.abs(back - along / length), heading + Math.PI * (back + turn))
        pose(seconds, along / size, pace)
      })
      return root
    })
    updates.push(() => { shade.instanceMatrix.needsUpdate = true })
    const mesh = new T.SkinnedMesh(mergeGeometries(parts), new T.MeshLambertMaterial({ vertexColors: true }))
    mesh.add(...roots)
    mesh.bind(new T.Skeleton(bones))
    mesh.receiveShadow = true
    mesh.boundingSphere = bounds.expandByScalar(2).getBoundingSphere(new T.Sphere())
    shade.boundingSphere = mesh.boundingSphere
    parent.add(mesh, shade)
    return mesh
  })
  function update(seconds: number) {
    for (const step of updates) step(seconds)
  }
  update(0)
  return { pedestrians: meshes, update }
}
