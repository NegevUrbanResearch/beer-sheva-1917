import { civicGarden } from './garden.ts'
import type { Point, World } from './world'

export const clothShop = 'garden-east.0.0'

export function destinations(world: World) {
  const home = world.buildings.find((b) => b.kind === 'mosque')!.at
  const governor = world.buildings.find((b) => b.kind === 'residence')!.at
  const palace = world.buildings.find((b) => b.kind === 'palace')!.at
  const market = world.roads.find((r) => r.id === 'market-road')!.points
  const orchard = world.roads.find((r) => r.id === 'orchard-road')!.points
  const station = world.buildings.find((b) => b.kind === 'station')!.at
  const air = world.buildings.find((b) => b.kind === 'hangar')!.at
  const bridge = world.crossings.find((b) => b.id === 'south')!.at
  const trestle = world.crossings.find((b) => b.id === 'north')!.at
  const wells = world.wells[1]
  const offset = ([x, z]: Point, u: number, v: number): Point => [x + u, z + v]
  const { point } = civicGarden(world)
  return [
    {
      id: 'mosque',
      pin: { name: 'Mosque', at: home, dx: 48, dy: -54 },
      name: 'Great Mosque',
      description: 'Look across the street toward the south gate and prayer hall.',
      at: offset(home, 9.5, 35),
      target: offset(home, 5, -0.9),
      tilt: 0.17,
    },
    {
      id: 'garden',
      name: 'Civic garden',
      description: 'The March aerial shows the paths. The gardener is an imagined scene.',
      at: offset(governor, -42, 39),
      target: governor,
      tilt: 0.085,
    },
    {
      id: 'market',
      pin: { name: 'Market', at: market[3], dx: 74, dy: 14 },
      name: 'Market street',
      description: 'The first row on the left includes an imagined cloth shop. Photographs suggest the shopfronts.',
      at: market[1],
      target: market[6],
      tilt: 0.015,
    },
    {
      id: 'orchard',
      pin: { name: 'Orchard', at: orchard[6], dx: -20, dy: 54 },
      name: 'Orange garden',
      description: 'The survey marks an orchard above the wadi.',
      at: offset(orchard[6], 12, 16),
      target: offset(orchard[6], 40, 48),
      tilt: 0,
    },
    {
      id: 'station',
      pin: { name: 'Station', at: station, dx: 0, dy: -54 },
      name: 'Railway station',
      description: 'Watch the steam train stop on the inner track. The passing loop and timetable are inferred.',
      train: 'station' as const,
      at: offset(station, 29, -6),
      target: offset(station, 5, -7),
      tilt: 0.05,
    },
    {
      id: 'bridge',
      pin: { name: 'Viaduct', at: bridge, dx: 0, dy: 54 },
      name: 'Railway bridge',
      description: 'Watch the train cross the stone arches over the dry channel.',
      train: 'bridge' as const,
      at: offset(bridge, -37, 37),
      target: bridge,
      tilt: 0.045,
    },
    {
      id: 'well',
      name: 'Wells',
      description: 'One of five mapped wells. The stonework is inferred.',
      at: offset(wells, 5, -9),
      target: wells,
      tilt: -0.05,
    },
    {
      id: 'airfield',
      name: 'Aerodrome',
      description: 'Possible surviving shelters. Spring occupancy is unknown.',
      at: offset(air, -31, 26),
      target: air,
      tilt: 0.035,
    },
    {
      id: 'residence',
      name: 'Governor’s residence',
      description: 'The hipped roof and balcony face the garden. The gabled house stands across the adjoining street.',
      at: offset(governor, -12, 25),
      target: governor,
      tilt: 0.155,
    },
    {
      id: 'palace',
      pin: { name: 'Palace', at: palace, dx: -76, dy: 0 },
      name: 'Government palace',
      description: 'Three arches face the road beside the garden.',
      at: point(-37, 4),
      target: palace,
      tilt: 0.16,
    },
    {
      id: 'palace-street',
      name: 'Palace street view',
      description: 'A two-horse carriage waits beside the garden. Its position and driver are inferred.',
      at: point(-28.6, 18.5),
      target: point(-25.2, 14.8),
      tilt: -0.12,
    },
    {
      id: 'fountain',
      name: 'Garden fountain',
      description: 'Wartime photographs show the column and basin. The stonework and water level are estimates.',
      at: point(11, 0),
      target: point(0, 0),
      tilt: 0.14,
    },
    {
      id: 'court',
      name: 'Above the mosque court',
      description: 'Fly over the portico and the three rooms opposite it.',
      at: offset(home, 21, 9),
      target: offset(home, 10, -2),
      tilt: -0.77,
      altitude: 17,
    },
    {
      id: 'trestle',
      pin: { name: 'Trestle', at: trestle, dx: 0, dy: -54 },
      name: 'Timber trestle',
      description: 'See the timber supports at the northern crossing. The photograph’s location is uncertain.',
      at: offset(trestle, -30, 21),
      target: trestle,
      tilt: 0.07,
    },
    {
      id: 'overview',
      name: 'Above the Old City',
      description: 'Fly over the grid, railway and wadi.',
      at: offset(home, 427, 710),
      target: offset(home, 120, 130),
      tilt: -0.675,
      altitude: 497,
    },
  ]
}

