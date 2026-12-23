import english from '../data/i18n/en.json' with { type: 'json' }
import hebrew from '../data/i18n/he.json' with { type: 'json' }
import changesEn from '../data/i18n/evolution-en.json' with { type: 'json' }
import changesHe from '../data/i18n/evolution-he.json' with { type: 'json' }
import type { View, World } from './world'

const en = { ...english, ui: { ...english.ui, ...changesEn.ui }, stories: changesEn.stories }
const he = { ...hebrew, ui: { ...hebrew.ui, ...changesHe.ui }, stories: changesHe.stories }
export type Story = keyof typeof en.stories

type Language = 'he' | 'en'
type Place = World['config']['atlas']['places'][number]
type TextKey = keyof typeof en.ui
type Dictionary = {
  stories: typeof en.stories
  ui: Record<TextKey, string>
  timeline: Record<string, string>
  places: Record<string, Record<string, { name: string; pin: string; description: string }>>
  labels: Record<string, Omit<typeof en.labels['1917'], 'buildings' | 'landmarks'> & {
    buildings: Record<string, string>
    landmarks: Record<string, string>
  }>
  photos: Record<string, Pick<View, 'title' | 'date' | 'note'>>
}

const dictionaries: Record<Language, Dictionary> = { he, en }
const touchKeys: Partial<Record<TextKey, TextKey>> = {
  scene: 'touchScene', map: 'touchMap', rideTitle: 'ride', flyTitle: 'fly',
  walkHint: 'touchMoveHint', rideHint: 'touchMoveHint', flyHint: 'touchFlyHint', trainHint: 'touchTrainHint',
  moveIntro: 'touchMoveIntro', mapHelp: 'touchMapHelp', trainHelp: 'touchTrainHelp', photoHelp: 'touchPhotoHelp',
}
let coarse: MediaQueryList | undefined
let language: Language = 'he'
const changes = new EventTarget()

export function story(key: Story) {
  const [pin, title, text] = dictionaries[language].stories[key]
  return { pin, title, text }
}

export function onLanguageChange(update: () => void, signal?: AbortSignal) {
  changes.addEventListener('change', update, { signal })
}

export function t(key: TextKey) {
  if (coarse?.matches) key = touchKeys[key] ?? key
  return dictionaries[language].ui[key] ?? en.ui[key]
}

export function eraLabel({ id, label }: { id: string; label: string }) {
  return dictionaries[language].timeline[id] ?? dictionaries.en.timeline[id] ?? label
}

export function placeText(era: string, place: Place) {
  const fallback = dictionaries.en.places[era]?.[place.id]
  const copy = dictionaries[language].places[era]?.[place.id]
  return {
    name: copy?.name ?? fallback?.name ?? place.name,
    description: copy?.description ?? fallback?.description ?? place.description,
    pin: copy?.pin ?? fallback?.pin ?? place.pin?.name ?? place.name,
  }
}

export function photoText(view: View) {
  const fallback = dictionaries.en.photos[view.id]
  const copy = dictionaries[language].photos[view.id]
  return {
    title: copy?.title ?? fallback?.title ?? view.title,
    date: copy?.date ?? fallback?.date ?? view.date,
    note: copy?.note ?? fallback?.note ?? view.note,
  }
}

export function mapLabels(world: World) {
  const raw = world.config.atlas.labels
  const fallback = dictionaries.en.labels[world.era]
  const copy = dictionaries[language].labels[world.era]
  function names<T extends { name: string }>(items: Record<string, T>, group: 'buildings' | 'landmarks') {
    return Object.fromEntries(Object.entries(items).map(([id, item]) => [
      id, { ...item, name: copy?.[group]?.[id] ?? fallback?.[group]?.[id] ?? item.name },
    ]))
  }
  return {
    ...raw, ...fallback, ...copy,
    tegart: copy?.tegart ?? fallback?.tegart ?? 'Tegart police station',
    buildings: names(raw.buildings, 'buildings'),
    landmarks: names(raw.landmarks, 'landmarks'),
  }
}

export function streetName(street: { name: string; he: string }) {
  return language === 'he' && street.he ? street.he : street.name
}

export function readPreference(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function savePreference(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

function translate(next: Language) {
  language = next
  document.documentElement.lang = next
  document.documentElement.dir = next === 'he' ? 'rtl' : 'ltr'
  for (const paragraph of document.querySelectorAll<HTMLElement>('#guide [data-text="movement"], #guide [data-text="modes"]'))
    paragraph.hidden = !!coarse?.matches
  const map = document.getElementById('open-map')!
  if (coarse?.matches) map.removeAttribute('aria-keyshortcuts')
  else map.setAttribute('aria-keyshortcuts', 'M')
  for (const attr of ['text', 'aria', 'title'] as const) {
    for (const node of document.querySelectorAll<HTMLElement>(`[data-${attr}]`)) {
      const key = node.dataset[attr]
      if (!key || !Object.hasOwn(en.ui, key)) continue
      const value = t(key as TextKey)
      if (attr === 'text') node.textContent = value
      else node.setAttribute(attr === 'aria' ? 'aria-label' : 'title', value)
    }
  }
  changes.dispatchEvent(new Event('change'))
}

export function initLanguage() {
  coarse = matchMedia('(pointer: coarse)')
  coarse.addEventListener('change', () => translate(language))
  const param = new URL(location.href).searchParams.get('lang')
  const saved = readPreference('br7-lang')
  translate(param === 'he' || param === 'en' ? param : saved === 'en' ? 'en' : 'he')
  for (const toggle of document.querySelectorAll<HTMLButtonElement>('.language')) {
    toggle.onclick = () => {
      const next = language === 'he' ? 'en' : 'he'
      const persisted = savePreference('br7-lang', next)
      const url = new URL(location.href)
      if (next === 'he' && persisted) url.searchParams.delete('lang')
      else url.searchParams.set('lang', next)
      history.replaceState(null, '', url)
      translate(next)
    }
  }
}
