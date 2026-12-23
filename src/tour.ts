import { eraLabel, onLanguageChange, story, t, type Story } from './i18n'
import type { Place } from './map'

type Stop = { era: string; place: string; story: Story; view?: Pick<Place, 'at' | 'target' | 'altitude' | 'tilt'> }
const stops: Stop[] = [
  { era: '1917', place: 'garden', story: 'civic',
    view: { at: [-369, 243], target: [-381, 146], altitude: 39, tilt: -0.55 } },
  { era: '1917', place: 'station', story: 'station' },
  { era: '1930', place: 'garden', story: 'allenby' },
  { era: '1930', place: 'khan', story: 'khan' },
  { era: '1948', place: 'fort', story: 'fort' },
  { era: '1948', place: 'square', story: 'market' },
]

export function guidedTour(travel: (stop: Stop) => Promise<boolean>, leave: () => void) {
  const card = document.getElementById('tour')!
  const back = card.querySelector<HTMLButtonElement>('#tour-back')!
  const next = card.querySelector<HTMLButtonElement>('#tour-next')!
  let index = -1
  function translate() {
    if (index < 0) return
    const { era, story: key } = stops[index]
    const copy = story(key)
    document.getElementById('tour-title')!.textContent = copy.title
    document.getElementById('tour-text')!.textContent = copy.text
    document.getElementById('tour-count')!.textContent = (index + 1) + ' / ' + stops.length
    document.getElementById('tour-era')!.textContent = eraLabel({ id: era, label: era })
    next.textContent = t(index === stops.length - 1 ? 'tourFinish' : 'tourNext')
    back.disabled = index === 0
  }
  onLanguageChange(translate)
  function exit() {
    index = -1
    card.hidden = true
    leave()
  }
  async function show(i: number) {
    if (i < 0 || document.body.inert) return
    if (i === stops.length) return exit()
    if (!await travel(stops[i])) return
    index = i
    translate()
    card.hidden = false
    next.focus({ preventScroll: true })
  }
  back.onclick = () => show(index - 1)
  next.onclick = () => show(index + 1)
  document.getElementById('tour-exit')!.onclick = exit
  addEventListener('keydown', event => {
    if (index < 0 || document.body.inert || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key === 'Escape') exit()
    else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      const forward = document.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
      if (!event.repeat) void show(index + (event.key === forward ? 1 : -1))
    } else return
    event.preventDefault()
  })
  const start = () => show(0)
  document.getElementById('tour-start')!.onclick = start
  return start
}
