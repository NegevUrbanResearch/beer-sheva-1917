import * as T from 'three'
import { onLanguageChange, placeText, story, t, type Story } from './i18n.ts'
import type { EraLayer } from './scene'
import type { Point, Terrain, World } from './world'

export const colors = { core: '#ffbd64', infill: '#55dccc', late: '#ff8490', lifted: '#c5a7ff' }

export function origin(id: string) {
  if (id.startsWith('late-')) return colors.late
  if (id.startsWith('mandate-')) return colors.infill
  return colors.core
}

export function renderLegend(element: HTMLElement) {
  const labels = { core: t('core'), infill: t('infill'), late: t('lateGrowth'), lifted: t('lifted') }
  const keys = ['core', 'infill', 'late', 'lifted'] as const
  element.replaceChildren(...keys.map(key => {
    const label = document.createElement('span')
    label.style.setProperty('--key', colors[key])
    label.textContent = labels[key]
    return label
  }))
}

function features(world: World) {
  const result: { id: Story; at: Point; color: string }[] = []
  const add = (id: Story, place: string, color: string) => {
    const site = world.config.atlas.places.find(p => p.id === place)
    if (site) result.push({ id, at: site.pin?.at ?? site.target, color })
  }
  const late = !!world.config.tegart
  if (late) add('fort', 'tegart', colors.late)
  if (world.config.railway.lifted) {
    add('khan', 'khan', colors.infill)
    add(late ? 'memorial' : 'allenby', 'garden', late ? colors.late : colors.infill)
    add('closed', 'station', colors.lifted)
    add('homes', 'north', colors.infill)
    if (late) add('market', 'square', colors.late)
  } else {
    add('civic', 'mosque', colors.core)
    add('station', 'station', colors.core)
  }
  return result
}

export function storyPins(world: World, container: HTMLElement, popup: HTMLElement) {
  container.replaceChildren()
  popup.hidden = true
  const pins = features(world).map(({ at, id, color }) => {
    const button = document.createElement('button')
    const copy = story(id)
    button.className = 'story-pin'
    button.dataset.story = id
    button.style.setProperty('--key', color)
    button.textContent = copy.pin
    button.setAttribute('aria-label', copy.title)
    button.setAttribute('aria-controls', popup.id)
    button.setAttribute('aria-expanded', 'false')
    button.onclick = () => {
      const expanded = button.getAttribute('aria-expanded') === 'true'
      const close = () => {
        popup.hidden = true
        button.setAttribute('aria-expanded', 'false')
        button.focus({ preventScroll: true })
      }
      if (expanded) return close()
      for (const pin of pins) pin.button.setAttribute('aria-expanded', 'false')
      const exit = document.createElement('button')
      exit.textContent = '×'
      exit.setAttribute('aria-label', t('close'))
      exit.onclick = close
      const heading = document.createElement('small')
      heading.textContent = t('why')
      const title = document.createElement('h3')
      title.textContent = copy.title
      const text = document.createElement('p')
      text.textContent = copy.text
      popup.replaceChildren(exit, heading, title, text)
      popup.style.setProperty('--key', color)
      popup.hidden = false
      button.setAttribute('aria-expanded', 'true')
      exit.focus({ preventScroll: true })
    }
    container.append(button)
    return { button, at }
  })
  return pins
}

