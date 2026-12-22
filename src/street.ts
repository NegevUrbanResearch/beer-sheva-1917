import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { pedestrians } from './pedestrians'
import { byId } from './scenery'
import type { Point, Terrain } from './world'

export function street(parent: T.Group, { world, height }: Terrain) {
  const parts: T.BufferGeometry[] = []
  const footprints: ((x: number, z: number) => boolean)[] = []
  function frontage(id: string, offset: number) {
    const { at: [x, z], bearing, depth } = byId(world.buildings, id)
    const c = Math.cos(bearing), s = Math.sin(bearing)
    const a = x + offset * c - depth / 2 * s, b = z + offset * s + depth / 2 * c
    const ground = height(a, b)
    function footprint(u: number, v: number, width: number, depth: number) {
      footprints.push((x, z) => Math.abs((x - a) * c + (z - b) * s - u) < width / 2 + 0.3 &&
        Math.abs((z - b) * c - (x - a) * s - v) < depth / 2 + 0.3)
    }
    function place(geometry: T.BufferGeometry, color: number, u: number, y: number, v: number) {
      geometry.translate(u, y, v).rotateY(-bearing).translate(a, ground, b)
      const colors = new T.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3)
      const tint = new T.Color(color)
      for (let i = 0; i < colors.count; i++) colors.setXYZ(i, tint.r, tint.g, tint.b)
      geometry.setAttribute('color', colors)
      parts.push(geometry)
    }
    function board(color: number, u: number, y: number, v: number, w: number, h: number, d: number, pitch = 0) {
      place(new T.BoxGeometry(w, h, d).rotateX(pitch), color, u, y, v)
    }
    function pottery(color: number, u: number, y: number, v: number, profile: Point[]) {
      place(new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 12), color, u, y, v)
    }
    function canopy(color: number) {
      for (const side of [-1, 1]) {
        board(0x543c2c, side * 1.27, 2.34, 0.68, 0.06, 0.08, 1.44, 0.21)
        board(0x715139, side * 1.27, 2.06, 0.48, 0.062, 0.08, 1.08, -0.5)
      }
      for (let i = -5; i <= 5; i++) {
        const dye = i % 2 === 0 ? color : 0xd1b78a
        board(dye, i * 0.26, 2.39, 0.72, 0.26, 0.037, 1.47, 0.21)
        board(dye, i * 0.26, 2.16, 1.42, 0.26, 0.16, 0.031)
      }
    }
    function stand(u: number, y: number, v: number, width: number, depth: number) {
      footprint(u, v, width, depth)
      for (const side of [-1, 1]) {
        const inset = side * (width / 2 - 0.054)
        for (const edge of [-1, 1]) board(0x62422d, u + inset, y / 2 - 0.026, v + edge * (depth / 2 - 0.055),
          0.052, y + 0.034, 0.052)
        board(0x775032, u + inset, 0.145, v, 0.026, 0.04, depth - 0.1)
        board(0x785233, u, y - 0.068, v + side * (depth / 2 - 0.045), width - 0.06, 0.08, 0.026)
      }
      board(0x956a43, u, y, v, width, 0.05, depth)
    }
    function basket(u: number, y: number, v: number, fruit: number) {
      if (y === 0) footprint(u, v, 0.36, 0.36)
      pottery(0xb08751, u, y, v, [[0.115, 0], [0.182, 0.14], [0.167, 0.14], [0.144, 0.103], [0, 0.1]])
      for (let i = 0; i < 4; i++) place(new T.TorusGeometry(0.124 + i * 0.018, 0.009, 4, 12).rotateX(1.57),
        i === 3 ? 0xd0af6b : 0x896033, u, y + i * 0.038 + 0.019, v)
      for (let j = 0; j < 14; j++) {
        const r = 0.035 * Math.sqrt(j)
        place(new T.SphereGeometry(0.04, 6, 4), fruit, u + r * Math.cos(j * 2.4), y + 0.199 - j * 0.005, v + r * Math.sin(j * 2.4))
      }
    }
    return { board, pottery, canopy, stand, basket, place, footprint }
  }

  type Frontage = ReturnType<typeof frontage>
  function grain(stall: Frontage) {
    stall.canopy(0x86573e)
    for (const [u, v, size] of [[-0.56, -0.23, 1], [-0.62, 0.31, 0.83], [-1.13, 0.43, 1], [-0.87, 0.83, 0.68]]) {
      stall.footprint(u, v, 0.48, 0.48)
      stall.pottery(0xb29363, u, -0.04, v, [[0.17, 0], [0.235, 0.085], [0.244, 0.32 * size], [0.196, 0.66 * size],
        [0.213, 0.72 * size], [0.174, 0.75 * size], [0.165, 0.7 * size]])
      stall.pottery(0x926d45, u, 0.59 * size, v, [[0.21, 0], [0.206, 0.036]])
      stall.place(new T.SphereGeometry(1, 12, 6).scale(0.17, 0.066, 0.17), 0xdbb677, u, 0.718 * size, v)
    }
    stall.basket(0.97, 0, 0.44, 0x79482d)
  }

  function cafe(stall: Frontage) {
    stall.stand(-1.06, 0.39, 0.51, 0.36, 0.36)
    stall.stand(0.095, 0.39, 0.43, 0.36, 0.36)
    stall.stand(-0.49, 0.585, 0.54, 0.58, 0.47)
    stall.pottery(0x875130, -0.59, 0.61, 0.51, [[0.064, 0], [0.078, 0.04], [0.062, 0.12],
      [0.032, 0.16], [0.049, 0.18], [0.056, 0.196], [0.016, 0.227], [0, 0.24]])
    stall.place(new T.TorusGeometry(0.056, 0.009, 5, 12), 0x653a23, -0.657, 0.717, 0.51)
    stall.place(new T.CylinderGeometry(0.015, 0.028, 0.163, 8).rotateZ(-0.74), 0xad7548, -0.5, 0.753, 0.51)
    for (const v of [0.465, 0.66])
      stall.pottery(0xe7d4b0, -0.345, 0.611, v, [[0.026, 0], [0.041, 0.061], [0.036, 0.061], [0.025, 0.019], [0, 0.019]])
  }

  function fruit(stall: Frontage) {
    stall.canopy(0x51635f)
    stall.stand(0.79, 0.66, 0.54, 0.85, 0.56)
    stall.basket(0.575, 0.685, 0.55, 0xd77e2c)
    stall.basket(0.995, 0.685, 0.55, 0xcaa245)
    stall.basket(1.15, 0, 1.03, 0x848339)
    for (let i = 0; i < 3; i++) {
      const y = 0.64 + i * 0.43
      stall.board(0x6e4b32, 0, y, -0.43, 1.74, 0.036, 0.43)
      for (const u of [-0.62, -0.24, 0.19, 0.63])
        stall.pottery(i % 2 ? 0xba7954 : 0x995134, u, y + 0.018, -0.42,
          [[0.072, 0], [0.114, 0.126], [0.098, 0.193], [0.046, 0.235], [0.041, 0.28], [0.056, 0.298], [0.035, 0.3]])
    }
  }

  const vendors = { grain, cafe, fruit }
  for (const { kind, building, offset } of world.config.scenery.stalls)
    vendors[kind](frontage(building, offset))
  if (parts.length) {
    const stalls = new T.Mesh(mergeGeometries(parts), new T.MeshLambertMaterial({ vertexColors: true }))
    stalls.castShadow = stalls.receiveShadow = true
    parent.add(stalls)
  }
  const blocked = (x: number, z: number) => footprints.some(hit => hit(x, z))
  return { ...pedestrians(parent, height, world.config.scenery), blocked }
}
