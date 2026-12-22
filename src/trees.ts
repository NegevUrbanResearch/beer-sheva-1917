import * as T from 'three'
import { Batch } from './structures'
import { random, type Height, type Point } from './world'

const turn = 2 * Math.PI

function leafSpray() {
  const rng = random(132)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 384
  const ctx = canvas.getContext('2d')!
  ctx.lineCap = 'round'
  // Draw the shaded sprays first so sunlit leaf tips break up their outlines.
  for (let i = 0; i < 58; i++) {
    const a = rng() * 5 - 2.5
    const r = 36 + Math.sqrt(rng()) * (a * a > 2 ? 102 : 125)
    const x = 192 + Math.sin(a) * r
    const y = 203 - Math.cos(a) * r
    ctx.beginPath()
    ctx.moveTo(192, 293)
    ctx.quadraticCurveTo(x, y + 63, x, y)
    ctx.strokeStyle = '#705436'
    ctx.lineWidth = 1 + rng()
    ctx.stroke()
    const tone = 32 + i * 0.6 + (200 - y) * 0.055
    for (let j = 0; j < 45; j++) {
      const t = rng() * turn
      const d = Math.sqrt(rng()) * 34
      ctx.fillStyle = 'hsl(' + (56 + rng() * 27) + ' 18% ' + (tone + rng() * 19) + '%)'
      ctx.beginPath()
      ctx.ellipse(
        x + d * Math.sin(t),
        y + d * Math.cos(t),
        1.6 + rng() * 2.9,
        4 + rng() * 6,
        rng() * 2.8 - 1.4 + a * 0.42,
        0,
        turn,
      )
      ctx.fill()
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 4
  const material = new T.MeshLambertMaterial({
    map,
    side: T.DoubleSide,
    alphaTest: 0.32,
    alphaToCoverage: true,
  })
  const geometry = new T.PlaneGeometry(1, 1, 2, 2)
  const positions = geometry.getAttribute('position')
  for (let i = 0; i < positions.count; i++) {
    positions.setZ(i, 0.15 - 0.42 * (positions.getX(i) ** 2 + positions.getY(i) ** 2))
  }
  geometry.computeVertexNormals()
  return new Batch(geometry, material)
}

const greens = [0x8a9c62, 0x697f4e, 0x99a250, 0x83985c, 0x767f40, 0x748c69]

export function trees(height: Height) {
  const rng = random(847)
  const foliage = leafSpray()
  const bark = new Batch(new T.CylinderGeometry(0.31, 0.5, 1, 7, 1, true))
  const guards = new Batch()
  const trunks: Point[] = []

  function branch(start: T.Vector3, end: T.Vector3, width: number, color: number) {
    const delta = end.clone().sub(start)
    const mid = start.clone().lerp(end, 0.5)
    bark.add(
      color,
      mid.x,
      mid.y,
      mid.z,
      width,
      delta.length() + width * 0.32,
      width,
      Math.atan2(delta.z, delta.x),
      -Math.atan2(Math.hypot(delta.x, delta.z), delta.y),
    )
  }

  function tuft(at: T.Vector3, width: number, h: number, color: number) {
    const angle = rng() * turn
    for (let k = 0; k < 3; k++) {
      const a = angle + k * 2.09
      foliage.add(
        color,
        at.x + width * 0.11 * Math.sin(a),
        at.y,
        at.z - width * 0.11 * Math.cos(a),
        width,
        h,
        width,
        a,
        rng() - 0.5,
        k === 2 ? 1.04 + rng() * 0.53 : rng() * 0.79 - 0.57,
      )
    }
  }

  function shrub(x: number, z: number, h: number) {
    const color = greens[Math.floor(rng() * greens.length)]
    const y = height(x, z)
    for (let j = 0; j < 4; j++) {
      const a = j * 2.4
      const size = h * (j ? 0.48 + 0.45 * rng() : 1.14)
      const spread = j ? h * 0.47 : 0
      tuft(
        new T.Vector3(x + spread * Math.cos(a), y + size * 0.38, z + spread * Math.sin(a)),
        h,
        size,
        color,
      )
    }
  }

  function tree(x: number, z: number, h: number, guardAngle?: number) {
    const y = height(x, z)
    trunks.push([x, z])
    const guarded = guardAngle !== undefined
    const girth = h * (guarded ? 0.021 : 0.049)
    const fork = new T.Vector3(
      x + (rng() - 0.5) * girth,
      y + h * (guarded ? 0.49 : 0.29),
      z + (rng() - 0.5) * girth,
    )
    const top = new T.Vector3(x + (rng() - 0.5) * h * 0.1, y + h * 0.84, z + (rng() - 0.5) * h * 0.1)
    branch(new T.Vector3(x, y - 0.1, z), fork, girth, 0x644937)
    branch(fork, top, girth * 0.67, 0x72523a)
    const spread = h * (guarded ? 0.115 : 0.195 + rng() * 0.07)
    const green = new T.Color(greens[Math.floor(rng() * greens.length)])
    tuft(top, spread * 1.65, h * 0.39, green.getHex())
    const phase = rng() * turn
    for (let i = 0; i < 6; i++) {
      const a = phase + i * 2.4
      const r = spread * (0.67 + rng() * 0.43)
      const base = fork.clone().lerp(top, i * 0.101)
      const elbow = base
        .clone()
        .add(new T.Vector3(Math.cos(a) * r * 0.67, h * (0.068 + rng() * 0.1), Math.sin(a) * r * 0.67))
      branch(base, elbow, girth * 0.39, 0x674935)
      for (const side of [-1, 1]) {
        const t = a + side * (0.38 + rng() * 0.37)
        const tip = elbow
          .clone()
          .add(new T.Vector3(Math.cos(t) * r * 0.54, h * (0.06 + rng() * 0.098), Math.sin(t) * r * 0.54))
        branch(elbow, tip, girth * 0.21, 0x795c41)
        const tint = green.clone().multiplyScalar(0.54 + i * 0.073 + rng() * 0.36)
        tuft(tip, spread * (1.16 + rng() * 0.56), h * (0.26 + rng() * 0.16), tint.getHex())
      }
    }
    if (guarded) {
      for (let i = 0; i < 4; i++) {
        const angle = guardAngle + (i * Math.PI) / 2
        const a = angle + Math.PI / 4
        guards.add(
          0x514636,
          x + 0.3 * Math.cos(a),
          y + 0.86,
          z + 0.3 * Math.sin(a),
          0.03,
          1.86,
          0.032,
          a,
          0.091,
        )
        for (const level of [0.26, 0.89, 1.56]) {
          const half = (0.3 + (0.86 - level) * 0.091) * Math.SQRT1_2
          guards.add(
            0x695f4c,
            x + half * Math.cos(angle),
            y + level,
            z + half * Math.sin(angle),
            0.025,
            0.036,
            half * 2 + 0.035,
            angle,
          )
        }
      }
    }
  }

  function draw(scene: T.Scene) {
    foliage.draw(scene)
    bark.draw(scene)
    guards.draw(scene)
    return (x: number, z: number) => trunks.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < 0.29)
  }
  return { tree, shrub, draw }
}
