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
  const wells = world.wells[1]
  const offset = ([x, z]: Point, u: number, v: number): Point => [x + u, z + v]
  const { point } = civicGarden(world)
  return [
    {
      name: 'Great Mosque',
      description: 'Look across the street toward the south gate and prayer hall.',
      at: offset(home, 9.5, 35),
      target: offset(home, 5, -0.9),
      tilt: 0.17,
    },
    {
      name: 'Civic garden',
      description: 'The March aerial shows the paths. The gardener is an imagined scene.',
      at: offset(governor, -42, 39),
      target: governor,
      tilt: 0.085,
    },
    {
      name: 'Market street',
      description: 'The first row on the left includes an imagined cloth shop. Photographs suggest the shopfronts.',
      at: market[1],
      target: market[6],
      tilt: 0.015,
    },
    {
      name: 'Orange garden',
      description: 'The survey marks an orchard above the wadi.',
      at: offset(orchard[6], 12, 16),
      target: offset(orchard[6], 40, 48),
      tilt: 0,
    },
    {
      name: 'Railway station',
      description: 'The passenger building west of the goods yard.',
      at: offset(station, 22, -21),
      target: station,
      tilt: 0.08,
    },
    {
      name: 'Railway bridge',
      description: 'Two groups of stone arches over the dry channel.',
      at: offset(bridge, -37, 37),
      target: bridge,
      tilt: 0.045,
    },
    {
      name: 'Wells',
      description: 'One of five mapped wells. The stonework is inferred.',
      at: offset(wells, 5, -9),
      target: wells,
      tilt: -0.05,
    },
    {
      name: 'Aerodrome',
      description: 'Possible surviving shelters. Spring occupancy is unknown.',
      at: offset(air, -31, 26),
      target: air,
      tilt: 0.035,
    },
    {
      name: 'Governor’s residence',
      description: 'The hipped roof and balcony face the garden. The gabled house stands across the adjoining street.',
      at: offset(governor, -12, 25),
      target: governor,
      tilt: 0.155,
    },
    {
      name: 'Government palace',
      description: 'Three arches face the road beside the garden.',
      at: point(-37, 4),
      target: palace,
      tilt: 0.16,
    },
    {
      name: 'Palace street view',
      description: 'Look along the lane between the fountain garden and the planted field.',
      at: point(-35, -30),
      target: palace,
      tilt: 0.055,
    },
    {
      name: 'Garden fountain',
      description: 'Wartime photographs show the column and basin. The stonework and water level are estimates.',
      at: point(11, 0),
      target: point(0, 0),
      tilt: 0.14,
    },
    {
      name: 'Above the mosque court',
      description: 'Fly over the portico and the three rooms opposite it.',
      at: offset(home, 21, 9),
      target: offset(home, 10, -2),
      tilt: -0.77,
      altitude: 17,
    },
    {
      name: 'Above the Old City',
      description: 'Fly over the grid, railway and wadi.',
      at: offset(home, 427, 710),
      target: offset(home, 120, 130),
      tilt: -0.675,
      altitude: 497,
    },
  ]
}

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
    const outside = Math.max(Math.abs(u) - garden.halfWidth, Math.abs(v) - garden.halfDepth, (v - u - garden.diagonal) / Math.SQRT2)
    const mosqueApproach = v < 0 && Math.abs(u) < 6 && outside < 16
    const approach = mosqueApproach || (outside < 10 && Math.min(Math.abs(u), Math.abs(v)) < 16)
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

export function modernStreet(streets: Street[], x: number, z: number) {
  let closest: Street | undefined
  let distance = 25
  for (const street of streets) {
    const d = streetDistance(street.points, x, z)
    if (d < distance) {
      distance = d
      closest = street
    }
  }
  return closest
}

export function mapView(world: World, canvas: HTMLCanvasElement, streets: Street[]) {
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
  return (x: number, z: number, yaw: number, altitude: number) => {
    const scale = 144 / Math.min(2150, Math.max(80, altitude * 3.2))
    ctx.fillStyle = '#162420d9'
    ctx.clearRect(0, 0, 288, 288)
    ctx.fillRect(0, 0, 288, 288)
    ctx.save()
    ctx.translate(144, 144)
    ctx.scale(scale, scale)
    ctx.translate(-x, -z)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const channel of world.channels) {
      ctx.beginPath()
      for (const [a, b] of channel) ctx.lineTo(a, b)
      ctx.lineWidth = channel[0][2] * 0.78
      ctx.strokeStyle = '#718987'
      ctx.stroke()
    }
    ctx.fillStyle = '#72845b'
    for (const g of world.gardens) {
      ctx.beginPath()
      if (g.kind === 'garden') {
        const { point, halfWidth: w, halfDepth: d, cut } = garden
        ctx.moveTo(...point(-w, -d))
        ctx.lineTo(...point(w, -d))
        ctx.lineTo(...point(w, d))
        ctx.lineTo(...point(cut - w, d))
        ctx.lineTo(...point(-w, d - cut))
      } else for (const [a, b] of g.points) ctx.lineTo(a, b)
      ctx.fill()
    }
    if (altitude < 35) {
      ctx.save()
      ctx.translate(garden.x, garden.z)
      ctx.rotate(garden.angle)
      ctx.strokeStyle = '#fae6bd'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.arc(0, 0, 14.5, 0, Math.PI * 2)
      ctx.moveTo(-garden.halfWidth, 0)
      ctx.lineTo(garden.halfWidth, 0)
      ctx.moveTo(0, -garden.halfDepth)
      ctx.lineTo(0, garden.halfDepth)
      ctx.stroke()
      ctx.fillStyle = '#fff5d9'
      for (const sign of [-1, 1]) {
        ctx.beginPath()
        ctx.arc(sign * garden.halfWidth, 0, 2.4, 0, Math.PI * 2)
        ctx.fill()
        ctx.beginPath()
        ctx.arc(0, sign * garden.halfDepth, 2.4, 0, Math.PI * 2)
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
      ctx.fillRect(-b.width / 2, -b.depth / 2, b.width, b.depth)
      ctx.restore()
    }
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
    ctx.save()
    ctx.translate(144, 144)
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
    let nearest = locate(x, z)
    for (const path of plots) {
      if (ctx.isPointInPath(path, x, z)) nearest = 'Orange garden'
    }
    const place = altitude > 220 ? 'Beer Sheva' : nearest
    if (label.textContent !== place) label.textContent = place
    const street = altitude < 60 ? modernStreet(streets, x, z) : undefined
    today.hidden = !street
    if (street && english.textContent !== street.name) {
      english.textContent = street.name
      hebrew.textContent = street.he
    }
  }
}
