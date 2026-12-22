import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { PassengerRoute } from './railway.ts'
import { noise } from './relief.ts'

const speed = 11
const ramp = 10
const arrival = 7
const dwell = 10
const stopOffset = 10
const pitch = 7.5
const carCount = 3
const drivers = 0.49
const sides = [-1, 1]

function timetable(length: number, station: number) {
  const start = carCount * pitch + 4
  const stop = station + stopOffset
  const end = length - 4
  const first = (stop - start) / speed + ramp
  const last = (end - stop) / speed + ramp
  const layover = 12
  const duration = first + dwell + last + layover
  function travel(t: number, total: number) {
    if (t < ramp) return speed * t * t / (2 * ramp)
    if (t > total - ramp) return speed * (total - ramp - (total - t) ** 2 / (2 * ramp))
    return speed * (t - ramp / 2)
  }
  const phase = (seconds: number) => (seconds + first - arrival + layover / 2) % (2 * duration)
  return (seconds: number) => {
    const time = phase(seconds)
    const t = T.MathUtils.clamp(Math.min(time, 2 * duration - time) - layover / 2, 0, duration - layover)
    if (t < first) return start + travel(t, first)
    if (t <= first + dwell) return stop
    return stop + travel(t - first - dwell, last)
  }
}

const iron = 0x272729
const steel = 0x68625a
const paint = 0x36403a
const brass = 0xb68a4c

class Assembly {
  pieces: T.BufferGeometry[] = []

  add(g: T.BufferGeometry, color: number, x: number, y: number, z: number) {
    const tint = new T.Color(color)
    const count = g.attributes.position.count
    const rgb = new T.BufferAttribute(new Float32Array(count * 3), 3)
    for (let i = 0; i < count; ++i) rgb.setXYZ(i, tint.r, tint.g, tint.b)
    this.pieces.push(g.translate(x, y, z).setAttribute('color', rgb))
  }

  box(color: number, x: number, y: number, z: number, l: number, h: number, w: number, tilt = 0) {
    this.add(new T.BoxGeometry(l, h, w).rotateZ(tilt), color, x, y, z)
  }

  roof(x: number, y: number, length: number) {
    for (let i = -4; i <= 4; ++i) {
      this.add(new T.BoxGeometry(length, 0.088, 0.292).rotateX(i * 0.062),
        0x444039, x, y - 0.0085 * i * i, i * 0.27)
    }
  }

  finish() {
    return mergeGeometries(this.pieces)
  }
}

function chassis(body: Assembly, axle: number) {
  body.box(iron, 0, 0.85, 0, 6.96, 0.2, 2.15)
  body.box(steel, 0, 0.96, 0, 6.97, 0.045, 2.18)
  body.box(iron, 0, 0.72, 0, pitch + 0.015, 0.16, 0.22)
  for (const s of sides) {
    body.box(0x6f3527, s * 3.43, 0.78, 0, 0.18, 0.28, 2.17)
    body.box(iron, s * 3.57, 0.73, 0, 0.17, 0.24, 0.5)
    for (const a of [-axle, axle]) {
      body.box(iron, a, 0.61, s * 0.76, 0.91, 0.12, 0.12)
      body.box(steel, a, 0.67, s * 0.76, 1.14, 0.055, 0.1)
    }
  }
}

function driver(body: Assembly) {
  const canvas = 0xa99472
  const skin = 0x965f3f
  body.add(new T.CylinderGeometry(0.195, 0.161, 0.5, 9).scale(0.73, 1, 1), canvas, 2.94, 2.22, 0)
  body.add(new T.CylinderGeometry(0.058, 0.065, 0.12, 8), skin, 2.96, 2.48, 0)
  body.add(new T.SphereGeometry(0.113, 10, 8).scale(1, 1.23, 0.86), skin, 2.97, 2.61, 0)
  body.add(new T.CylinderGeometry(0.089, 0.109, 0.118, 12), 0x5d2b21, 2.96, 2.752, 0)
  body.box(skin, 3.078, 2.605, 0, 0.041, 0.052, 0.034)
  body.box(0x32241d, 3.073, 2.56, 0, 0.022, 0.022, 0.101)
  for (const side of sides) {
    body.box(iron, 3.068, 2.642, 0.041 * side, 0.011, 0.009, 0.027)
    body.add(new T.CylinderGeometry(0.069, 0.055, 0.31, 8).rotateZ(0.39), canvas, 2.99, 2.262, 0.201 * side)
    body.add(new T.CylinderGeometry(0.044, 0.036, 0.264, 8).rotateZ(1.91), skin, 3.161, 2.183, 0.21 * side)
    body.add(new T.SphereGeometry(0.051, 8, 5), skin, 3.29, 2.223, 0.21 * side)
  }
}

