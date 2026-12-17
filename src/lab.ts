import type { Shift } from './shift'
import { suggested } from './game'

const parts: Record<string, string> = {
  can: 'Cell',
  bottle: 'Vial',
  label: 'Band',
  cap: 'Cap',
  rice: 'Egg',
  tray: 'Pod',
  lid: 'Lid',
}
const destinations: Record<string, [string, string, string]> = {
  metal: ['放射性廃棄物', 'RADIOACTIVE WASTE', '☢'],
  plastic: ['部品', 'PARTS', '⚙'],
  burnable: ['感染性廃棄物', 'BIOHAZARD', '☣'],
  pet: ['検体', 'SPECIMENS', '⚗'],
  drain: ['安定化装置', 'STABILIZER', '✧'],
}
export function labSigns(root: HTMLElement) {
  const records = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-target]')).map((button) => {
    const plate = button.querySelector<HTMLElement>('.placard')!
    return { button, plate, original: plate.innerHTML }
  })
  const controls = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-piece]'))
  let active = false
  return (on: boolean, s: Shift | null) => {
    if (on !== active) {
      active = on
      for (const { button, plate, original } of records) {
        if (!destinations[button.dataset.target!]) continue
        const [ja, en, mark] = destinations[button.dataset.target!]
        plate.innerHTML = on
          ? `<b class="sigil">${mark}</b><span class="ja" lang="ja">${ja}</span><span>${en}</span>`
          : original
      }
      for (const b of controls) {
        const key = b.dataset.piece!
        if (!parts[key]) continue
        b.querySelector('span')!.textContent = (on ? parts[key] : key).toUpperCase()
      }
    }
    if (!on || !s) return
    for (const b of controls)
      if (parts[b.dataset.piece!]) b.setAttribute('aria-label', parts[b.dataset.piece!])
    if (!s.sink) root.querySelector('#drain-target .placard span:last-child')!.textContent = 'STABILIZER'
    root.querySelector('#level')!.textContent = 'Pulse ' + (20 - (s.elapsed % 20)) + 's'
  }
}

export function labHint(s: Shift, message: string) {
  const state = s.benches[s.active]?.state
  if (
    !state ||
    state.complete ||
    message.startsWith('Pulse') ||
    message.includes('conveyor') ||
    message.includes('delivery')
  )
    return message
  if (s.sink?.slot === s.active) return 'Stabilizing… Work on the other bench.'
  if (message.includes('busy')) return 'Stabilizer busy on the other bench.'
  if (state.level === 2 && !state.sorted.includes('lid') && !state.loose.includes('lid'))
    return 'Slide off the lid before handling the egg.'
  if (state.selected) {
    const bin = suggested(state)
    if (bin)
      return (
        parts[state.selected] +
        ' → ' +
        destinations[bin][1] +
        (state.selected === 'bottle' && state.washed === 0 ? ' (1/2)' : '')
      )
  }
  const attached = (p: (typeof state.loose)[number]) => !state.loose.includes(p) && !state.sorted.includes(p)
  if (state.level === 1 && attached('cap')) return 'Unclip the cap and send it to Parts.'
  if (state.level === 1 && attached('label')) return 'Remove the band and send it to Parts.'
  if (state.level === 2 && attached('lid')) return 'Slide off the lid before handling the egg.'
  if (state.level === 2 && attached('rice')) return 'Transfer the alien egg to Biohazard.'
  if (state.loose.length) return 'Collect the loose pieces on this bench.'
  return 'Select the ' + ['cell', 'vial', 'pod'][state.level] + '.'
}