export type Place = ReturnType<typeof destinations>[number]

export function streetDistance(points: number[][], x: number, z: number) {
  let nearest = Infinity
  for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1]
    const dx = points[i][0] - a, dz = points[i][1] - b
    const length2 = dx * dx + dz * dz
    const t = length2 ? Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / length2)) : 0
    nearest = Math.min(nearest, Math.hypot(x - a - t * dx, z - b - t * dz))
  }
  return nearest
}

export function nearby(world: World) {
  const names: Record<string, string> = {
    mosque: 'Great Mosque',
    station: 'Railway station',
    waterTower: 'Railway water tower',
    hangar: 'Aerodrome',
    hospital: 'Hospital area',
    residence: 'Governor’s residence',
    gabled: 'Gabled house',
    palace: 'Government palace',
  }
  const sites = world.buildings.flatMap(({ kind, at }) => (names[kind] ? [{ name: names[kind], at }] : []))
  for (const at of world.wells) sites.push({ name: 'Wells', at })
  for (const { at } of world.crossings) sites.push({ name: 'Railway bridge', at })
  const market = world.roads.find((r) => r.id === 'market-road')!
  const garden = civicGarden(world)
  const verge = 6
  return (x: number, z: number) => {
    const [u, v] = garden.local(x, z)
    const fromMarket = streetDistance(market.points, x, z)
    const outside = garden.outside(u, v)
    const mosqueApproach = v < 0 && v > -40.4 && Math.abs(u) < 6
    const approach = mosqueApproach || (Math.abs(u) < 35.4 && Math.abs(v) < 16) ||
      (Math.abs(v) < 34.4 && Math.abs(u) < 16)
    if (outside <= 0 || (approach && fromMarket > market.width / 2)) return 'Civic garden'
    let nearest = Math.hypot(x + 250, z - 320) < 405 ? 'Old City' : 'Negev'
    let distance = 170
    for (const site of sites) {
      const d = Math.hypot(x - site.at[0], z - site.at[1])
      if (site.name === names.gabled && d > 18) continue
      if (d < distance) {
        nearest = site.name
        distance = d
      }
    }
    if (nearest === 'Government palace' && distance < 39) return nearest
    if (fromMarket < market.width / 2 + verge) nearest = 'Market street'
    return nearest
  }
}

type Street = { name: string; he: string; points: number[][] }

export function modernStreet(streets: Street[], x: number, z: number, distance = 25) {
  let closest: Street | undefined
  for (const street of streets) {
    const d = streetDistance(street.points, x, z)
    if (d < distance) {
      distance = d
      closest = street
    }
  }
  return closest
}

