import * as T from 'three'
import { carrotStick } from './carrot'

export const endings = {
  withdraw: { sound: 'snort', cue: 0.4, duration: 0.8 },
  bite: { sound: 'crunch', cue: 0.36, duration: 1.2 },
} as const
export type Turbo = { phase: 'off' | 'offer' | keyof typeof endings; time: number; ridden: number }

export function ridingMotion() {
  return {
    stride: 0, time: 0, lean: 0, lastYaw: undefined as number | undefined,
    phase: 'off' as Turbo['phase'], extension: 0, start: 0, drag: 0, swing: 0,
  }
}

type Section = [x: number, y: number, distance: number, halfWidth: number, radius: number]

export function mount(camera: T.PerspectiveCamera) {
  const vertices: number[] = [], colors: number[] = [], indices: number[] = []
  function loft(profile: Section[], color: number, sides = 12, upright = false) {
    const tint = new T.Color(color)
    for (const [row, [x, y, d, width, radius]] of profile.entries()) {
      const start = vertices.length / 3
      for (let i = 0; i < sides; i++) {
        const angle = i * Math.PI * 2 / sides
        const u = Math.cos(angle), v = Math.sin(angle)
        const flare = u * Math.sign(x)
        vertices.push(x + width * u, upright ? y : y + radius * v, upright ? radius * (v + 0.3 * flare) - d : -d)
        const light = upright
          ? (1.18 - 1.11 * (row / (profile.length - 1)) ** 1.7) * (1 - 0.84 * u ** 4)
          : 0.74 + 0.26 * v
        colors.push(tint.r * light, tint.g * light, tint.b * light)
        if (!row) continue
        const a = start + i, b = start + (i + 1) % sides
        indices.push(a - sides, a, b, a - sides, b, b - sides)
      }
    }
  }

  const leather = 0x41211a, brass = 0xe6b05c
  loft([
    [0, -81, 55, 18, 18], [0, -74, 70, 15, 20], [0, -70, 81, 12.5, 20],
    [0, -66.5, 91, 10.8, 19], [0, -65, 98, 10, 18.5], [0, -64, 103, 10.6, 17.5],
    [0, -63, 108, 11.6, 16], [0, -63, 112, 12.6, 15], [0, -64, 117, 13, 14],
    [0, -66, 121, 12.5, 13], [0, -68, 124, 11, 12], [0, -72, 127, 10, 12],
    [0, -77, 130, 9, 12], [0, -83, 133, 8.5, 12], [0, -87, 135, 8, 10],
    [0, -89, 139, 6.5, 7], [0, -89, 141, 0, 0],
  ], 0xa8552e, 32)

  loft([
    [0, -65, 95, 10, 17.3], [0, -65, 95.5, 10.9, 19],
    [0, -65, 99.5, 11.1, 19.5], [0, -65, 100, 10, 18],
  ], leather, 32)
  for (const d of [96, 99]) {
    const r = 19.2 + (d - 96) / 8
    loft([[0, -65, d, 11, r], [0, -65, d + 0.25, 11.1, r + 0.05]], 0xcf955d, 32)
  }
  for (const side of [-1, 1]) {
    const x = 9.2 * side
    loft([
      [x, -55, 94.8, 1.3, 1.3], [x, -55, 95, 1.8, 1.8], [x, -55, 96, 2.2, 2.2], [x, -55, 99, 2, 2],
    ], leather)
    loft([
      [x, -55, 94.4, 0, 0], [x, -55, 94.6, 1, 1],
      [x, -55, 95, 1.45, 1.45], [x, -55, 96, 1.5, 1.5],
    ], brass, 16)
    const rein: Section[] = [
      [28 * side, -51, 49, 1, 0.5],
      [23 * side, -51, 65, 1, 0.5], [19.5 * side, -54.2, 79, 1.1, 0.5],
      [17.5 * side, -55, 86, 1.1, 0.55], [16 * side, -55.5, 92, 1.05, 0.6],
      [14 * side, -56, 99, 1, 0.65], [12.1 * side, -56.8, 106, 1, 0.75],
      [10.4 * side, -58.2, 113, 1, 0.8],
    ]
    loft(rein, leather)
    loft(rein.map(([x, y, d]) => [x - 0.5 * side, y + 0.5, d, 0.14, 0.1]), 0xa66b45, 6)
  }

  loft([
    [0, -59, 60, 3.8, 3], [0, -53, 77, 3.5, 4], [0, -50, 86, 3, 4],
    [0, -48, 93, 2.5, 3.1], [0, -49.5, 95, 2.1, 1.2],
  ], 0x36201a)
  const hair = [0x402419, 0x5e2f1a, 0x48261a, 0x371c13, 0x2d1b17]
  for (let i = -20; i <= 20; i++) {
    const x = i * 0.15, curl = Math.sin(i * 2.2), rise = Math.sin(i * 9.7)
    const fall = 0.65 * Math.abs(x) - 0.8 * rise
    loft([
      [2 * x + 4, -61, 59, 0, 0], [1.9 * x + 3 + curl, -54 - fall, 67, 0.46, 0.4],
      [1.8 * x + 3.3 + curl, -49 - fall, 74, 0.4, 0.5], [1.65 * x + 3.2 + curl, -47 - fall, 79, 0.5, 0.54],
      [1.5 * x + 2 + curl, -46.2 - fall, 83, 0.5, 0.5], [1.3 * x + 1, -45.5 - fall, 87, 0.5, 0.45],
      [1.1 * x + 0.3, -45 - fall, 91, 0.37, 0.46], [x, -46.6 - fall, 94, 0.38, 0.4],
      [x, -48, 96, 0, 0],
    ], hair[(i + 20) % hair.length], 6)
  }
  for (let i = -16; i <= 16; i++) {
    const x = i * 0.25, y = Math.sin(i * 4) - 0.3 * Math.abs(x)
    const curl = Math.cos(i * 2.5)
    loft([
      [x, -48, 100, 0.2, 0.3], [x - 0.5, -46 + y, 103, 0.6, 0.7],
      [x - 0.4, -45 + y, 105, 0.5, 0.8], [x + 0.2, -44.8 + y, 107, 0.48, 0.65],
      [x + 1.6 + curl, -45.7 + y, 110, 0.44, 0.65], [x + 2 + curl, -48 + y, 114 + y, 0.35, 0.4],
      [x + 1, -54 + y, 119 + i * 0.23, 0, 0],
    ], hair[(i + 16) % hair.length], 6)
  }

  const firstEar = vertices.length / 3
  for (const side of [-1, 1]) {
    const tilt = side < 0 ? -1 : 0.93
    loft([
      [5.7 * side, -52, 103, 3.3, 3.5], [6.6 * side, -48, 103, 2.9, 3.3],
      [7.4 * tilt, -46, 103, 3.1, 3.2], [8.4 * tilt, -44, 103.3, 3.55, 2.7],
      [9.55 * tilt, -42, 104, 3.45, 2.3], [10.45 * tilt, -40, 104.6, 2.8, 1.8],
      [10.8 * tilt, -39, 104.8, 2.25, 1.5], [11 * tilt, -38, 105, 1.6, 1.1],
      [11 * tilt, -37, 105.2, 0.86, 0.6],
      [10.8 * tilt, -36.5, 105.3, 0, 0],
    ], 0x974627, 24, true)
  }
  const geometry = new T.BufferGeometry()
  const position = new T.Float32BufferAttribute(vertices, 3).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position', position)
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const head = new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }))
  const { stick, string, carrot } = carrotStick(head.material)
  const root = new T.Group()
  root.add(head, stick)
  root.name = 'mount'
  const ears = position.array.slice(firstEar * 3)
  const muzzle = new T.Vector3(), grip = new T.Vector3()
  function update(dt: number, ride: ReturnType<typeof ridingMotion>, speed: number, yaw: number, reduced: boolean, turbo: Turbo) {
    const { stride } = ride
    const pace = reduced ? 0 : Math.min(speed / 5, 1)
    const turn = T.MathUtils.clamp((yaw - (ride.lastYaw ?? yaw)) / Math.max(dt, 0.001), -2, 2)
    ride.lastYaw = yaw
    ride.lean = reduced ? 0 : T.MathUtils.damp(ride.lean, turn * 0.032, 6, dt)
    const gallop = T.MathUtils.smoothstep(speed, 6, 13)
    head.rotation.x = pace * T.MathUtils.lerp(0.011 * Math.sin(stride - 0.6), 0.017 * Math.sin(stride * 0.5), gallop)
    const framing = Math.tan(camera.fov * Math.PI / 360) / Math.tan(65 * Math.PI / 360)
    root.scale.set(1, framing, 1).multiplyScalar(0.0025)

    const t = turbo.time
    if (ride.phase !== turbo.phase) {
      ride.start = ride.extension
      ride.phase = turbo.phase
    }
    const { phase, start, lean } = ride
    const { smoothstep } = T.MathUtils
    const offer = phase === 'offer', bite = phase === 'bite'
    if (offer) ride.extension = T.MathUtils.lerp(start, 1, smoothstep(t, 0, 0.66))
    else if (bite) ride.extension = 1 - smoothstep(t, 0.71, endings.bite.duration)
    else if (phase === 'withdraw') ride.extension = start * (1 - smoothstep(t, 0, 0.68))
    else ride.extension = 0
    const { extension } = ride
    const bitten = t - endings.bite.cue
    const catchUp = bite && !reduced ? smoothstep(bitten, -0.28, 0) * (1 - smoothstep(bitten, 0, 0.21)) : 0
    const attempt = offer && !reduced ? Math.max(0, Math.cos((t - 0.82) * 1.3)) ** 20 : 0
    const loss = !reduced && phase === 'withdraw' ? Math.sin(Math.PI * t / endings.withdraw.duration) * start : 0
    const attention = reduced ? 0 : bite ? 1 - smoothstep(t, 0.47, 1.05) : extension
    const reach = reduced ? 0 : bite ? smoothstep(t, 0, endings.bite.cue) * (1 - smoothstep(t, 0.43, 0.83)) : attempt
    head.rotation.x += 0.021 * attention + 0.072 * reach
    const tilt = lean * (1 - catchUp)
    head.rotation.z = tilt + 0.009 * pace * Math.sin(stride * 0.5)
    head.rotation.y = tilt * 0.75 - 0.043 * attention - 0.035 * reach - 0.11 * loss - 0.084 * catchUp
    head.position.z = -6 * reach
    stick.visible = reduced ? offer || bite : extension > 0
    ride.time = reduced ? 0 : ride.time + dt
    ride.drag = reduced ? 0 : T.MathUtils.damp(ride.drag, speed, 3.8, dt)
    if (stick.visible) {
      const away = reduced ? 0 : 1 - extension
      const sway = 0.075 * Math.sin(ride.time * 4.7) - 1.3 * lean
      const bob = pace * Math.sin(stride * 0.5)
      const tug = bite && bitten >= 0 && !reduced ? Math.sin(bitten * 20) * Math.exp(-bitten * 5) : 0
      const sweep = Math.min(147, 76 + 43 * camera.aspect)
      stick.position.set(49 + sweep * away + 5 * attempt,
        -17 - 126 * away ** 2 + bob + 8 * tug + 6 * attempt, -208 - 3 * attempt)
      const pull = (offer ? 0.38 : -0.58) * Math.sin(away * Math.PI)
      ride.swing = reduced ? 0 : T.MathUtils.damp(ride.swing, pull, 12, dt)
      string.rotation.z = reduced ? 0 : (sway + tug * 0.45 + ride.swing) * (1 - catchUp)
      string.rotation.x = reduced ? 0 : -0.012 * (speed - ride.drag) - 0.005 * ride.drag + 0.044 * bob
      carrot.visible = !bite || bitten < 0
      carrot.rotation.z = -0.17 + sway * 0.42
      if (catchUp) {
        muzzle.set(4, -89, -139).applyQuaternion(head.quaternion).add(head.position)
        grip.set(0, -17, 0).applyQuaternion(carrot.quaternion).add(carrot.position).applyQuaternion(string.quaternion)
        stick.position.lerp(muzzle.sub(grip), catchUp)
      }
    } else ride.swing = 0
    const flick = Math.sin(ride.time * 2.1)
    const sway = 0.023 * pace * Math.cos(stride * 0.5)
    const left = 0.21 * Math.max(0, flick) ** 12 + sway
    const right = 0.21 * Math.max(0, -flick) ** 12 + sway
    const perk = 0.29 * attention - 0.58 * loss
    for (let i = 0; i < ears.length; i += 3) {
      const x = ears[i], y = ears[i + 1]
      const tip = Math.max(0, y + 48)
      position.setXY(firstEar + i / 3, x + tip * (x < 0 ? perk - left : right - perk), y + tip * perk * 0.7)
    }
    position.clearUpdateRanges()
    position.addUpdateRange(firstEar * 3, ears.length)
    position.needsUpdate = true
  }
  return { root, update }
}
