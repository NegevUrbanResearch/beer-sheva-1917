import * as T from 'three'
import { motionStrength, motionTime } from './lighting'
import { Batch } from './structures'
import { random, type Height, type Point } from './world'

const turn = 2 * Math.PI

const sway: T.Material['onBeforeCompile'] = shader => {
  shader.uniforms.uWindTime = motionTime
  shader.uniforms.uWindStrength = motionStrength
  shader.vertexShader = `
    attribute float groundY;
    uniform float uWindTime, uWindStrength;
  ` + shader.vertexShader.replace('#include <begin_vertex>', `
    #include <begin_vertex>
    vec3 p = (instanceMatrix * vec4(position, 1.)).xyz;
    float h = clamp(p.y - groundY, 0., 10.);
    float phase = dot(p.xz, vec2(.32, .19)) - 1.5 * uWindTime;
    float gust = sin(phase) + .32 * sin(2.3 * phase + h);
    vec3 drift = vec3(gust, 0., .38 * cos(phase * 1.3)) * (.009 * h * uWindStrength);
    transformed += inverse(mat3(instanceMatrix)) * drift;
  `)
}

function wind(mesh: T.InstancedMesh<T.BufferGeometry, T.Material>, height: Height) {
  const ground = new Float32Array(mesh.count)
  const matrix = new T.Matrix4()
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, matrix)
    ground[i] = height(matrix.elements[12], matrix.elements[14])
  }
  mesh.geometry.setAttribute('groundY', new T.InstancedBufferAttribute(ground, 1))
  mesh.customDepthMaterial = new T.MeshDepthMaterial()
  for (const material of [mesh.material, mesh.customDepthMaterial]) {
    material.customProgramCacheKey = () => 'tree-wind'
    material.onBeforeCompile = sway
  }
}

function leafSpray() {
  const rng = random(132)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 384
  const ctx = canvas.getContext('2d')!
  ctx.lineCap = 'round'
  for (let i = 0; i < 15; i++) {
    const a = (rng() - 0.5) * 2.8
    const length = (175 + rng() * 128) / (1 + a * a * 0.6)
    const x = 192 + length * Math.sin(a)
    const y = 338 - length * Math.cos(a)
    ctx.beginPath()
    ctx.moveTo(192, 338)
    ctx.quadraticCurveTo(192 + (x - 192) * 0.3, y + (338 - y) * 0.34, x, y)
    ctx.strokeStyle = '#776346'
    ctx.lineWidth = 1.4 + rng()
    ctx.stroke()
    for (let j = 0; j < 8; j++) {
      const t = 0.29 + j * 0.1
      const u = 192 + (x - 192) * t * (0.6 + 0.4 * t)
      const v = 338 + (y - 338) * t * (1.32 - 0.32 * t)
      const b = a + (j % 2 ? 1 : -1) * (0.6 + rng() * 0.83)
      const r = 20 + rng() * 30
      ctx.beginPath()
      ctx.moveTo(u, v)
      ctx.lineTo(u + r * Math.sin(b), v - r * Math.cos(b))
      ctx.lineWidth = 1.35
      ctx.stroke()
      for (let k = 0; k < 6; k++) {
        const d = r * (0.2 + k * 0.16)
        const tilt = b + (k % 2 ? 1 : -1) * (0.4 + rng())
        const light = 21 + 28 * t + 30 * rng() + (12 * i) / 15
        ctx.fillStyle = 'hsl(' + (55 + rng() * 32) + ' 22% ' + light + '%)'
        ctx.beginPath()
        ctx.ellipse(
          u + d * Math.sin(b) + 8 * Math.sin(tilt),
          v - d * Math.cos(b) - 8 * Math.cos(tilt),
          3 + rng() * 3,
          8 + rng() * 8,
          tilt,
          0,
          turn,
        )
        ctx.fill()
      }
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 4
  const material = new T.MeshLambertMaterial({
    map,
    side: T.DoubleSide,
    alphaTest: 0.24,
    alphaToCoverage: true,
  })
  const geometry = new T.PlaneGeometry(1, 1, 2, 2)
  const positions = geometry.getAttribute('position')
  for (let i = 0; i < positions.count; i++) {
    positions.setZ(i, 0.13 - 0.84 * positions.getX(i) ** 2 - 0.56 * positions.getY(i) ** 2)
  }
  geometry.computeVertexNormals()
  return new Batch(geometry, material)
}

export function rootShade() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')!
  const shade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  shade.addColorStop(0, 'rgba(4,2,1,.83)')
  shade.addColorStop(0.36, 'rgba(4,2,1,.34)')
  shade.addColorStop(1, 'rgba(4,2,1,0)')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 64, 64)
  return new Batch(
    new T.PlaneGeometry().rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      opacity: 0.75,
    }),
  )
}

