import * as T from 'three'
import { onLanguageChange, photoText, t } from './i18n'
import type { View } from './world'

export function album(
  canvas: HTMLCanvasElement,
  photographs: View[],
  signal: AbortSignal,
  open: () => void,
  lock: (view: View) => void,
  release: (explore: boolean) => void,
) {
  const el = (id: string) => document.getElementById(id)!
  const comparison = el('album')
  const scan = el('scan')
  const archive = el('archive') as HTMLImageElement
  const credit = el('credit') as HTMLAnchorElement
  const status = el('photo-status')
  const range = comparison.querySelector('input')!
  const opacity = comparison.querySelector('output')!
  const smaller = el('smaller') as HTMLButtonElement
  const larger = el('larger') as HTMLButtonElement
  const fit = el('fit')
  const initial = new URL(location.href).searchParams.get('photo')
  let index = photographs.findIndex(view => view.id === initial)
  function setPhotoParam(id?: string) {
    const url = new URL(location.href)
    if (id) url.searchParams.set('photo', id)
    else url.searchParams.delete('photo')
    history.replaceState(null, '', url)
  }
  let zoom = 1, x = 0, y = 0

  signal.addEventListener('abort', () => {
    scan.onpointermove = null
    archive.removeAttribute('src')
    comparison.querySelector('details')?.removeAttribute('open')
  }, { once: true })
  archive.onload = () => {
    archive.style.visibility = 'visible'
    status.hidden = true
  }
  archive.onerror = () => {
    status.textContent = t('photoFailed')
  }

  function adjust() {
    opacity.value = range.value + '%'
    archive.style.opacity = String(range.valueAsNumber / 100)
  }
  range.oninput = adjust
  adjust()

  function pan(left: number, top: number) {
    const limit = (zoom - 1) / 2
    x = T.MathUtils.clamp(left, -limit, limit)
    y = T.MathUtils.clamp(top, -limit, limit)
    archive.style.transform = `translate(${100 * x - 50}%, ${100 * y - 50}%) scale(${zoom})`
    lock(photographs[index])
  }
  function magnify(scale: number, u = 0, v = 0) {
    const ratio = scale / zoom
    zoom = scale
    pan(u - (u - x) * ratio, v - (v - y) * ratio)
    smaller.disabled = zoom === 1
    larger.disabled = zoom === 4
    fit.textContent = zoom + '×'
    scan.classList.toggle('magnified', zoom > 1)
    if (document.activeElement === document.body) scan.focus()
  }
  smaller.onclick = () => magnify(zoom - 1)
  larger.onclick = () => magnify(zoom + 1)
  fit.onclick = () => magnify(1)
  scan.onclick = e => {
    if (zoom !== 1) return
    const box = archive.getBoundingClientRect()
    magnify(2, (e.clientX - box.left) / box.width - 0.5, (e.clientY - box.top) / box.height - 0.5)
  }
  scan.ontouchstart = e => {
    if (zoom > 1) e.preventDefault()
  }
  scan.onpointerdown = e => {
    if (zoom === 1 || !e.isPrimary) return
    scan.setPointerCapture(e.pointerId)
    const startX = x, startY = y
    const box = archive.getBoundingClientRect()
    scan.onpointermove = move => {
      if (move.pointerId === e.pointerId)
        pan(startX + zoom * (move.clientX - e.clientX) / box.width, startY + zoom * (move.clientY - e.clientY) / box.height)
    }
  }
  scan.onlostpointercapture = () => { scan.onpointermove = null }
  comparison.onkeydown = e => {
    if (e.target === range || e.altKey || e.ctrlKey || e.metaKey || !e.key.startsWith('Arrow')) return
    e.preventDefault()
    if (zoom === 1) {
      const forward = document.dir === 'rtl' ? -1 : 1
      if (e.key === 'ArrowRight') show(index + forward)
      if (e.key === 'ArrowLeft') show(index - forward)
      return
    }
    if (e.key === 'ArrowRight') pan(x - 0.15, y)
    if (e.key === 'ArrowLeft') pan(x + 0.15, y)
    if (e.key === 'ArrowUp') pan(x, y + 0.15)
    if (e.key === 'ArrowDown') pan(x, y - 0.15)
  }

  function translate() {
    if (comparison.hidden) return
    const { title, date, note } = photoText(photographs[index])
    el('subject').textContent = title
    el('date').textContent = date
    el('comparison').textContent = note
    archive.alt = title + ', ' + date
    status.textContent = t(archive.complete && !archive.naturalWidth ? 'photoFailed' : 'photoLoading')
  }
  onLanguageChange(translate, signal)

  function show(i: number) {
    index = (i + photographs.length) % photographs.length
    const view = photographs[index]
    const { width, height, caption } = view
    el('count').textContent = index + 1 + ' / ' + photographs.length
    credit.href = view.source
    credit.textContent = view.credit + '\u00a0↗'
    status.hidden = false
    archive.style.visibility = 'hidden'
    archive.src = './photographs/' + view.image
    archive.style.setProperty('--aspect', String(width / (height + caption)))
    translate()
    magnify(1)
    setPhotoParam(view.id)
  }

  function launch() {
    open()
    canvas.inert = true
    comparison.hidden = false
    show(Math.max(0, index))
    scan.focus()
  }
  async function close(explore: boolean) {
    if (comparison.hidden || comparison.inert) return
    comparison.inert = true
    if (explore && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      await comparison.animate({ opacity: [1, 0] }, 180).finished
    comparison.hidden = true
    comparison.inert = false
    canvas.inert = false
    setPhotoParam()
    release(explore)
    canvas.focus()
  }

  el('photos').hidden = !photographs.length
  el('photos').onclick = photographs.length ? launch : null
  el('next').onclick = photographs.length ? () => show(index + 1) : null
  el('prev').onclick = photographs.length ? () => show(index - 1) : null
  el('restore').onclick = () => close(false)
  const explore = () => close(true)
  el('explore').onclick = explore
  if (index >= 0) launch()
  else if (initial !== null) setPhotoParam()
  return { explore }
}
