import { t } from '../localization/i18n'
import { eventView } from '../game/events'
import { foodTarget, visitPhase } from '../game/visitors'
import { portrait } from '../characters/portraits'
import type { Shift } from '../game/shift'
import './event-ui.css'

const art: Record<string, string> = {
  rain: '<path fill="#d5f7ff" d="M2 12V7h4V4h3V2h7v3h3v3h3v5H2z"/><path fill="#65ceff" d="M4 15h3v4H4zm6 2h3v5h-3zm6-2h3v4h-3z"/>',
  truck:
    '<path fill="#ffd263" d="M1 4h13v12H1zm14 4h4v2h2v3h2v4h-8z"/><path fill="#fff" d="M4 16h5v5H4zm12 0h5v5h-5z"/>',
  water:
    '<path fill="#73d6ff" d="M10 1h4v5h3v4h3v9h-3v3H7v-3H4v-9h3V6h3z"/><path fill="white" d="M7 12h3v5H7z"/>',
  outage: '<path fill="#ffce59" d="M11 1h8l-6 8h7L6 23l4-10H4z"/>',
  festival:
    '<path fill="#ffc56b" d="M8 1h8v3H8zm0 19h8v3H8z"/><path fill="#ff7654" d="M6 4h12v3h3v10h-3v3H6v-3H3V7h3z"/><path fill="#fff4cd" d="M4 10h16v4H4z"/>',
}

export function eventPanel(root: HTMLElement, protect: () => void) {
  const panel = root.querySelector<HTMLElement>('#event-panel')!
  const badge = panel.querySelector('i')!
  const title = panel.querySelector('strong')!
  const detail = panel.querySelector('small')!
  const button = panel.querySelector('button')!
  button.onclick = protect
  return (shift: Shift | null) => {
    const live = (shift?.stage || shift?.cabinet || shift?.infinite) && shift.status !== 'won' && shift.status !== 'lost' ? shift : null
    const food = live && foodTarget(live)
    const view = live && eventView(live)
    panel.hidden = !view && !food
    if (panel.hidden || !live) return
    const kind = view?.kind ?? 'crow'
    if (panel.dataset.kind !== kind) {
      panel.dataset.kind = kind
      badge.innerHTML =
        kind === 'crow'
          ? portrait('crow')
          : `<svg viewBox="0 0 24 24" shape-rendering="crispEdges">${art[kind]}</svg>`
    }
    title.textContent = view?.title ?? t('Crow attack')
    detail.textContent =
      view?.detail ??
      t(visitPhase(live)?.locked ? '{food} returns soon' : 'Tap Shoo to protect the {food}!', {
        food: t(food || ''),
      })
    button.hidden = !view?.action
    button.textContent = view?.action ?? ''
  }
}
