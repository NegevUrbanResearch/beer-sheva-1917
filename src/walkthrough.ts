import { readPreference, savePreference } from './i18n'

const seen = 'br7-walkthrough-seen'

export function walkthrough(menu: HTMLDialogElement, params: URLSearchParams, startTour: () => void) {
  const dialog = document.querySelector<HTMLDialogElement>('#walkthrough')!
  const tabs = Array.from(menu.querySelectorAll<HTMLButtonElement>('[role=tab]'))
  function select(active: HTMLButtonElement) {
    for (const tab of tabs) {
      const selected = tab === active
      tab.setAttribute('aria-selected', String(selected))
      tab.tabIndex = selected ? 0 : -1
      document.getElementById(tab.getAttribute('aria-controls')!)!.hidden = !selected
    }
  }
  for (const tab of tabs) {
    tab.onclick = () => select(tab)
    tab.onkeydown = event => {
      if (!['Home', 'End', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return
      event.preventDefault()
      const next = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs[1] : tabs[1 - tabs.indexOf(tab)]
      select(next)
      next.focus()
    }
  }
  menu.addEventListener('close', () => select(tabs[0]))
  const markSeen = () => { savePreference(seen, '1') }
  dialog.oncancel = markSeen
  dialog.onsubmit = markSeen
  dialog.querySelector<HTMLButtonElement>('[data-slot="guided-tour"]')!.onclick = () => {
    markSeen()
    dialog.close()
    startTour()
  }
  document.getElementById('start-exploring')!.onclick = () => {
    markSeen()
    dialog.close()
  }
  document.getElementById('replay')!.onclick = () => {
    menu.close()
    dialog.showModal()
  }
  if (!['capture', 'structural', 'photo'].some(key => params.has(key)) && readPreference(seen) !== '1')
    dialog.showModal()
  return dialog.open
}
