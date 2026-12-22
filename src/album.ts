import * as T from 'three'
import views from '../data/cameras.json'

const research = import.meta.env.DEV
  ? Object.values(
      import.meta.glob<string[]>('../output/album/*.json', { eager: true, import: 'default' }),
    ).flat()
  : []

const photographs = views.flatMap((view) => {
  if (view.image.endsWith('.jpg')) return [{ ...view, url: './photographs/' + view.image }]
  return research.includes(view.image) ? [{ ...view, url: './output/album/' + view.image }] : []
})

type View = (typeof photographs)[number]

export function album(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  sky: (camera: T.Camera) => void,
  resize: () => void,
  open: () => void,
  fly: (view: View) => void,
) {
  const el = (id: string) => document.getElementById(id)!
  const archive = el('archive') as HTMLImageElement
  const canvas = el('reproduction') as HTMLCanvasElement
  const credit = el('credit') as HTMLAnchorElement
  const query = new URL(location.href)
  let index = photographs.findIndex((view) => view.id === query.searchParams.get('photo'))

  function show(i: number) {
    index = (i + photographs.length) % photographs.length
    const view = photographs[index]
    const { width, height, caption, position, pitch, yaw, roll, fov, title } = view
    el('subject').textContent = title
    el('date').textContent = view.date + ' · Photograph'
    el('comparison').textContent = view.note
    el('count').textContent = index + 1 + ' / ' + photographs.length
    credit.href = view.source
    credit.textContent = view.credit + ' ↗'
    archive.src = view.url
    archive.width = width
    archive.height = height + caption
    archive.alt = title + ', ' + view.date
    canvas.setAttribute('aria-label', title + ' reconstructed in the viewer')

    // The AWM footer is part of the scan but outside the original exposure.
    const lens = new T.PerspectiveCamera(fov, width / height, 0.14, 9700)
    lens.position.fromArray(position)
    lens.rotation.set(pitch, yaw, roll, 'YXZ')
    lens.setViewOffset(width, height, 0, 0, width, height + caption)
    renderer.setDrawingBufferSize(width, height + caption, width < 900 ? 2 : 1)
    try {
      sky(lens)
      renderer.render(scene, lens)
      canvas.width = renderer.domElement.width
      canvas.height = renderer.domElement.height
      canvas.getContext('2d')!.drawImage(renderer.domElement, 0, 0)
    } finally {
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
  el('menu').addEventListener('close', () => {
    if (query.searchParams.has('photo')) {
      query.searchParams.delete('photo')
      history.replaceState(null, '', query)
    }
  })
  if (index >= 0) launch()
}