const greens = [0x899c6a, 0x657f52, 0x939d59, 0x879c62, 0x808949, 0x708663]

function blade() {
  const shape = new T.PlaneGeometry(1, 1, 2, 4)
  const p = shape.getAttribute('position')
  const colors = []
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) + 0.5
    const light = 0.23 + 0.77 * t
    colors.push(light, light, light)
    p.setXYZ(i, p.getX(i) * (1 - t ** 2), t - 0.34 * t ** 3, t * t * 0.53 - 0.024 * Math.abs(p.getX(i)))
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  shape.computeVertexNormals()
  return new Batch(shape, new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }))
}

function dateFrond() {
  const shape = new T.BufferGeometry()
  const points = [], colors = []
  const arc = (t: number) => 0.83 * t * (1 - t)
  const pairs = 45
  for (let i = 0; i < pairs; i++) {
    const t = i / pairs, end = (i + 1) / pairs
    const r = 0.011 - 0.009 * t
    points.push(-r, arc(t), t, -r, arc(end), end, r, arc(t), t,
      r, arc(t), t, -r, arc(end), end, r, arc(end), end)
    for (let j = 0; j < 6; j++) colors.push(1, 0.84, 0.5)
    if (t < 0.13) continue
    for (const sign of [-1, 1]) {
      const span = (0.16 + 0.02 * Math.sin(i * 7 + sign)) * Math.sin(Math.PI * t) ** 0.85
      const tip = t + span * (0.65 + 0.65 * t)
      const light = 0.68 + 0.22 * Math.sin(i * 4 + sign)
      points.push(0, arc(t), t, 0, arc(end), end,
        sign * span, arc(tip) - span * 0.4, tip)
      colors.push(light, light, light, light, light, light, 1, 1, 0.9)
    }
  }
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  shape.computeVertexNormals()
  return new Batch(shape, new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }))
}

