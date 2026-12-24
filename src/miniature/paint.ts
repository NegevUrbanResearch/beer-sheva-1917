import { colors } from '../eraColors'
import { buildings, channel, clamp, ease, layers, mix, track, type Building, type Point } from './model'

export type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

type Frame = {
  now: number
  era: number
  elapsed: number
  focus: number
  trainDuration: number
  growth: (b: Building) => number
}

export function paint(ctx: Context, { now, era, elapsed, focus, trainDuration, growth }: Frame) {
  const { width, height } = ctx.canvas
  ctx.resetTransform()
  ctx.clearRect(0, 0, width, height)
  const scale = width / 1610
  ctx.setTransform(scale, 0, 0, scale, width * .5, height * .521)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  const tilt = ease((now - .035) / .66)
  const zoom = 1 + .14 * focus
  const angle = -.022 + tilt * .045 + focus * .045
  const c = Math.cos(angle), s = Math.sin(angle)
  function project(x: number, z: number, h = 0): Point {
    const u = x + 245 - focus * 54, v = z - 307 + focus * 50
    return [(u * c - v * s) * zoom, ((u * s + v * c) * (.899 - tilt * .315) - h * (.5 + tilt * 1.53)) * zoom]
  }
  const ground = ([x, z]: Point) => project(x, z)
  const layer = layers[era]

  function path(points: Point[], fill?: string, stroke?: string, width = 1) {
    ctx.beginPath()
    for (const [x, y] of points) ctx.lineTo(x, y)
    if (fill) {
      ctx.closePath()
      ctx.fillStyle = fill
      ctx.fill()
    }
    if (stroke) {
      ctx.lineWidth = width
      ctx.strokeStyle = stroke
      ctx.stroke()
    }
  }

  function line(points: Point[], color: string, width: number) {
    path(points, undefined, color, width)
  }

  function dot([x, y]: Point, r: number, fill: string, rx = r) {
    ctx.beginPath()
    ctx.ellipse(x, y, rx, r, 0, 0, Math.PI * 2)
    ctx.fillStyle = fill
    ctx.fill()
  }

  ctx.globalAlpha = .16
  for (let j = -6; j < 6; j++) {
    line([project(j * 200, -900), project(j * 200, 1300)], '#8aa68e', 1)
    line([project(-1800, j * 200), project(1500, j * 200)], '#8aa68e', 1)
  }
  for (let x = -1000; x <= 600; x += 200) for (let z = -400; z < 1150; z += 200) {
    const [a, b] = project(x, z)
    line([[a - 7, b], [a + 7, b]], '#fcf0c0', 1.6)
    line([[a, b - 5], [a, b + 5]], '#fcf0c0', 1.6)
  }
  for (let j = -4; j <= 4; j++) {
    const points = channel.map(([x, z, w], i) => project(x, z + j * w * .121 + Math.sin(i * 3 + j * .62) * 4))
    ctx.beginPath()
    ctx.moveTo(...points[0])
    for (let i = 1; i < points.length - 1; i++) {
      const [x, y] = points[i], [a, b] = points[i + 1]
      ctx.quadraticCurveTo(x, y, (a + x) * .5, (b + y) * .5)
    }
    const bank = Math.abs(j) === 4
    ctx.lineWidth = bank ? 3 : 1.25
    ctx.strokeStyle = '#82b4aa'
    ctx.globalAlpha = (bank ? .72 : .47) * (.5 + .5 * ease(now / .42))
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  for (const garden of layer.gardens) {
    path(garden.map(ground), '#365443', '#83a484', 1.4)
    ctx.save()
    ctx.clip()
    ctx.beginPath()
    for (let x = -420; x < -70; x += 14) for (let z = 110; z < 720; z += 15) {
      if (x < -315 && z > 300 || x >= -315 && z < 375) continue
      const [a, b] = project(x, z)
      ctx.moveTo(a + 3, b)
      ctx.ellipse(a, b, 3, 1.95, 0, 0, Math.PI * 2)
    }
    ctx.fillStyle = '#a3bd83'
    ctx.fill()
    ctx.restore()
  }

  const roads = layer.roads.map(road => {
    const length = road.length * ease((elapsed - road.delay) / .37)
    const points: Point[] = []
    for (const [i, point] of road.points.entries()) {
      if (road.distances[i] > length) {
        points.push(ground(road.at(length)))
        break
      }
      points.push(ground(point))
    }
    return { points, width: road.width * zoom }
  })
  for (const { points, width } of roads) line(points, '#768979', width)
  for (const { points, width } of roads) line(points, '#2b453e', width - 2.3)

  ctx.save()
  const rails = track.points.map(ground)
  if (era === 0) {
    ctx.globalAlpha = .25 + .75 * ease(now / .36)
    line(rails, colors.core, 3)
    ctx.setLineDash([1.1, 8])
    line(rails, colors.core, 9)
  } else {
    ctx.setLineDash([12, 9])
    line(rails, colors.lifted, 3.4)
  }
  ctx.restore()
  if (era === 0 && now < trainDuration) {
    const distance = mix(track.distances[6] - 180, track.distances[15] + 210, clamp((now - .08) / (trainDuration - .18)))
    ctx.save()
    ctx.globalAlpha = ease((now - .15) / .34) * ease((trainDuration - now) / .26)
    for (let j = 4; j >= 0; j--) {
      const [x, y] = ground(track.at(distance - 32 * j))
      const [u, v] = ground(track.at(distance - 32 * j + 5))
      ctx.save()
      ctx.translate(x, y - 5)
      ctx.rotate(Math.atan2(v - y, u - x))
      ctx.fillStyle = '#172823'
      ctx.strokeStyle = '#fff0c3'
      ctx.lineWidth = 2.8
      ctx.fillRect(-13, -7, 26, 14)
      ctx.strokeRect(-13, -7, 26, 14)
      ctx.fillStyle = '#ffda91'
      if (j) ctx.fillRect(-9, -3, 18, 4)
      else {
        ctx.fillRect(-12, -6, 9, 11)
        dot([9, -7], 4, '#ffda91')
      }
      ctx.restore()
    }
    for (let j = 0; j < 6; j++) {
      const phase = (now * 1.2 + j / 6) % 1
      const [x, y] = ground(track.at(distance - phase * 137))
      dot([x + 8 + phase * 16, y - 15 - 29 * phase + Math.sin(j * 13) * 2],
        2.7 + phase * 6, 'rgba(250,240,215,' + (.79 * (1 - phase)) + ')')
    }
    ctx.restore()
  }

  for (const b of buildings) {
    const v = growth(b)
    if (!v) continue
    const [sx, sy] = project(b.x, b.z)
    if (Math.abs(sx) > 930 || Math.abs(sy) > 480) continue
    const expanding = era === b.era
    const pop = expanding ? 1 + 2.35 * (v - 1) ** 3 + 1.35 * (v - 1) ** 2 : v
    const alpha = clamp(v * 3.5)
    ctx.globalAlpha = alpha
    for (const piece of b.pieces) {
      const h = piece.height * pop
      const base = piece.corners.map(ground)
      const top = piece.corners.map(([x, z]) => project(x, z, h))
      path(base.map(([x, y]) => [x + h * 1.1, y + h * .45]), '#0e1c19a3')
      for (let j = 0; j < 4; j++) {
        const n = (j + 1) % 4
        if (base[n][0] <= base[j][0]) {
          path([base[j], base[n], top[n], top[j]], base[n][1] < base[j][1] ? b.dark : b.light, '#1c302c')
        }
      }
      path(top, b.color, '#172620', 1.05)
      if (piece.ridge) {
        const ridge = piece.ridge.map(([x, z]) => project(x, z, h + 2.4 * pop))
        path([top[0], top[1], ridge[1], ridge[0]], b.light)
        line(ridge, '#ffefd2', 1.22)
      }
      if (v < 1 && expanding && v > .24) {
        ctx.globalAlpha = alpha * .54 * Math.sin((v - .24) * Math.PI / .76)
        path(top, '#fff6dc')
        ctx.globalAlpha = alpha
      }
    }
    if (b.kind === 'mosque') {
      const [x, y] = project(b.x, b.z, 10 * pop)
      dot([x, y - 2 * pop], 6 * pop, '#fff0b6', 7.8)
      const [u, r] = project(b.x + 8, b.z - 7, 10 * pop)
      path([[u - 2, r], [u - 2, r - 19 * pop], [u, r - 26 * pop], [u + 2, r - 19 * pop], [u + 2, r]],
        colors.core, '#18241f', .85)
      line([[u - 3, r - 16 * pop], [u + 3, r - 16 * pop]], '#fff2d0', 2.1)
    }
    if (b.kind === 'waterTower') {
      for (const d of [-3, 3]) dot(project(b.x + d, b.z, 11 * pop), 2.6, b.dark, 3.9)
    }
  }
  ctx.globalAlpha = 1
  for (const tree of layer.trees) {
    const value = ease((elapsed - tree.delay) / .23)
    if (!value) continue
    const [x, y] = project(tree.x, tree.z)
    const top: Point = [x, y - tree.height * value]
    line([[x, y], top], '#acc195', 1.3)
    dot(top, value * (tree.cypress ? 7 : 4), '#87b687', tree.cypress ? 2.3 : 4.9)
  }
}
