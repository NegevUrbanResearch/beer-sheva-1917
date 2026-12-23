import * as T from 'three'
import { surface } from './facades'
import type { civicGarden } from './garden'
import { Batch } from './structures'
import type { trees } from './trees'
import { random, type Height, type Point } from './world'

function inscription() {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 576
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('Memorial lettering needs a 2D canvas')
  ctx.fillStyle = '#443728'
  ctx.textAlign = 'center'
  ctx.font = 'bold 135px serif'
  ctx.fillText('ALLENBY', 384, 156)
  ctx.font = 'bold 146px serif'
  ctx.fillText('اللنبي', 384, 336)
  ctx.font = 'bold 98px serif'
  ctx.fillText('1917 – 1918', 384, 497)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false })
}

export function memorialGarden(scene: T.Scene, height: Height, garden: ReturnType<typeof civicGarden>,
                               plants: ReturnType<typeof trees>) {
  const { x, z, angle, point, outside, fences, gates } = garden
  const stone = new Batch(new T.BoxGeometry(), surface('limestone'))
  const detail = new Batch()
  const rng = random(1947)
  const light = 0xe1cda9, honey = 0xc7ae88
  const ground = height(x, z)

  for (const { at, length, ux, uz } of fences) {
    const bearing = Math.atan2(uz, ux)
    const count = Math.ceil(length / 1.6), width = length / count
    for (let i = 0; i < count; i++) {
      const [a, b] = at(width * (i + 0.5))
      const y = height(a, b)
      stone.add(honey, a, y + 0.31, b, width + 0.012, 1.12, 0.48, bearing)
      stone.add(0xb69c78, a, y + 0.1, b, width + 0.012, 0.24, 0.6, bearing)
      stone.add(light, a, y + 0.93, b, width - 0.012, 0.14, 0.61, bearing)
    }
  }
  for (const [u, v] of gates) {
    const along = u === 0 ? 0 : Math.PI / 2
    const c = Math.cos(along), s = Math.sin(along)
    for (const sign of [-1, 1]) {
      const [a, b] = point(u + sign * 2 * c, v + sign * 2 * s)
      const y = height(a, b)
      stone.add(honey, a, y + 0.67, b, 0.77, 1.91, 0.77, angle)
      stone.add(light, a, y + 1.68, b, 0.92, 0.15, 0.92, angle)
      stone.add(honey, a, y + 1.82, b, 0.72, 0.14, 0.72, angle)
      const [p, q] = point(u + sign * 1.65 * c - 0.83 * s, v + sign * 1.65 * s + 0.83 * c)
      for (const level of [0.34, 1.1])
        detail.add(0x41403a, p, y + level, q, 0.055, 0.08, 1.61, angle + along)
      for (let j = -4; j <= 4; j++) {
        const t = angle + along
        detail.add(0x393c36, p - j * 0.19 * Math.sin(t), y + 0.79, q + j * 0.19 * Math.cos(t),
          0.033, 1.1, 0.033, t)
      }
    }
  }

  function course(base: number, top: number, w: number, d: number, color: number) {
    stone.add(color, x, ground + (base + top) / 2, z, w, top - base, d, angle)
  }
  for (let i = 0; i < 3; i++) {
    const span = 5.75 - i * 0.56
    course(i ? i * 0.16 : -0.3, (i + 1) * 0.16, span, span, i % 2 ? 0xd3bc98 : light)
  }
  course(0.48, 0.71, 2.61, 2.21, honey)
  course(0.71, 0.86, 2.32, 1.92, light)
  course(0.86, 1.21, 1.95, 1.48, 0xbd9f79)
  detail.add(light, x, ground + 2.135, z, 1.76, 1.85, 1.27, angle)
  const limestone = surface('limestone')
  const applyStone = limestone.onBeforeCompile
  limestone.customProgramCacheKey = () => 'memorial-limestone'
  limestone.onBeforeCompile = (shader, renderer) => {
    applyStone(shader, renderer)
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
      if (normal.z > .5 || abs(normal.x) > .5) {
        faceUV.x = dot(world.xz, normalize(instanceMatrix[0].xz)) - .08;
      }
      if (abs(normal.x) > .5) {
        faceUV.x += normal.x * (.5 - position.z) * length(instanceMatrix[2].xyz);
      }
      #include <project_vertex>
    `)
  }
  const facing = new Batch(new T.BoxGeometry(), limestone)
  facing.add(light, x, ground + 2.135, z, 1.78, 1.85, 1.29, angle)
  facing.draw(scene).name = 'ground-detail'
  course(3.06, 3.18, 1.86, 1.37, honey)
  course(3.18, 3.34, 1.99, 1.5, light)
  const lettering = inscription()
  const face = new T.PlaneGeometry(1.44, 1.08)
  for (const sign of [-1, 1]) {
    const [a, b] = point(0, sign * 0.65)
    const text = new T.Mesh(face, lettering)
    text.position.set(a, ground + 2.15, b)
    text.rotation.y = (sign < 0 ? Math.PI : 0) - angle
    text.receiveShadow = true
    scene.add(text)
    for (const y of [1.55, 2.75])
      detail.add(honey, a, ground + y, b, 1.49, 0.046, 0.045, angle)
  }
  plants.contact(x, ground, z, 8)
  for (let quadrant = 0; quadrant < 4; quadrant++) {
    const turn = quadrant * Math.PI / 2
    const c = Math.cos(turn), s = Math.sin(turn)
    function local(u: number, v: number): Point {
      return [u * c - v * s, u * s + v * c]
    }
    for (const side of [-1, 1]) {
      for (let i = 5; i <= 25; i++) {
        const [u, v] = local(i, side * 1.37)
        if (outside(u, v) > -0.8) continue
        const [a, b] = point(u, v)
        stone.add(light, a, height(a, b) - 0.036, b, 0.99, 0.25, 0.18, angle + turn)
        if (i % 2) plants.shrub(...point(...local(i, side * 2.04)), 0.43 + 0.23 * rng())
      }
    }
    for (let k = 0; k < 44; k++) {
      const [u, v] = local(3.2 + 19 * rng(), 3.2 + 18 * rng())
      if (outside(u, v) > -1.7 || Math.hypot(u, v) < 6) continue
      const p = point(u, v)
      if (k % 5) plants.shrub(...p, 0.4 + rng() * 0.9)
      else plants.rosette(...p, 0.38 + rng() * 0.39)
    }
    for (const [u, v] of [[8, 16], [16, 9], [18, 17], [10, 10], [5, 20]]) {
      const p = local(u + rng(), v + rng())
      if (outside(...p) > -1.28) continue
      const site = point(...p)
      if (u === 18) plants.cypress(...site, 6.8 + rng() * 2)
      else plants.tree(...site, 4.1 + rng() * 3.1)
    }
  }
  stone.draw(scene)
  detail.draw(scene)
}