function engine() {
  const body = new Assembly()
  chassis(body, 1.56)
  body.box(iron, 0, 0.75, 0, 6.24, 0.58, 0.84)
  body.box(paint, 2.21, 1.58, 0, 2.25, 1.21, 2.15)
  body.box(steel, 2.21, 2.17, 0, 2.32, 0.07, 2.22)
  body.box(iron, 2.21, 3.21, 0, 2.28, 0.19, 2.17)
  body.box(iron, 2.21, 3.32, 0, 2.28, 0.14, 1.58)
  body.roof(2.21, 3.42, 2.68)
  driver(body)
  body.box(iron, 3.342, 1.28, 0, 0.035, 0.065, 2.12)
  for (let i = -7; i <= 7; i++) body.box(steel, 3.367, 1.28, i * 0.142, 0.024, 0.033, 0.033)
  for (const s of sides) {
    for (const x of [1.14, 2.34, 3.28]) {
      body.box(paint, x, 2.64, s * 1.025, 0.13, 1.02, 0.105)
    }
    body.box(paint, 3.285, 2.65, s * 0.49, 0.08, 0.98, 0.065)
    body.box(paint, 3.285, 2.68, s * 0.755, 0.08, 0.053, 0.54)
    body.box(steel, 3.355, 1.48, s * 0.61, 0.12, 0.16, 0.14)
    body.box(iron, 1.8, 1.58, s * 1.078, 0.853, 1.12, 0.027)
    body.box(0x4b5348, 1.8, 1.57, s * 1.101, 0.79, 1.052, 0.037)
    body.box(brass, 2.069, 1.95, s * 1.151, 0.136, 0.031, 0.072)
    for (const x of [1.24, 2.34]) {
      body.box(steel, x, 1.56, s * 1.165, 0.037, 1.35, 0.037)
      for (const y of [0.92, 2.18]) body.box(steel, x, y, s * 1.11, 0.037, 0.037, 0.14)
    }
    for (let i = 0; i < 6; i++) {
      const x = 0.127 + i % 3 * 0.31
      const y = 2.048 + Math.floor(i / 3) * 0.14
      body.box(i % 2 ? 0x614732 : 0x765335, x, y, s * 0.883, 0.31, 0.149, 0.32, 0.21 * Math.sin(i * 3.7))
    }
    body.box(iron, 1.8, 0.49, s * 1.07, 0.78, 0.08, 0.25)
    body.box(iron, 1.8, 0.62, s * 1.01, 0.1, 0.32, 0.09)
    body.box(paint, -0.58, 1.47, s * 0.86, 3.48, 0.98, 0.4)
    body.box(steel, -0.58, 1.975, s * 0.86, 3.54, 0.047, 0.43)
    for (const x of [-2.21, -1.16, -0.12, 0.97]) {
      body.box(iron, x, 1.49, s * 1.065, 0.034, 0.92, 0.04)
    }
    body.box(brass, -0.59, 1.84, s * 1.085, 3.38, 0.022, 0.01)
    body.add(new T.CylinderGeometry(0.2, 0.2, 0.84, 12).rotateZ(Math.PI / 2), iron, -2.53, 0.56, s * 0.79)
    for (const x of [-2.93, -2.14]) {
      body.add(new T.CylinderGeometry(0.21, 0.21, 0.05, 12).rotateZ(Math.PI / 2), steel, x, 0.56, s * 0.79)
    }
    for (let i = -5; i <= 5; i++) {
      body.box(iron, s * 3.55, 0.37, i * 0.156, 0.047, 0.66, 0.048, s * 0.43)
      body.box(steel, s * 3.69, 0.08, i * 0.156, 0.09, 0.07, 0.07)
    }
    body.box(iron, s * 3.68, 0.086, 0, 0.05, 0.05, 1.67)
  }
  const barrel = (x: number, radius: number, length: number, color: number) =>
    body.add(new T.CylinderGeometry(radius, radius, length, 20).rotateZ(Math.PI / 2), color, x, 1.82, 0)
  barrel(-0.85, 0.69, 3.98, 0x353637)
  barrel(-2.67, 0.7, 0.9, iron)
  for (const x of [-2.21, -1, 0.12, 1.03]) barrel(x, 0.709, 0.051, steel)
  barrel(-3.13, 0.63, 0.08, steel)
  barrel(-3.18, 0.56, 0.1, iron)
  barrel(-3.24, 0.09, 0.1, brass)
  body.box(steel, -3.3, 1.82, 0, 0.05, 0.05, 0.42, 0.2)
  body.add(new T.CylinderGeometry(0.18, 0.157, 0.78, 16), iron, -2.65, 2.83, 0)
  body.add(new T.CylinderGeometry(0.211, 0.2, 0.056, 16), steel, -2.65, 3.23, 0)
  body.add(new T.CylinderGeometry(0.18, 0.18, 0.015, 16), 0x100f0d, -2.65, 3.26, 0)
  for (const x of [-1.56, 0.48]) {
    body.add(new T.CylinderGeometry(0.244, 0.31, 0.37, 14), paint, x, 2.61, 0)
    body.add(new T.CylinderGeometry(0.16, 0.265, 0.082, 14), brass, x, 2.8, 0)
  }
  return body.finish()
}