function drawPlan(
  ctx: CanvasRenderingContext2D, world: World, garden: ReturnType<typeof civicGarden>,
  scale: number, detail: boolean,
) {
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const reach = Math.hypot(ctx.canvas.width, ctx.canvas.height) / scale
  for (const channel of world.channels) {
    function extend(i: number, j: number) {
      const [x, z, width] = channel[i], [a, b] = channel[j]
      if (world.channels.some(other => other !== channel && streetDistance(other, x, z) < width)) return
      const k = reach / Math.hypot(x - a, z - b)
      ctx.lineTo(x + (x - a) * k, z + (z - b) * k)
    }
    ctx.beginPath()
    extend(0, 1)
    for (const [a, b] of channel) ctx.lineTo(a, b)
    extend(channel.length - 1, channel.length - 2)
    ctx.lineWidth = channel[0][2] * 0.78
    ctx.strokeStyle = '#718987'
    ctx.stroke()
  }
  ctx.fillStyle = '#72845b'
  for (const g of world.gardens) {
    ctx.beginPath()
    if (g.kind === 'garden') {
      for (const corner of garden.corners) ctx.lineTo(...garden.point(...corner))
    } else for (const [a, b] of g.points) ctx.lineTo(a, b)
    ctx.fill()
  }
  if (detail) {
    ctx.save()
    ctx.translate(garden.x, garden.z)
    ctx.rotate(garden.angle)
    ctx.strokeStyle = '#fae6bd'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(0, 0, 14.5, 0, Math.PI * 2)
    for (const gate of garden.gates) {
      ctx.moveTo(0, 0)
      ctx.lineTo(...gate)
    }
    ctx.stroke()
    ctx.fillStyle = '#fff5d9'
    for (const gate of garden.gates) {
      ctx.beginPath()
      ctx.arc(...gate, 2.4, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }
  for (const r of world.roads) {
    ctx.beginPath()
    for (const [a, b] of r.points) ctx.lineTo(a, b)
    ctx.lineWidth = Math.max(r.width * 0.51, 1.6 / scale)
    ctx.strokeStyle = '#c8bda5'
    ctx.stroke()
  }
  for (const r of Object.values(world.tracks)) {
    ctx.beginPath()
    for (const [a, b] of r) ctx.lineTo(a, b)
    ctx.strokeStyle = '#d19a5e'
    ctx.lineWidth = 3.3 / scale
    ctx.stroke()
  }
  for (const b of world.buildings) {
    ctx.save()
    ctx.translate(...b.at)
    ctx.rotate(b.bearing)
    ctx.fillStyle = '#ffffff45'
    if (b.inferredForm === 'courtyard') {
      for (const { u, v, width, depth } of b.court.parts)
        ctx.fillRect(u - width / 2, v - depth / 2, width, depth)
    } else ctx.fillRect(-b.width / 2, -b.depth / 2, b.width, b.depth)
    ctx.restore()
  }
}

type Position = { x: number; z: number }

export function mapView(world: World, canvas: HTMLCanvasElement, streets: Street[], train: Position) {
  const ctx = canvas.getContext('2d')!
  const locate = nearby(world)
  const garden = civicGarden(world)
  const landmarks = world.buildings.flatMap(({ at, kind, id }) => {
    if (kind === 'mosque') return [{ at, name: 'Mosque' }]
    if (kind === 'palace') return [{ at, name: 'Palace' }]
    if (id === clothShop) return [{ at, name: 'Shops' }]
    return []
  })
  const plots = world.gardens.filter(g => g.kind === 'orchard').map((g) => {
    const path = new Path2D()
    for (const p of g.points) path.lineTo(...p)
    path.closePath()
    return path
  })
  const label = document.querySelector<HTMLElement>('#near')!
  const today = document.getElementById('today')!
  const english = document.getElementById('english')!
  const hebrew = document.getElementById('hebrew')!
  const marker = document.getElementById('mini-train')!
  function track(x: number, z: number, scale: number) {
    const dx = (train.x - x) * scale, dz = (train.z - z) * scale
    const distance = Math.hypot(dx, dz)
    const outside = distance > 136
    if (marker.hidden !== outside) marker.hidden = outside
    if (outside) return
    const k = Math.min(1, 106 / distance)
    marker.style.left = 50 + dx * k * 100 / 288 + '%'
    marker.style.top = 50 + Math.max(-68, dz * k) * 100 / 288 + '%'
  }
  return (x: number, z: number, yaw: number, altitude: number, redraw: boolean, destination?: string) => {
    const scale = 144 / Math.min(2150, Math.max(80, altitude * 3.2))
    track(x, z, scale)
    if (!redraw) return
    ctx.fillStyle = '#162420d9'
    ctx.clearRect(0, 0, 288, 288)
    ctx.fillRect(0, 0, 288, 288)
    ctx.save()
    ctx.translate(144, 144)
    ctx.scale(scale, scale)
    ctx.translate(-x, -z)
    drawPlan(ctx, world, garden, scale, altitude < 35)
    ctx.restore()
    ctx.fillStyle = '#fffcec'
    ctx.font = 'bold 25px Segoe UI'
    ctx.textAlign = 'center'
    if (altitude < 35 && canvas.clientWidth >= 100) {
      ctx.strokeStyle = '#172420'
      ctx.lineWidth = 6
      for (const { at: [a, b], name } of landmarks) {
        const dx = (a - x) * scale, dz = (b - z) * scale
        const distance = Math.hypot(dx, dz)
        if (distance < 46 || distance > 172) continue
        const k = Math.min(1, (name === 'Shops' ? 101 : 91) / distance)
        const px = 144 + dx * k, py = 144 + dz * k + 8
        ctx.strokeText(name, px, py)
        ctx.fillText(name, px, py)
      }
    }
    ctx.strokeStyle = '#172420'
    ctx.lineWidth = 5
    ctx.strokeText('N', 144, 32)
    ctx.fillText('N', 144, 32)
    direction(ctx, 144, 144, yaw, 1)
    let nearest = locate(x, z)
    for (const path of plots) {
      if (ctx.isPointInPath(path, x, z)) nearest = 'Orange garden'
    }
    const place = destination ?? (altitude > 220 ? 'Beer Sheva' : nearest)
    if (label.textContent !== place) label.textContent = place
    const radius = nearest === 'Civic garden' ? Infinity : undefined
    const street = altitude < 60 ? modernStreet(streets, x, z, radius) : undefined
    today.hidden = !street
    if (street && english.textContent !== street.name) {
      english.textContent = street.name
      hebrew.textContent = street.he
    }
  }
}

function direction(ctx: CanvasRenderingContext2D, x: number, y: number, yaw: number, size: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size, size)
  ctx.rotate(-yaw)
  ctx.beginPath()
  ctx.moveTo(0, -19)
  ctx.lineTo(13, 13)
  ctx.lineTo(0, 9)
  ctx.lineTo(-13, 13)
  ctx.closePath()
  ctx.fillStyle = '#ffce71'
  ctx.strokeStyle = '#172420'
  ctx.lineWidth = 4
  ctx.stroke()
  ctx.fill()
  ctx.restore()
}

export function townMap(world: World, places: Place[], train: Position, go: (place: Place) => void) {
  const plan = document.getElementById('plan')!
  const canvas = plan.querySelector('canvas')!
  const ctx = canvas.getContext('2d')!
  const garden = civicGarden(world)
  const marker = document.getElementById('train-pin')!
  const highlight = document.getElementById('place-pin')!
  const list = document.getElementById('list')!
  const sites = places.map(place => {
    const card = document.createElement('button')
    const image = new Image()
    image.alt = ''
    image.fetchPriority = 'low'
    image.src = './places/' + place.id + '.jpg'
    const label = document.createElement('span')
    const description = document.createElement('small')
    description.textContent = place.description
    label.append(place.name, description)
    card.append(image, label)
    card.dataset.place = place.id
    card.onclick = () => go(place)
    list.append(card)
    let button: HTMLButtonElement | undefined
    if (place.pin) {
      button = document.createElement('button')
      button.className = 'landmark'
      button.textContent = place.pin.name
      button.dataset.place = place.id
      button.onclick = card.onclick
      plan.append(button)
    }
    return { place, card, button, at: place.pin?.at ?? place.at }
  })
  function draw(x: number, z: number, yaw: number) {
    const w = plan.clientWidth, h = plan.clientHeight
    const density = Math.min(devicePixelRatio, 2)
    canvas.width = w * density
    canvas.height = h * density
    ctx.scale(density, density)
    const points = [...world.tracks.main, ...sites.map(site => site.at)]
    const xs = points.map(at => at[0]).concat(x)
    const zs = points.map(at => at[1]).concat(z)
    const midX = (Math.min(...xs) + Math.max(...xs)) / 2
    const midZ = (Math.min(...zs) + Math.max(...zs)) / 2
    const scale = Math.min((w - 58) / (Math.max(...xs) - Math.min(...xs)),
      (h - 58) / (Math.max(...zs) - Math.min(...zs)))
    const left = w / 2 - midX * scale, top = h / 2 - midZ * scale
    ctx.save()
    ctx.translate(left, top)
    ctx.scale(scale, scale)
    drawPlan(ctx, world, garden, scale, false)
    ctx.restore()
    ctx.font = 'bold 14px Segoe UI'
    ctx.fillStyle = '#fff5d9'
    ctx.textAlign = 'center'
    ctx.fillText('↑ N', w - 27, 26)
    const metres = scale > 0.25 ? 200 : 500
    ctx.fillRect(16, h - 14, metres * scale, 2)
    ctx.fillText(metres + ' m', 16 + metres * scale / 2, h - 21)
    const locations: Point[] = sites.map(({ at }) => [left + at[0] * scale, top + at[1] * scale])
    const route = world.tracks.main.map(([a, b]) => [left + a * scale, top + b * scale])
    const labels: Point[] = []
    const labelWidth = plan.querySelector<HTMLElement>('.landmark')!.offsetWidth
    const inset = labelWidth / 2 + 6
    const offset = labelWidth / 2 - 16
    highlight.hidden = true
    for (const [i, { place, card, button }] of sites.entries()) {
      const [px, py] = locations[i]
      const show = () => {
        highlight.dataset.place = place.id
        highlight.style.left = px + 'px'
        highlight.style.top = py + 'px'
        highlight.hidden = false
        button?.classList.add('highlight')
      }
      button?.classList.remove('highlight')
      if (card.matches(':hover, :focus-visible')) show()
      card.onmouseenter = card.onfocus = show
      card.onmouseleave = card.onblur = () => {
        if (highlight.dataset.place === place.id) highlight.hidden = true
        button?.classList.remove('highlight')
      }
      if (!place.pin || !button) continue
      const { dx, dy } = place.pin
      let bx = px + dx, by = py + dy, best = Infinity
      for (let u = inset; u <= w - inset; u += 8) {
        for (let v = 28; v <= h - 28; v += 8) {
          const score = (u - px - dx) ** 2 + (v - py - dy) ** 2
          if (score >= best) continue
          if (labels.some(([a, b]) => Math.abs(a - u) < labelWidth + 6 && Math.abs(b - v) < 50)) continue
          if (locations.some(([a, b]) => Math.abs(a - u) < inset + 4 && Math.abs(b - v) < 32)) continue
          const clearance = Math.min(streetDistance(route, u - offset, v), streetDistance(route, u + offset, v))
          const cost = score + 100 * Math.max(0, 46 - clearance) ** 2
          if (cost < best) {
            bx = u
            by = v
            best = cost
          }
        }
      }
      labels.push([bx, by])
      button.style.left = bx + 'px'
      button.style.top = by + 'px'
      button.style.setProperty('--pin-x', px - bx + 'px')
      button.style.setProperty('--pin-y', py - by + 'px')
      ctx.beginPath()
      ctx.moveTo(px, py)
      ctx.lineTo(bx, by)
      ctx.lineWidth = 2
      ctx.strokeStyle = '#ffd28a'
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(px, py, 5, 0, 2 * Math.PI)
      ctx.strokeStyle = '#192e2a'
      ctx.fill()
      ctx.stroke()
    }
    direction(ctx, left + x * scale, top + z * scale, yaw, 0.72)
    function track() {
      marker.style.left = left + train.x * scale + 'px'
      marker.style.top = top + train.z * scale + 'px'
    }
    track()
    return track
  }
  return draw
}
