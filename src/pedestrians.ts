import * as T from 'three'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import type { Scenery } from './scenery'
import { dress } from './wardrobe'
import type { Height } from './world'

function contactShadows(count: number) {
  const disk = new T.CircleGeometry(0.49, 12).rotateX(-Math.PI / 2)
  const colors = new T.Float32BufferAttribute(new Float32Array(disk.attributes.position.count * 4), 4)
  colors.setW(0, 0.42)
  disk.setAttribute('color', colors)
  const material = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, vertexColors: true })
  const shade = new T.InstancedMesh(disk, material, count)
  shade.frustumCulled = false
  return shade
}

type Person = Scenery['groups'][number]['people'][number]

function journey(person: Person, root: T.Object3D, ground: Height, index: number) {
  const [x, z] = person.at
  root.position.set(x, ground(x, z), z)
  if (person.clip !== 'walk') {
    root.rotation.y = person.clip === 'talk'
      ? Math.atan2(person.facing[0] - x, person.facing[1] - z) : person.yaw
    return
  }
  const dx = person.to[0] - x, dz = person.to[1] - z
  const length = Math.hypot(dx, dz)
  const heading = Math.atan2(dx, dz)
  const speed = 0.87 + index * 0.07 % 0.19
  const ramp = 0.58
  const travel = length / speed + ramp
  const leg = travel + 2.4
  return (seconds: number) => {
    const time = seconds + (index * 9.6) % travel
    const back = Math.floor(time / leg) % 2
    const t = time % leg
    const nearEnd = Math.max(0, Math.min(t, travel - t))
    const pace = Math.min(nearEnd / ramp, 1)
    const distance = speed * (nearEnd < ramp ? nearEnd * pace / 2 : nearEnd - ramp / 2)
    const along = t < travel / 2 ? distance : length - distance
    const fraction = Math.abs(back - along / length)
    const px = x + dx * fraction, pz = z + dz * fraction
    root.position.set(px, ground(px, pz), pz)
    root.rotation.y = heading + Math.PI * (back + T.MathUtils.smoothstep(t - travel, 0.5, 1.9))
    return { along, pace }
  }
}

function soleContact(body: T.SkinnedMesh, height: Height) {
  const vertices = new Set<number>()
  const { index, attributes } = body.geometry
  for (const i of index!.array) if (attributes.position.getY(i) < 0.015) vertices.add(i)
  const p = new T.Vector3()
  return (root: T.Object3D) => {
    root.updateMatrixWorld(true)
    let clearance = Infinity
    for (const i of vertices) {
      body.getVertexPosition(i, p).applyMatrix4(body.matrixWorld)
      clearance = Math.min(clearance, p.y - height(p.x, p.z))
    }
    root.position.y -= clearance
  }
}

export function pedestrians(parent: T.Group, ground: Height, { groups, outfits }: Scenery, model: GLTF, street?: Height) {
  const base = model.scene.getObjectByName('Body')
  if (!(base instanceof T.SkinnedMesh)) throw Error('Missing rigged body')
  const clothes = new Map<string, T.BufferGeometry>()
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: T.DoubleSide })
  const people = groups.flatMap(group => group.people)
  const shade = contactShadows(people.length)
  parent.add(shade)
  const actors = people.map((person, i) => {
    const root = clone(model.scene)
    const body = root.getObjectByName('Body')
    if (!(body instanceof T.SkinnedMesh)) throw Error('Missing cloned body')
    const geometry = clothes.get(person.outfit) ?? dress(base, outfits[person.outfit])
    clothes.set(person.outfit, geometry)
    body.geometry = geometry
    body.material = material
    body.receiveShadow = true
    body.frustumCulled = false
    root.name = person.clip
    root.scale.setScalar(person.clip === 'sit' ? 1 : 0.94 + i * 0.043 % 0.1)
    parent.add(root)
    const move = journey(person, root, ground, i)
    const mixer = new T.AnimationMixer(root)
    function play(name: string) {
      const clip = T.AnimationClip.findByName(model.animations, name)
      if (!clip) throw Error('Missing animation ' + name)
      return mixer.clipAction(clip).play()
    }
    const action = play(person.clip)
    const rest = move && play('idle')
    const timeOffset = 2.05 * i
    const settle = street && soleContact(body, street)
    return { root, move, mixer, action, rest, timeOffset, settle }
  })
  const shadow = new T.Matrix4()
  const center = new T.Vector3()
  function update(seconds: number, inView: (center: T.Vector3, radius: number, range: number) => boolean) {
    let count = 0
    for (const { root, move, mixer, action, rest, timeOffset, settle } of actors) {
      const step = move?.(seconds)
      center.copy(root.position)
      center.y += 0.9
      root.visible = inView(center, 1.1, 140)
      if (!root.visible) continue
      const time = seconds + timeOffset
      if (rest && step) {
        action.weight = step.pace
        action.time = step.along / root.scale.x % action.getClip().duration
        rest.weight = 1 - step.pace
        rest.time = time % rest.getClip().duration
      } else action.time = time % action.getClip().duration
      mixer.update(0)
      settle?.(root)
      const { x, y, z } = root.position
      shade.setMatrixAt(count++, shadow.makeTranslation(x, y + 0.014, z))
    }
    shade.count = count
    shade.visible = count > 0
    if (count) shade.instanceMatrix.needsUpdate = true
    return count > 0
  }
  return update
}