function boxcar() {
  const body = new Assembly()
  chassis(body, 2.18)
  body.box(0x38271e, 0, 2.04, 0, 6.8, 2.17, 2.05)
  body.box(0x43322a, 0, 3.17, 0, 6.8, 0.14, 1.58)
  body.roof(0, 3.27, 7.12)
  const timber = [0x94613c, 0x8c5937, 0x865538, 0x8f6040, 0x815134]
  for (const s of sides) {
    for (let i = 0; i < 14; ++i) {
      const y = 1.05 + i * 0.15
      body.box(timber[i % 5], 0, y, s * 1.044, 6.8, 0.144, 0.051)
      body.box(timber[(i + 3) % 5], s * 3.411, y, 0, 0.046, 0.144, 2.08)
      body.box(timber[(i + 1) % 5], 0, y, s * 1.106, 2, 0.144, 0.046)
    }
    for (const x of [-3.35, -2.2, -1.08, 1.08, 2.2, 3.35]) {
      body.box(iron, x, 2.03, s * 1.084, 0.084, 2.11, 0.052)
    }
    for (const a of sides) {
      body.box(iron, a * 0.965, 2.02, s * 1.144, 0.072, 2.04, 0.044)
      body.box(iron, 0, 2.02, s * 1.145, 2.75, 0.066, 0.032, a * 0.8)
      body.box(iron, a * 2.76, 2.03, s * 1.082, 2.32, 0.072, 0.041, -a * 1.1)
      body.box(0x402f25, a * 1.63, 2.55, s * 1.078, 0.59, 0.71, 0.032)
      body.box(0x272627, a * 1.63, 2.55, s * 1.096, 0.47, 0.61, 0.025)
      body.box(steel, a * 1.63, 2.55, s * 1.115, 0.025, 0.61, 0.02)
      body.box(iron, s * 3.45, 2.02, a * 0.46, 0.045, 2.08, 0.073)
    }
    for (const y of [1.01, 3.05]) body.box(iron, 0, y, s * 1.114, 6.81, 0.073, 0.086)
    body.box(steel, 0.8, 1.91, s * 1.182, 0.047, 0.31, 0.06)
    body.box(iron, 0, 0.6, s * 1.074, 1.8, 0.065, 0.21)
    for (const x of [-0.79, 0.79]) body.box(iron, x, 0.69, s * 1.036, 0.057, 0.21, 0.06)
  }
  return body.finish()
}