export function trees(height: Height) {
  const rng = random(847)
  const leaves = random(759)
  const foliage = leafSpray()
  const blades = blade()
  const fronds = dateFrond()
  const bark = new Batch(new T.CylinderGeometry(0.31, 0.5, 1, 7, 1, true))
  const guards = new Batch()
  const shade = rootShade()
  const trunks: Point[] = []

  function contact(x: number, y: number, z: number, size: number) {
    const r = size / 2
    const dx = height(x + r, z) - height(x - r, z)
    const dz = height(x, z + r) - height(x, z - r)
    shade.add(0xffffff, x, y + 0.016, z, size, 1, size, 0, Math.atan2(dx, size), -Math.atan2(dz, size))
  }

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
        at.x - width * 0.07 * Math.sin(a),
        at.y,
        at.z + width * 0.07 * Math.cos(a),
        width,
        h,
        width,
        a,
        (rng() - 0.5) * 1.25,
        0.22 + rng() * 1.05,
      )
    }
  }

  function shrub(x: number, z: number, h: number, room = Infinity) {
    const color = new T.Color(greens[Math.floor(rng() * greens.length)])
    const y = height(x, z)
    const root = new T.Vector3(x, y - 0.04, z)
    const width = Math.min(room * 0.76, h * (0.44 + rng() * 0.89))
    contact(x, y, z, width * 2.65)
    const phase = rng() * turn
    for (let j = 0; j < 6; j++) {
      const a = phase + j * 2.4
      const size = h * (j ? 0.33 + 0.66 * rng() : 1.16)
      const spread = j ? width * (0.22 + rng() * 0.31) : 0
      const tip = new T.Vector3(x + spread * Math.cos(a), y + size * 0.43, z + spread * Math.sin(a))
      branch(root, tip, h * 0.028, 0x705539)
      const tint = color.clone().multiplyScalar(0.39 + size / h * 0.82)
      tuft(tip, width * 1.16, size, tint.getHex())
    }
  }

  function rosette(x: number, z: number, h: number) {
    const ground = height(x, z)
    contact(x, ground, z, h * 1.65)
    for (let i = 0; i < 15; i++) {
      const length = h * (0.72 + leaves() * 0.54)
      blades.add(i < 5 ? 0x788142 : 0x9eab73, x, ground - 0.02, z, length * 0.12, length, length,
        i * 2.4 + leaves() * 0.34, 0, 0.54 - i * 0.075)
    }
  }

  function trunkBase(x: number, z: number, shadeWidth: number) {
    const y = height(x, z)
    trunks.push([x, z])
    contact(x, y, z, shadeWidth)
    return y
  }

  function palm(x: number, z: number, h: number) {
    const y = trunkBase(x, z, 2.6)
    const lean = rng() * turn
    const dx = 0.4 * Math.cos(lean), dz = 0.4 * Math.sin(lean)
    const stem = h * 0.72
    const rings = Math.ceil(stem / 0.14)
    for (let i = 0; i < rings; i++) {
      const t = (i + 0.5) / rings
      const width = 0.4 + 0.15 * (2 * t - 1) ** 4 + rng() * 0.025
      bark.add(i % 3 ? 0x816044 : 0x705239, x + t * dx, y + t * stem, z + t * dz,
        width, 0.39, width, i * 2.4)
    }
    for (let i = 0; i < 30; i++) {
      const length = (0.33 + 0.09 * rng()) * h * (1 - 0.28 * (i / 30) ** 3)
      const tint = i < 4 ? 0x99804b : i < 18 ? 0x65774a : 0x8b9958
      fronds.add(tint, x + dx, y + stem - 0.27 + 0.012 * i, z + dz, length, length, length,
        lean + i * 2.4, rng() * 0.46 - 0.23, 0.66 - 0.064 * i)
    }
  }

  function cypress(x: number, z: number, h: number) {
    const y = trunkBase(x, z, h * 0.42)
    bark.add(0x5d4936, x, y + h * 0.44, z, 0.21, h * 0.92, 0.21)
    for (let i = 0; i < 56; i++) {
      const t = i / 56, angle = i * 2.4
      const r = h * 0.055 * (1 - t ** 1.6) * (0.84 + 0.32 * rng())
      foliage.add(i % 3 ? 0x465b3a : 0x536942, x + r * Math.cos(angle), y + h * (0.22 + 0.73 * t),
        z + r * Math.sin(angle), r * 3.6, h * (0.32 - 0.22 * t), r * 2, angle - Math.PI / 2, 0, -0.28)
    }
  }

  function tamarisk(x: number, z: number, h: number) {
    const y = trunkBase(x, z, h * 1.1)
    const outer = h > 6 ? 0x536442 : 0x99a37c
    const inner = h > 6 ? 0x3c5035 : 0x768265
    const root = new T.Vector3(x, y - 0.08, z)
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4 + rng(), r = h * rng() * 0.38
      const fork = new T.Vector3(x + r * Math.cos(a), y + h * (0.28 + rng() * 0.3), z + r * Math.sin(a))
      branch(root, fork, h * 0.036, 0x734f3d)
      for (let j = -1; j <= 1; j++) {
        const tip = fork.clone().addScaledVector(new T.Vector3(Math.cos(a + j), 0.6 + rng(), Math.sin(a + j)), h * 0.2)
        branch(fork, tip, h * 0.016, 0x855a41)
        tuft(tip, h * 0.5, h * 0.39, j ? outer : inner)
      }
    }
  }

  function tree(x: number, z: number, h: number, guardAngle?: number) {
    const guarded = guardAngle !== undefined
    const y = trunkBase(x, z, guarded ? 1.45 : h * 0.53)
    const girth = h * (guarded ? 0.021 : 0.034 + rng() * 0.012)
    const fork = new T.Vector3(
      x + (rng() - 0.5) * girth,
      y + (guarded ? 1.74 + rng() * 0.18 : h * (0.17 + rng() * 0.17)),
      z + (rng() - 0.5) * girth,
    )
    const top = new T.Vector3(x + (rng() - 0.5) * h * 0.1, y + h * 0.84, z + (rng() - 0.5) * h * 0.1)
    branch(new T.Vector3(x, y - 0.1, z), fork, girth, 0x594732)
    branch(fork, top, girth * 0.67, 0x63523d)
    const spread = h * (guarded ? 0.079 + rng() * 0.071 : 0.15 + rng() * 0.15)
    const green = new T.Color(greens[Math.floor(rng() * greens.length)])
    tuft(top, spread * 1.91, h * 0.44, green.getHex())
    const phase = rng() * turn
    const forks = (guarded ? 3 : 5) + Math.floor(rng() * 3)
    const crown = top.y - fork.y
    for (let i = 0; i < forks; i++) {
      const a = phase + i * 2.4
      const r = spread * (0.67 + rng() * 0.43)
      const base = fork.clone().lerp(top, (i * 0.68) / forks)
      const elbow = new T.Vector3(
        base.x + Math.cos(a) * r * 0.67,
        base.y + crown * (0.13 + rng() * 0.18),
        base.z + Math.sin(a) * r * 0.67,
      )
      branch(base, elbow, girth * 0.39, 0x65533e)
      for (const side of [-1, 1]) {
        const t = a + side * (0.38 + rng() * 0.37)
        const tip = new T.Vector3(
          elbow.x + Math.cos(t) * r * 0.54,
          elbow.y + crown * (0.11 + rng() * 0.21),
          elbow.z + Math.sin(t) * r * 0.54,
        )
        branch(elbow, tip, girth * 0.21, 0x735e45)
        const tint = green.clone().multiplyScalar(0.53 + (i * 0.58) / forks + rng() * 0.38)
        tuft(tip, spread * (1.36 + rng() * 0.67), crown * (0.46 + rng() * 0.33), tint.getHex())
      }
    }
    if (guarded) {
      for (let i = 0; i < 4; i++) {
        const angle = guardAngle + (i * Math.PI) / 2
        const a = angle + Math.PI / 4
        guards.add(
          i % 2 ? 0x615039 : 0x514636,
          x + 0.3 * Math.cos(a),
          y + 0.86,
          z + 0.3 * Math.sin(a),
          0.03,
          1.86,
          0.032,
          a,
          0.091,
        )
        for (const level of [0.26, 0.89, 1.52]) {
          const half = (0.3 + (0.86 - level) * 0.091) * Math.SQRT1_2
          guards.add(
            level > 1 ? 0x817157 : 0x695f4c,
            x + half * Math.cos(angle),
            y + level,
            z + half * Math.sin(angle),
            0.025,
            0.036,
            half * 2 + 0.035,
            angle,
          )
          if (level > 1) continue
          const mid = half - 0.315 * 0.091 * Math.SQRT1_2
          guards.add(
            0x66533c,
            x + mid * Math.cos(angle),
            y + level + 0.315,
            z + mid * Math.sin(angle),
            0.018,
            Math.hypot(0.63, 2 * mid),
            0.023,
            angle,
            Math.atan(0.091 * Math.SQRT1_2),
            Math.atan2(level < 0.5 ? 2 * mid : -2 * mid, 0.63),
          )
        }
      }
    }
  }

  function draw(scene: T.Scene) {
    for (const batch of [foliage, blades, fronds, bark]) {
      const mesh = batch.draw(scene)
      mesh.name = 'vegetation'
      wind(mesh, height)
    }
    shade.draw(scene, false).name = 'vegetation'
    guards.draw(scene)
    return (x: number, z: number) => trunks.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < 0.29)
  }
  return { tree, palm, cypress, tamarisk, shrub, tuft, rosette, contact, draw }
}
