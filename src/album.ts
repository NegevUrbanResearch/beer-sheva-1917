import * as T from 'three'
import cameras from '../data/cameras.json'

const photographs = cameras.filter(camera => camera.public)
type View = (typeof photographs)[number]

export function album(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  daily: T.Group,
  sky: (camera: T.Camera) => void,
  resize: () => void,
  open: () => void,
  fly: (view: View) => void,
) {
  const el = (id: string) => document.getElementById(id)!
  const archive = el('archive') as HTMLImageElement
  const canvas = el('reproduction') as HTMLCanvasElement
  const credit = el('credit') as HTMLAnchorElement
  const status = el('photo-status')
  archive.onload = () => {
    archive.style.visibility = 'visible'
    status.hidden = true
  }
  archive.onerror = () => {
    status.textContent = 'Photo unavailable. Open the archive link below.'
  }
  const query = new URL(location.href)
  let index = photographs.findIndex((view) => view.id === query.searchParams.get('photo'))
  const comparison = el('album')
  const model = el('model')
  const scan = el('scan')
  const adjust = el('adjust')
  const range = adjust.querySelector('input')!
  const divider = el('divider')
  const settings = { pair: 100, overlay: 50, split: 50 }
  let mode: keyof typeof settings = 'pair'

  function adjustPhoto() {
    const value = range.valueAsNumber
    settings[mode] = value
    adjust.querySelector('output')!.value = value + '%'
    scan.style.opacity = mode === 'overlay' ? String(value / 100) : '1'
    scan.style.clipPath = mode === 'split' ? `inset(0 ${100 - value}% 0 0)` : ''
    divider.style.left = value + '%'
  }
  range.oninput = adjustPhoto
  for (const id of ['pair', 'overlay', 'split'] as const) {
    el(id).onclick = () => {
      mode = id
      for (const key of Object.keys(settings)) el(key).setAttribute('aria-pressed', String(key === mode))
      comparison.classList.toggle('stacked', mode !== 'pair')
      const parent = mode === 'pair' ? el('original') : model
      parent.append(scan)
      divider.hidden = mode !== 'split'
      adjust.hidden = mode === 'pair'
      el('setting').textContent = mode === 'overlay' ? 'Photo opacity' : 'Split position'
      range.valueAsNumber = settings[mode]
      adjustPhoto()
    }
  }
  divider.ontouchstart = e => e.preventDefault()
  divider.onpointerdown = e => {
    e.stopPropagation()
    divider.setPointerCapture(e.pointerId)
  }
  divider.onpointermove = e => {
    if (!divider.hasPointerCapture(e.pointerId)) return
    const box = model.getBoundingClientRect()
    range.valueAsNumber = 100 * (e.clientX - box.left) / box.width
    adjustPhoto()
  }
  divider.onclick = e => e.stopPropagation()

  const smaller = el('smaller') as HTMLButtonElement
  const larger = el('larger') as HTMLButtonElement
  const fit = el('fit')
  let zoom = 1, x = 0, y = 0
  function pan(left: number, top: number) {
    x = T.MathUtils.clamp(left, 1 - zoom, 0)
    y = T.MathUtils.clamp(top, 1 - zoom, 0)
    archive.style.transform = canvas.style.transform = `translate(${x * 100}%, ${y * 100}%) scale(${zoom})`
  }
  function magnify(scale: number, u = 0.5, v = 0.5) {
    const ratio = scale / zoom
    zoom = scale
    pan(u - (u - x) * ratio, v - (v - y) * ratio)
    smaller.disabled = zoom === 1
    larger.disabled = zoom === 4
    fit.textContent = zoom + '×'
    comparison.classList.toggle('magnified', zoom > 1)
    el('lens').textContent = zoom > 1 ? 'Drag to pan or use the arrow keys' : 'Estimated camera position and lens'
  }
  smaller.onclick = () => magnify(zoom - 1)
  larger.onclick = () => magnify(zoom + 1)
  fit.onclick = () => magnify(1)
  for (const frame of document.querySelectorAll<HTMLElement>('.frame')) {
    frame.onclick = e => {
      if (zoom !== 1) return
      const box = frame.getBoundingClientRect()
      magnify(2, (e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height)
    }
    frame.onpointerdown = e => {
      if (zoom === 1 || !e.isPrimary) return
      frame.setPointerCapture(e.pointerId)
      const startX = x, startY = y
      frame.onpointermove = move => {
        if (move.pointerId === e.pointerId)
          pan(startX + (move.clientX - e.clientX) / frame.clientWidth, startY + (move.clientY - e.clientY) / frame.clientHeight)
      }
    }
    frame.onlostpointercapture = () => { frame.onpointermove = null }
  }
  comparison.onkeydown = e => {
    if (e.target === range) return
    if (zoom === 1 || !e.key.startsWith('Arrow') || e.altKey || e.ctrlKey || e.metaKey) return
    e.preventDefault()
    if (e.key === 'ArrowRight') pan(x - 0.15, y)
    if (e.key === 'ArrowLeft') pan(x + 0.15, y)
    if (e.key === 'ArrowUp') pan(x, y + 0.15)
    if (e.key === 'ArrowDown') pan(x, y - 0.15)
  }

  function show(i: number) {
    magnify(1)
    index = (i + photographs.length) % photographs.length
    const view = photographs[index]
    const { width, height, caption, position, pitch, yaw, roll, fov, title } = view
    comparison.classList.toggle('portrait', height > width)
    comparison.style.setProperty('--aspect', String(width / (height + caption)))
    el('subject').textContent = title
    el('date').textContent = view.date + ' · Photograph'
    el('comparison').textContent = view.note
    el('count').textContent = index + 1 + ' / ' + photographs.length
    credit.href = view.source
    credit.textContent = view.credit + ' ↗'
    status.hidden = false
    status.textContent = 'Loading photograph…'
    archive.style.visibility = 'hidden'
    archive.src = './photographs/' + view.image
    archive.width = width
    archive.height = height + caption
    archive.alt = title + ', ' + view.date
    canvas.setAttribute('aria-label', title + ' reconstructed in the viewer')

    const lens = new T.PerspectiveCamera(fov, width / height, 0.14, 9700)
    lens.position.fromArray(position)
    lens.rotation.set(pitch, yaw, roll, 'YXZ')
    lens.setViewOffset(width, height, 0, 0, width, height + caption)
    renderer.setDrawingBufferSize(width, height + caption, Math.max(1, 2048 / width))
    const visible = daily.visible
    try {
      if (view.id === 'arrival') daily.visible = false
      sky(lens)
      renderer.render(scene, lens)
      canvas.width = renderer.domElement.width
      canvas.height = renderer.domElement.height
      canvas.getContext('2d')!.drawImage(renderer.domElement, 0, 0)
    } finally {
      daily.visible = visible
      resize()
    }
    query.searchParams.set('photo', view.id)
    history.replaceState(null, '', query)
  }

  const launch = () => {
    open()
    show(Math.max(0, index))
  }
  el('photos').onclick = launch
  el('next').onclick = () => show(index + 1)
  el('prev').onclick = () => show(index - 1)
  el('explore').onclick = () => fly(photographs[index])
  const menu = document.querySelector<HTMLDialogElement>('#menu')!
  menu.addEventListener('close', () => {
    if (menu.open && !comparison.hidden) return
    if (query.searchParams.has('photo')) {
      canvas.width = 0
      query.searchParams.delete('photo')
      history.replaceState(null, '', query)
    }
  })
  if (index >= 0) launch()
}