function axle() {
  const body = new Assembly()
  body.add(new T.CylinderGeometry(0.146, 0.146, 1.43, 10).rotateX(Math.PI / 2), iron, 0, 0, 0)
  for (const side of sides) {
    const z = side * 0.56
    body.add(new T.TorusGeometry(0.893, 0.107, 6, 28), steel, 0, 0, z)
    body.add(new T.CylinderGeometry(0.25, 0.25, 0.19, 12).rotateX(Math.PI / 2), iron, 0, 0, z)
    for (let i = 0; i < 6; ++i) {
      body.box(0x433b34, 0, 0, z, 1.75, 0.097, 0.071, i * Math.PI / 6)
    }
    body.box(iron, -0.6, 0, z + side * 0.042, 0.45, 0.57, 0.056)
  }
  return body.finish()
}

function softSpot() {
  const pixels = new Uint8Array(64 * 64 * 4).fill(255)
  for (let i = 0; i < 64 * 64; i++) {
    const radius = Math.hypot(i % 64 - 31.5, Math.floor(i / 64) - 31.5) / 32
    pixels[4 * i + 3] = 255 * (1 - T.MathUtils.smoothstep(radius, 0.09, 1))
  }
  const texture = new T.DataTexture(pixels, 64, 64)
  texture.magFilter = texture.minFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}

function exhaust(parent: T.Group, spot: T.Texture, route: PassengerRoute) {
  const count = 9
  const lobes = [[0, 0, 0, 1], [-0.29, 0.13, 0.08, 0.7], [0.24, 0.08, -0.17, 0.8], [0.05, 0.26, 0.2, 0.64]]
  const n = count * lobes.length + 1
  const positions = new T.BufferAttribute(new Float32Array(n * 3), 3)
  const colors = new T.BufferAttribute(new Float32Array(n * 4), 4)
  const widths = new T.BufferAttribute(new Float32Array(n), 1)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', colors)
  geometry.setAttribute('diameter', widths)
  const material = new T.PointsMaterial({ map: spot, transparent: true, vertexColors: true, depthWrite: false })
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float diameter;\n' + shader.vertexShader.replace(
      'gl_PointSize = size;', 'gl_PointSize = size * diameter * projectionMatrix[1][1];')
  }
  parent.add(new T.Points(geometry, material))
  const charcoal = new T.Color(0x383430), vapor = new T.Color(0xefe9dc), tint = new T.Color()
  return (seconds: number, distance: (time: number) => number) => {
    const stack = distance(seconds) - 2.65
    const tip = route.at(stack, 0, 3.61)
    positions.setXYZ(0, tip.x, tip.y, tip.z)
    colors.setXYZW(0, charcoal.r, charcoal.g, charcoal.b, 0.26 + 0.13 * Math.sin(seconds * 21))
    widths.setX(0, 0.97)
    let index = 1
    for (let i = 0; i < count; i++) {
      const age = (seconds / 2.7 + i / count) % 1
      const birth = seconds - 2.7 * age
      const s = distance(birth)
      const run = Math.abs(s - distance(birth - 0.5))
      const acceleration = Math.abs(distance(birth + 0.5) - s) - run
      const moving = T.MathUtils.smoothstep(run, 0, 2)
      const pulling = T.MathUtils.smoothstep(acceleration, 0, 0.26)
      const along = T.MathUtils.lerp(s - 2.65, stack, 0.46 * (1 - age) ** 2)
      const plume = route.at(along, 0, 3.54 + age * (4.1 + 1.9 * moving + 0.78 * Math.sin(5 * i)))
      plume.x += age * (1.6 + 0.5 * Math.sin(i * 4))
      plume.z -= age * (1.7 + 0.7 * Math.cos(i * 2))
      const size = (0.88 + 3.9 * age) * (0.95 + 0.14 * Math.sin(i * 7) + 0.32 * moving)
      const density = (i % 3 === 0 ? 0.56 : 0.12) * (1 - moving) + 0.8 * moving + 0.14 * pulling
      const alpha = density * Math.min(1, age * 24) * (1 - age) ** 1.4
      tint.lerpColors(charcoal, vapor, Math.max(0, 0.34 - 0.24 * moving - 0.16 * pulling + age * age * 0.38))
      for (const [x, y, z, scale] of lobes) {
        positions.setXYZ(index, plume.x + x * size, plume.y + y * size, plume.z + z * size)
        colors.setXYZW(index, tint.r, tint.g, tint.b, alpha * scale)
        widths.setX(index++, size * scale)
      }
    }
    positions.needsUpdate = colors.needsUpdate = widths.needsUpdate = true
    geometry.computeBoundingSphere()
  }
}

