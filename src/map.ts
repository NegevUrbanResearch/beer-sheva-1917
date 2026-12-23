import { eraLabel, mapLabels, placeText, streetName, t } from './i18n.ts'
import { civicGarden } from './garden.ts'
import { streetDistance } from './spatial.ts'
import { tegartPlan } from './tegartPlan.ts'
import { snapshot, type Point, type World } from './world.ts'
import { colors, origin, renderLegend, storyPins } from './evolution.ts'

export function destinations(world: World) {
  return world.config.atlas.places
}

export type Place = ReturnType<typeof destinations>[number]

export function nearby(world: World, labels = { ...world.config.atlas.labels, tegart: 'Tegart police station' }) {
  const { approaches } = world.config.atlas.garden
  const sites = world.buildings.flatMap(({ id, kind, at }) => {
    const label = labels.buildings[id] ?? labels.buildings[kind]
    return label ? [{ ...label, at }] : []
  })
  const { tegart } = world.config
  if (tegart) sites.push({ at: tegart.at, name: labels.tegart, radius: 60, priorityRadius: 40 })
  for (const at of world.wells) sites.push({ name: labels.wells, at })
  for (const { at } of world.crossings) sites.push({ name: labels.crossings, at })
  const market = world.roads.find(r => r.id === world.config.scenery.marketRoad)
  const garden = civicGarden(world)
  const [cx, cz] = labels.districtCenter
  return (x: number, z: number) => {
    const [u, v] = garden.local(x, z)
    const fromMarket = market ? streetDistance(market.points, x, z) - market.width / 2 : Infinity
    const approach = approaches.some(([a, b, c, d]) => u > a && u < c && v > b && v < d)
    if (garden.outside(u, v) <= 0 || (approach && fromMarket > 0)) return labels.garden
    let nearest = Math.hypot(x - cx, z - cz) < labels.districtRadius ? labels.district : labels.region
    let distance = 170, priority = false
    for (const site of sites) {
      const d = Math.hypot(x - site.at[0], z - site.at[1])
      if (site.radius && d > site.radius) continue
      if (d < distance) {
        nearest = site.name
        distance = d
        priority = d < (site.priorityRadius ?? 0)
      }
    }
    return !priority && fromMarket < labels.verge ? labels.market : nearest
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
  scale: number, detail: boolean, changes = false,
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
    const memorial = !world.config.models.fountain
    if (!memorial) ctx.arc(0, 0, garden.pathRadius, 0, Math.PI * 2)
    for (const [u, v] of garden.gates) {
      if (memorial) ctx.moveTo(-u, -v)
      else ctx.moveTo(0, 0)
      ctx.lineTo(u, v)
    }
    ctx.stroke()
    ctx.fillStyle = '#fff5d9'
    if (memorial) ctx.fillRect(-3, -3, 6, 6)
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
  for (const r of world.config.railway.lifted ? [world.tracks.main] : Object.values(world.tracks)) {
    ctx.beginPath()
    for (const [a, b] of r) ctx.lineTo(a, b)
    const lifted = world.config.railway.lifted
    ctx.strokeStyle = changes ? (lifted ? colors.lifted : colors.core) : lifted ? '#938671' : '#d19a5e'
    if (changes && lifted) ctx.setLineDash([8 / scale, 5 / scale])
    ctx.lineWidth = 3.3 / scale
    ctx.stroke()
    ctx.setLineDash([])
  }
  if (changes) {
    ctx.fillStyle = world.config.tegart ? colors.late : world.config.railway.lifted ? colors.infill : colors.core
    ctx.beginPath()
    ctx.arc(garden.x, garden.z, Math.max(5 / scale, 6), 0, 2 * Math.PI)
    ctx.fill()
  }
  const { tegart } = world.config
  if (tegart) {
    ctx.save()
    ctx.translate(...tegart.at)
    ctx.rotate(tegart.bearing)
    const { width, depth } = tegart
    const { passage, wing, towers, rear } = tegartPlan(tegart)
    const w = width / 2, d = depth / 2
    ctx.fillStyle = changes ? colors.late : '#ffffff45'
    ctx.beginPath()
    ctx.rect(-w, -d, w - passage, wing)
    ctx.rect(passage, -d, w - passage, wing)
    ctx.rect(-w, -d + wing, wing, depth - 2 * wing)
    ctx.rect(w - wing, -d + wing, wing, depth - 2 * wing)
    ctx.rect(-w, d - wing, width, wing)
    for (const [u, v, a, b] of rear) ctx.rect(u - a / 2, v - b / 2, a, b)
    ctx.fill()
    for (const [u, v, a] of towers) ctx.fillRect(u - a / 2, v - a / 2, a, a)
    ctx.restore()
  }
  for (const b of world.buildings) {
    ctx.save()
    ctx.translate(...b.at)
    ctx.rotate(b.bearing)
    ctx.fillStyle = changes ? origin(b.id) : '#ffffff45'
    if (b.inferredForm === 'courtyard') {
      for (const { u, v, width, depth } of b.court.parts)
        ctx.fillRect(u - width / 2, v - depth / 2, width, depth)
    } else ctx.fillRect(-b.width / 2, -b.depth / 2, b.width, b.depth)
    ctx.restore()
  }
}

function element(id: string) {
  const node = document.getElementById(id)
  if (!node) throw Error('Missing map element ' + id)
  return node
}

function context(canvas: HTMLCanvasElement | null) {
  if (!canvas) throw Error('Missing map canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('Map canvas unavailable')
  return ctx
}

const mapFont = "'IBM Plex Sans Hebrew', 'IBM Plex Sans', sans-serif"

type Position = { x: number; z: number }

export function mapView(world: World, canvas: HTMLCanvasElement, streets: Street[], train: Position | undefined) {
  const ctx = context(canvas)
  const labels = mapLabels(world)
  const locate = nearby(world, labels)
  const garden = civicGarden(world)
  const landmarks = world.buildings.flatMap(({ at, id }) => {
    const label = labels.landmarks[id]
    return label ? [{ at, ...label }] : []
  })
  const police = destinations(world).find(place => place.id === 'tegart')
  if (world.config.tegart && police)
    landmarks.push({ at: world.config.tegart.at, name: placeText(world.era, police).pin, reach: 95 })
  const plots = world.gardens.filter(g => g.kind === 'orchard').map((g) => {
    const path = new Path2D()
    for (const p of g.points) path.lineTo(...p)
    path.closePath()
    return path
  })
  const label = element('near')
  const today = element('today')
  const streetLabel = today.querySelector('bdi')!
  const marker = element('mini-train')
  marker.hidden = true
  function track(x: number, z: number, scale: number) {
    if (!train) return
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
    ctx.font = '700 25px ' + mapFont
    ctx.textAlign = 'center'
    if (altitude < 35 && canvas.clientWidth >= 100) {
      ctx.strokeStyle = '#172420'
      ctx.lineWidth = 6
      for (const { at: [a, b], name, reach } of landmarks) {
        const dx = (a - x) * scale, dz = (b - z) * scale
        const distance = Math.hypot(dx, dz)
        if (distance < 46 || distance > 172) continue
        const k = Math.min(1, reach / distance)
        const px = 144 + dx * k, py = 144 + dz * k + 8
        if (Math.hypot(Math.abs(dx * k) + ctx.measureText(name).width / 2, Math.abs(dz * k) + 14) > 140) continue
        ctx.strokeText(name, px, py)
        ctx.fillText(name, px, py)
      }
    }
    ctx.strokeStyle = '#172420'
    ctx.lineWidth = 5
    ctx.strokeText(t('north'), 144, 32)
    ctx.fillText(t('north'), 144, 32)
    direction(ctx, 144, 144, yaw, 1)
    let nearest = locate(x, z)
    for (const path of plots) {
      if (ctx.isPointInPath(path, x, z)) nearest = labels.orchard
    }
    const place = destination ?? (altitude > 220 ? labels.town : nearest)
    if (label.textContent !== place) label.textContent = place
    const radius = nearest === labels.garden ? Infinity : undefined
    const street = altitude < 60 ? modernStreet(streets, x, z, radius) : undefined
    today.hidden = !street
    if (street && streetLabel.textContent !== streetName(street)) streetLabel.textContent = streetName(street)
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

type Leader = { x: number; y: number; bx: number; by: number }

function arrangeLabels(
  w: number, h: number, width: number, anchors: Point[], route: Point[], items: { dx: number; dy: number }[],
) {
  const inset = width / 2 + 6
  const offset = width / 2 - 16
  function crosses({ x, y, bx, by }: Leader, u: number, v: number) {
    if (u < Math.min(x, bx) - inset || u > Math.max(x, bx) + inset ||
        v < Math.min(y, by) - 25 || v > Math.max(y, by) + 25) return false
    const dx = bx - x, dy = by - y
    return Math.abs((u - x) * dy - (v - y) * dx) <= inset * Math.abs(dy) + 25 * Math.abs(dx)
  }
  function straddles({ x, y, bx, by }: Leader, other: Leader) {
    const side = (a: number, b: number) => (bx - x) * (b - y) - (by - y) * (a - x)
    return side(other.x, other.y) * side(other.bx, other.by) <= 0
  }
  function intersects(a: Leader, b: Leader) {
    return Math.max(a.x, a.bx) >= Math.min(b.x, b.bx) && Math.max(b.x, b.bx) >= Math.min(a.x, a.bx) &&
      Math.max(a.y, a.by) >= Math.min(b.y, b.by) && Math.max(b.y, b.by) >= Math.min(a.y, a.by) &&
      straddles(a, b) && straddles(b, a)
  }
  function position(i: number, placed: Leader[]) {
    const { dx, dy } = items[i]
    const anchor = anchors[i]
    const [x, y] = anchor
    const others = anchors.filter(point => point !== anchor).map(([a, b]) =>
      ({ a, b, radius: Math.min(16, Math.hypot(a - x, b - y)) }))
    let best = Infinity, bx = x + dx, by = y + dy, blocked = false
    for (let u = inset; u <= w - inset; u += 8) {
      for (let v = 28; v <= h - 28; v += 8) {
        const score = (u - x - dx) ** 2 + (v - y - dy) ** 2
        if (score >= best) continue
        if (placed.some(p => Math.abs(p.bx - u) < width + 6 && Math.abs(p.by - v) < 50)) continue
        const covered = anchors.some(([a, b]) => Math.abs(a - u) < inset + 4 && Math.abs(b - v) < 32)
        const candidate = { x, y, bx: u, by: v }
        const segment = [anchor, [u, v]]
        const grazes = others.some(({ a, b, radius }) => streetDistance(segment, a, b) < radius)
        const crossing = placed.some(p => crosses(p, u, v) || crosses(candidate, p.bx, p.by))
        const intersectsLeader = placed.some(p => intersects(candidate, p))
        const penalty = (covered ? 1e6 : 0) + (grazes ? 1e6 : 0) +
          (crossing ? 1e5 : 0) + (intersectsLeader ? 1e5 : 0)
        if (score + penalty >= best) continue
        const clearance = Math.min(streetDistance(route, u - offset, v), streetDistance(route, u + offset, v))
        const cost = score + penalty + 100 * Math.max(0, 46 - clearance) ** 2
        if (cost < best) {
          bx = u
          by = v
          best = cost
          blocked = penalty > 0
        }
      }
    }
    return { line: { x, y, bx, by }, cost: best, blocked }
  }
  function layout(order: number[]) {
    const lines: Leader[] = []
    let cost = 0, retry = -1
    for (const i of order) {
      const result = position(i, lines)
      lines[i] = result.line
      cost += result.cost
      if (result.blocked && retry < 0) retry = i
    }
    return { lines, cost, retry }
  }
  const order = items.map((_, i) => i)
  const initial = layout(order)
  if (initial.retry < 0) return initial.lines
  const alternate = layout([initial.retry, ...order.filter(i => i !== initial.retry)])
  return alternate.cost < initial.cost ? alternate.lines : initial.lines
}

type MapControls = { signal: AbortSignal; eras: string[]; select: (era: string) => Promise<boolean> }

export function townMap(
  world: World, places: Place[], train: Position | undefined, go: (place: Place) => void,
  { signal, eras, select }: MapControls,
) {
  const atlas = element('atlas')
  const plan = element('plan')
  const ctx = context(plan.querySelector('canvas'))
  const marker = element('train-pin')
  const highlight = element('place-pin')
  const list = element('list')
  const legend = element('map-legend')
  const popup = element('map-story')
  const pins = element('map-stories')
  const toggle = element('map-evolution')
  const range = document.querySelector<HTMLInputElement>('#era-range')!
  const ticks = Array.from(atlas.querySelectorAll<HTMLButtonElement>('[data-year]'))
  const index = eras.indexOf(world.era)
  const layers = new Map<number, { data: World; canvas: HTMLCanvasElement }>()
  let changes = toggle.getAttribute('aria-pressed') === 'true'
  let preview: ((position: number) => void) | undefined
  let pending = 0
  list.replaceChildren()
  highlight.hidden = true
  delete highlight.dataset.place
  marker.hidden = !train
  element('follow').hidden = !train
  const sites = places.map(place => {
    const card = document.createElement('button')
    const image = new Image()
    image.alt = ''
    image.fetchPriority = 'low'
    image.src = `./places/${world.era}/${place.id}.jpg`
    const label = document.createElement('span')
    const description = document.createElement('small')
    const title = document.createElement('strong')
    label.append(title, description)
    card.append(image, label)
    card.dataset.place = place.id
    card.onclick = () => go(place)
    list.append(card)
    return { place, card, title, description }
  })

  function translate() {
    for (const { place, title, description } of sites) {
      const copy = placeText(world.era, place)
      title.textContent = copy.name
      description.textContent = copy.description
    }
    renderLegend(legend)
  }
  translate()

  function indicate(i: number) {
    const id = eras[i]
    range.setAttribute('aria-valuetext', eraLabel({ id, label: id }))
    for (const tick of ticks) {
      if (tick.dataset.year === id) tick.setAttribute('aria-current', 'true')
      else tick.removeAttribute('aria-current')
    }
  }
  async function commit(i: number) {
    range.valueAsNumber = i
    preview?.(i)
    if (!await select(eras[i]) && !signal.aborted) {
      range.valueAsNumber = index
      preview?.(index)
    }
  }
  range.max = String(eras.length - 1)
  range.valueAsNumber = index
  indicate(index)
  for (const tick of ticks) {
    const i = eras.indexOf(tick.dataset.year!)
    tick.hidden = i < 0
    tick.onclick = () => commit(i)
  }
  range.oninput = () => {
    if (pending) return
    pending = requestAnimationFrame(() => {
      pending = 0
      preview?.(range.valueAsNumber)
    })
  }
  range.onchange = () => commit(Math.round(range.valueAsNumber))
  range.onkeydown = event => {
    if (!event.key.startsWith('Arrow')) return
    event.preventDefault()
    const step = ['ArrowLeft', 'ArrowDown'].includes(event.key) ? -1 : 1
    commit(Math.min(eras.length - 1, Math.max(0, index + step)))
  }
  range.onpointercancel = () => {
    range.valueAsNumber = index
    preview?.(index)
  }
  function release() {
    cancelAnimationFrame(pending)
    pending = 0
    preview = undefined
    layers.clear()
    toggle.onclick = null
    for (const old of plan.querySelectorAll('.landmark')) old.remove()
    popup.hidden = true
    popup.replaceChildren()
    pins.replaceChildren()
  }
  signal.addEventListener('abort', release, { once: true })
  element('menu').addEventListener('close', () => {
    if (!plan.clientWidth) release()
  }, { signal })

  let firstDraw = true
  function draw(x: number, z: number, yaw: number) {
    if (firstDraw) {
      list.scrollTop = 0
      firstDraw = false
    }
    toggle.onclick = () => {
      changes = !changes
      toggle.setAttribute('aria-pressed', String(changes))
      draw(x, z, yaw)
    }
    atlas.classList.toggle('changes', changes)
    legend.hidden = !changes
    popup.hidden = true
    const w = plan.clientWidth, h = plan.clientHeight
    const density = Math.min(devicePixelRatio, 2)
    ctx.canvas.width = w * density
    ctx.canvas.height = h * density
    const points: Point[] = changes
      ? [[-800, -455], [280, 720]]
      : [...world.tracks.main, ...places.map(place => place.pin?.at ?? place.at)]
    const xs = points.map(at => at[0]).concat(x)
    const zs = points.map(at => at[1]).concat(z)
    const midX = (Math.min(...xs) + Math.max(...xs)) / 2
    const midZ = (Math.min(...zs) + Math.max(...zs)) / 2
    const scale = Math.min((w - 58) / (Math.max(...xs) - Math.min(...xs)),
      (h - 58) / (Math.max(...zs) - Math.min(...zs)))
    const left = w / 2 - midX * scale, top = h / 2 - midZ * scale
    const project = ([a, b]: Point): Point => [left + a * scale, top + b * scale]
    const route = world.tracks.main.map(project)

    function raster(data: World) {
      const canvas = document.createElement('canvas')
      canvas.width = ctx.canvas.width
      canvas.height = ctx.canvas.height
      const paint = context(canvas)
      paint.fillStyle = '#11241f'
      paint.fillRect(0, 0, canvas.width, canvas.height)
      paint.scale(density, density)
      paint.save()
      paint.translate(left, top)
      paint.scale(scale, scale)
      drawPlan(paint, data, civicGarden(data), scale, false, changes)
      paint.restore()
      paint.font = '700 14px ' + mapFont
      paint.fillStyle = '#fff5d9'
      paint.textAlign = 'center'
      paint.fillText('↑ ' + t('north'), w - 27, 26)
      const metres = scale > 0.25 ? 200 : 500
      paint.fillRect(16, h - 14, metres * scale, 2)
      paint.direction = document.dir === 'rtl' ? 'rtl' : 'ltr'
      paint.fillText(metres + ' ' + t('metres'), 16 + metres * scale / 2, h - 21)
      direction(paint, left + x * scale, top + z * scale, yaw, 0.72)
      return { data, canvas }
    }

    const layouts = new Map<World, Leader[]>()
    function labels(data: World) {
      for (const old of plan.querySelectorAll('.landmark')) old.remove()
      pins.replaceChildren()
      popup.hidden = true
      highlight.hidden = true
      marker.hidden = !train || data !== world || changes
      list.inert = data !== world
      const buttons = new Map<Place, HTMLButtonElement>()
      const items = changes
        ? storyPins(data, pins, popup).map(({ at, button }) =>
            ({ at, button, dx: at[0] < midX ? -68 : 68, dy: at[1] < midZ ? -40 : 40 }))
        : destinations(data).flatMap(place => {
            if (!place.pin) return []
            const button = document.createElement('button')
            button.className = 'landmark'
            button.dataset.place = place.id
            button.textContent = placeText(data.era, place).pin
            button.inert = data !== world
            button.disabled = sites[0].card.disabled
            button.onclick = () => go(place)
            plan.append(button)
            buttons.set(place, button)
            return [{ button, ...place.pin }]
          })
      if (data === world) {
        for (const { place, card } of sites) {
          const button = buttons.get(place)
          const [px, py] = project(place.pin?.at ?? place.at)
          const show = () => {
            highlight.dataset.place = place.id
            highlight.style.left = px + 'px'
            highlight.style.top = py + 'px'
            highlight.hidden = false
            button?.classList.add('highlight')
          }
          if (card.matches(':hover, :focus-visible')) show()
          card.onmouseenter = card.onfocus = show
          card.onmouseleave = card.onblur = () => {
            if (highlight.dataset.place === place.id) highlight.hidden = true
            button?.classList.remove('highlight')
          }
        }
      }
      let layout = layouts.get(data)
      if (!layout) {
        const locations = items.map(item => project(item.at))
        layout = arrangeLabels(w, h, items[0]?.button.offsetWidth ?? 0, [...locations, project([x, z])],
          data.config.railway.lifted ? [] : route, items)
        layouts.set(data, layout)
      }
      return layout.map((line, i) => {
        const { button } = items[i]
        const { bx, by, x, y } = line
        button.style.left = bx + 'px'
        button.style.top = by + 'px'
        button.style.setProperty('--pin-x', x - bx + 'px')
        button.style.setProperty('--pin-y', y - by + 'px')
        return { ...line, color: button.style.getPropertyValue('--key') || '#ffd28a' }
      })
    }

    layers.clear()
    layers.set(index, raster(world))
    let active: World | undefined
    let leaders: ReturnType<typeof labels> = []
    function paint(position: number) {
      const nearest = Math.round(position)
      const lower = layers.get(Math.floor(position)), upper = layers.get(Math.ceil(position))
      if (!lower || !upper) return
      const selected = layers.get(nearest)!
      if (active !== selected.data) {
        active = selected.data
        leaders = labels(active)
        indicate(nearest)
      }
      ctx.drawImage(lower.canvas, 0, 0)
      if (position % 1) {
        ctx.globalAlpha = position % 1
        ctx.drawImage(upper.canvas, 0, 0)
        ctx.globalAlpha = 1
      }
      ctx.save()
      ctx.scale(density, density)
      ctx.lineWidth = 2
      ctx.fillStyle = '#fff5d9'
      for (const { x, y, bx, by, color } of leaders) {
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(bx, by)
        ctx.strokeStyle = color
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(x, y, 5, 0, 2 * Math.PI)
        ctx.strokeStyle = '#192e2a'
        ctx.fill()
        ctx.stroke()
      }
      ctx.restore()
    }
    preview = paint
    range.valueAsNumber = index
    paint(index)
    eras.forEach((id, i) => {
      if (i === index) return
      snapshot(id).then(data => {
        if (preview !== paint) return
        layers.set(i, raster(data))
        if (range.valueAsNumber !== index) paint(range.valueAsNumber)
      }).catch(error => console.warn('Map preview unavailable', error))
    })
    if (!train) return
    const track = () => {
      marker.style.left = left + train.x * scale + 'px'
      marker.style.top = top + train.z * scale + 'px'
    }
    track()
    return track
  }
  return { draw, translate }
}