function footprints({ world, height }: Terrain) {
  const group = new T.Group()
  const fort = world.config.tegart
  const sites: { at: Point; width: number; depth: number; bearing: number; color: string }[] =
    world.buildings.map(b => ({ ...b, color: origin(b.id) }))
  if (fort) sites.push({ ...fort, color: colors.late })
  const garden = world.config.atlas.places.find(p => p.id === 'garden')
  if (garden?.pin) sites.push({ at: garden.pin.at, width: 22, depth: 22, bearing: 0.735,
    color: fort ? colors.late : colors.infill })
  const geometry = new T.PlaneGeometry().rotateX(-Math.PI / 2)
  const material = new T.MeshBasicMaterial({ transparent: true, opacity: 0.72,
    depthTest: false, depthWrite: false, fog: false, side: T.DoubleSide })
  const mesh = new T.InstancedMesh(geometry, material, sites.length)
  const matrix = new T.Matrix4()
  sites.forEach(({ at: [x, z], bearing, width, depth, color }, i) => {
    matrix.makeRotationY(-bearing).scale(new T.Vector3(width, 1, depth)).setPosition(x, height(x, z) + 4, z)
    mesh.setMatrixAt(i, matrix)
    mesh.setColorAt(i, new T.Color(color))
  })
  mesh.renderOrder = 100
  group.add(mesh)
  if (world.config.railway.lifted) {
    const route = world.tracks.main.map(([x, z]) => new T.Vector3(x, height(x, z) + 1, z))
    const line = new T.Line(new T.BufferGeometry().setFromPoints(route),
      new T.LineDashedMaterial({ color: colors.lifted, dashSize: 15, gapSize: 7,
        depthTest: false, depthWrite: false, transparent: true, fog: false }))
    line.computeLineDistances()
    line.renderOrder = 101
    group.add(line)
  }
  return group
}

const overlays = new WeakMap<T.Scene, T.Group>()

export function aerial({ camera, scene, terrain }: EraLayer, signal: AbortSignal, invalidate: () => void) {
  const { world, height } = terrain
  const root = document.getElementById('aerial')!
  const labels = document.getElementById('air-labels')!
  const pins = document.getElementById('air-pins')!
  const legend = document.getElementById('air-legend')!
  const popup = document.getElementById('air-story')!
  const exit = document.getElementById('exit-changes')!
  let overlay = overlays.get(scene)
  let markers: { node: HTMLElement; point: T.Vector3 }[] = []
  function translate() {
    renderLegend(legend)
    labels.replaceChildren()
    markers = []
    function mark(node: HTMLElement, [x, z]: Point) {
      markers.push({ node, point: new T.Vector3(x, height(x, z) + 10, z) })
    }
    for (const { button, at } of storyPins(world, pins, popup)) mark(button, at)
    for (const place of world.config.atlas.places) {
      if (!place.pin && !['tower', 'warehouses', 'well'].includes(place.id)) continue
      const label = document.createElement('span')
      label.textContent = placeText(world.era, place).pin
      labels.append(label)
      mark(label, place.pin?.at ?? place.target)
    }
    invalidate()
  }
  translate()
  onLanguageChange(translate, signal)
  function set(active: boolean) {
    exit.hidden = !active
    if (!active) {
      popup.hidden = true
      pins.querySelector('[aria-expanded=true]')?.setAttribute('aria-expanded', 'false')
    }
    invalidate()
  }
  const projected = new T.Vector3()
  function update(visible: boolean) {
    const enabled = !exit.hidden
    root.hidden = !visible
    if (enabled && visible && !overlay) {
      overlay = footprints(terrain)
      overlays.set(scene, overlay)
      scene.add(overlay)
    }
    if (overlay) overlay.visible = visible && enabled
    if (!visible) return
    legend.hidden = pins.hidden = !enabled
    camera.updateMatrixWorld()
    const narrow = innerWidth <= 780
    const top = narrow && enabled ? (innerWidth <= 365 ? 305 : 248) : narrow ? 183 : 155
    const taken: { x: number; y: number }[] = []
    for (const { node, point } of markers) {
      if (node.parentElement === pins && !enabled) continue
      projected.copy(point).project(camera)
      const x = (1 + projected.x) * innerWidth / 2, y = (1 - projected.y) * innerHeight / 2
      node.hidden = Math.abs(projected.z) > 1 || x < 50 || x > innerWidth - 50 ||
        y < top || y > innerHeight - (narrow ? 270 : 140) ||
        taken.some(p => Math.abs(x - p.x) < 98 && Math.abs(y - p.y) < 46)
      if (node.hidden) continue
      taken.push({ x, y })
      node.style.left = x + 'px'
      node.style.top = y + 'px'
    }
  }
  signal.addEventListener('abort', () => {
    root.hidden = true
    if (overlay) overlay.visible = false
  }, { once: true })
  return { set, update, get enabled() { return !exit.hidden } }
}