export function train(parent: T.Group, route: PassengerRoute) {
  const distance = timetable(route.length, route.station)
  function crossingTime(offset: number) {
    return arrival + dwell + ramp / 2 + (offset + route.extra - route.station - stopOffset) / speed
  }
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec2 board;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      board = vec2(position.x + position.z, position.y);
    `)
    shader.fragmentShader = 'varying vec2 board;\n' + noise + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float detail = 1. - smoothstep(.01, .07, length(fwidth(board)));
      diffuseColor.rgb *= 1. + .24 * grain(board * 3.) + detail *
          (.41 * grain(board * vec2(9., 92.)) + .3 * grain(board * 57.));
    `)
  }
  const locomotive = new T.Mesh(engine(), material)
  locomotive.name = 'locomotive'
  const wagons = new T.InstancedMesh(boxcar(), material, carCount)
  const wheels = new T.InstancedMesh(axle(), material, 3 + 2 * carCount)
  wagons.name = 'boxcars'
  wheels.name = 'wheelsets'
  wagons.setColorAt(0, new T.Color(0xc9b99e))
  wagons.setColorAt(1, new T.Color(0xffffff))
  wagons.setColorAt(2, new T.Color(0xc9a88e))
  const crank = new Assembly()
  for (const side of sides) {
    crank.box(steel, 0, 0, side * 0.72, 3.24, 0.083, 0.064)
    for (const x of [-1.56, 0, 1.56]) {
      crank.add(new T.CylinderGeometry(0.085, 0.085, 0.18, 10).rotateX(Math.PI / 2), 0xb5a88c, x, 0, side * 0.69)
    }
  }
  const rods = new T.Mesh(crank.finish(), material)
  locomotive.add(rods)
  locomotive.receiveShadow = wagons.receiveShadow = wheels.receiveShadow = true
  const spot = softSpot()
  const contacts = new T.InstancedMesh(
    new T.PlaneGeometry(10, 3.2).rotateX(-Math.PI / 2).translate(0, -0.096, 0),
    new T.MeshBasicMaterial({ map: spot, color: 0x1b1108, transparent: true, opacity: 0.63, depthWrite: false }),
    carCount + 1,
  )
  const puff = exhaust(parent, spot, route)
  parent.add(locomotive, wagons, wheels, contacts)
  const car = new T.Object3D()
  const wheel = new T.Object3D()
  const matrix = new T.Matrix4()
  const driveAxles = [-1.56, 0, 1.56]
  const wagonAxles = [-2.18, 2.18]
  function update(seconds: number, position = distance) {
    const s = position(seconds)
    let index = 0
    for (let i = 0; i <= wagons.count; i++) {
      const center = s - i * pitch
      const axles = i ? wagonAxles : driveAxles
      const rear = route.at(center + axles[0], 0, 0.221)
      const front = route.at(center - axles[0], 0, 0.221)
      car.position.lerpVectors(rear, front, 0.5)
      const { x, y, z } = front.sub(rear)
      car.rotation.set(0, -Math.atan2(z, x), Math.atan2(y, Math.hypot(x, z)), 'YXZ')
      car.updateMatrix()
      if (i) wagons.setMatrixAt(i - 1, car.matrix)
      else {
        locomotive.position.copy(car.position)
        locomotive.quaternion.copy(car.quaternion)
      }
      contacts.setMatrixAt(i, car.matrix)
      const radius = i ? 0.377 : drivers
      wheel.rotation.z = -center / radius
      wheel.scale.set(radius, radius, 1)
      for (const a of axles) {
        wheel.position.set(a, radius, 0)
        wheel.updateMatrix()
        wheels.setMatrixAt(index++, matrix.multiplyMatrices(car.matrix, wheel.matrix))
      }
    }
    rods.position.set(0.19 * Math.cos(s / drivers), drivers - 0.19 * Math.sin(s / drivers), 0)
    for (const mesh of [wagons, wheels, contacts]) {
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    }
    puff(seconds, position)
  }
  update(0)
  const stageStation = () => update(10, () => route.photo)
  return { update, locomotive, crossingTime, stageStation }
}
