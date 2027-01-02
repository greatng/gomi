import { t } from '../localization/i18n'
import { incomingParcel, waveAt } from '../modes/infinite'
import './conveyor-upgrades.css'
import { cleanliness } from '../game/cleanliness'
import { portrait } from '../characters/portraits'
import { visitPhase } from '../game/visitors'
import { type Design } from '../collection/packaging'
import { parcelDesign } from '../collection/collectibles'
import { levels, washPiece } from '../game/sorting'
import { beltCapacity, freeBench, rinseDuration, type Shift } from '../game/shift'

const items = [
  {
    name: 'Soda can',
    design:
      '<path fill="#a5c5bb" d="M14 5h20l3 5v26l-4 4H15l-4-4V10z"/><path fill="INK" d="M11 12h26v20H11z"/><path fill="#f4e8b7" d="M18 17q6-5 12 0v8q-6 5-12 0z"/><path fill="none" d="M11 10h26m-24 25h22m-14-15 6 2"/><ellipse fill="#d1dacf" cx="24" cy="6" rx="10" ry="3"/><path fill="none" d="M22 6h4"/>',
  },
  {
    name: 'Tea bottle',
    design:
      '<path fill="#9bbb9d" d="M20 9h8v6l6 6v16q0 3-3 3H17q-3 0-3-3V21l6-6z"/><path fill="#ac7643" d="M14 31h20v6q0 3-3 3H17q-3 0-3-3z"/><path fill="INK" d="M14 23h20v10H14z"/><path fill="#f6e4b1" d="M19 4h10v7H19z"/><path fill="#d2da87" d="M21 30q-2-6 7-6-1 6-7 6z"/><path fill="none" d="M17 20h14m-13 16h12"/>',
  },
  {
    name: 'Bento box',
    design:
      '<path fill="INK" d="M7 14h31l5 6-2 13-6 5H11l-6-5-2-12z"/><path fill="#384638" d="M7 13h28l8 7-5 12H9L3 21z"/><path fill="#e9d8a7" d="M8 15h16l-2 14H10l-4-8z"/><path fill="#ad5544" d="M13 21q2-4 5-1 2 3-2 5-4 0-3-4z"/><path fill="#a4b977" d="m27 16 11 3-3 4-9-1z"/><path fill="#d69b60" d="m26 24 9 1-1 4h-9z"/><path fill="#eff4d1" fill-opacity=".4" d="M7 11h27l8 8-4 12H10L3 21z"/><path fill="none" stroke="#ffecd0" d="M10 15h21"/>',
  },
  {
    name: 'Carton',
    design: '<path d="M10 14l6-8h12l5 8v23H10zM10 14h23M24 14v23M24 14l4-8" fill="TRIM" stroke-width="2"/>',
  },
  {
    name: 'Newspapers',
    design:
      '<path d="M6 9h26v25H6zM32 14h5v20h-5M11 15h16M11 21h6v7h-6zM21 21h6M21 27h6" fill="TRIM" stroke-width="2"/>',
  },
  {
    name: 'Cardboard',
    design:
      '<path d="M5 13l16-8 16 8v17l-16 8-16-8zM5 13l16 8 16-8M21 21v17M14 9l15 8v6" fill="TRIM" stroke-width="2"/>',
  },
  {
    name: 'Jam jar',
    design: '<path d="M11 7h20v6H11zM14 13l-4 6v16h22V19l-4-6M15 21v9" fill="INK" stroke-width="2"/>',
  },
  {
    name: '1.8 L',
    design: '<path d="M18 3h8v10l5 8v18H13V21l5-8zM13 24h18v9H13z" fill="INK" stroke-width="2"/>',
  },
  {
    name: 'Yogurt',
    design:
      '<path fill="#fff5d8" d="M10 10h28l-5 28H15z"/><path fill="INK" d="M7 7h34v5H7zM12 17h24l-2 13H14z"/><circle cx="24" cy="23" r="4" fill="white"/>',
  },
  {
    name: 'Onigiri',
    design:
      '<path fill="#fff9df" d="M4 35L20 6q4-5 8 0l16 29q1 4-5 4H9q-6 0-5-4z"/><path fill="#274840" d="M16 23h16v16H16z"/><circle cx="24" cy="17" r="4" fill="INK"/>',
  },
  {
    name: 'Pudding',
    design: '<path fill="TRIM" d="M6 13h36l-6 23H12z"/><path fill="INK" d="M5 9h38v6H5zM12 32h25v5H12z"/>',
  },
  {
    name: 'Shaved ice',
    design:
      '<path fill="INK" d="M9 14h30l-6 24H15Z"/><path fill="TRIM" d="M25 15L34 2h4l-8 13Z"/><circle cx="24" cy="25" r="6" fill="#fff9c9"/>',
  },
  {
    name: 'Handheld',
    design:
      '<path fill="INK" d="M10 3h28v37H10Z"/><path fill="#becf89" d="M14 7h20v15H14Z"/><path d="M14 30h9m-5-4v9"/><circle fill="TRIM" cx="30" cy="30" r="3"/>',
  },
]

export function packageIcon(level: number, { color, accent }: Design) {
  const item = items[level]
  return `<svg aria-hidden="true" viewBox="0 0 48 43" fill="none" stroke="#273e40" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${item.design.replaceAll('INK', color).replaceAll('TRIM', accent)}</svg>`
}

export function createConveyor(
  root: HTMLElement,
  onPick: (id: number) => void,
  onFocus: (slot: number) => void,
  onGreet: (id: number) => void,
) {
  const panel = root.querySelector<HTMLElement>('#conveyor')!
  const progress = panel.querySelector<HTMLElement>('#shift-progress')!
  const belt = panel.querySelector<HTMLElement>('#belt')!
  const benches = panel.querySelector<HTMLElement>('#benches')!
  const hint = panel.querySelector<HTMLElement>('#belt-hint')!
  let previousQueue = ''
  let previousBenches = ''
  let initialized = false

  panel.addEventListener('click', (event) => {
    const target = (event.target as Element).closest<HTMLButtonElement>('button')
    if (target?.dataset.visitor && target.getAttribute('aria-disabled') !== 'true')
      onGreet(Number(target.dataset.visitor))
    if (target?.dataset.pick && target.getAttribute('aria-disabled') !== 'true')
      onPick(Number(target.dataset.pick))
    if (target?.dataset.bench) onFocus(Number(target.dataset.bench))
  })

  return (shift: Shift | null) => {
    root.classList.toggle('arcade-mode', shift !== null)
    panel.hidden = shift === null
    if (!shift) return

    const capacity = beltCapacity(shift)
    const standardDuration = rinseDuration(shift, 'standard')
    const thirdBench = shift.benches.length === 3
    panel.classList.toggle('belt-upgraded', capacity === 8)
    panel.classList.toggle('third-bench', thirdBench)
    const benchName = (index: number) => ['A', 'B', 'C'][index]

    progress.textContent = shift.infinite
      ? t('{done} sorted', { done: shift.done })
      : t('{done}/{total} sorted', { done: shift.done, total: shift.total })
    const alert = panel.querySelector<HTMLElement>('#wave-alert')!
    alert.hidden = !shift.infinite
    if (shift.infinite) {
      const incoming = incomingParcel(shift.seed, shift.cursor)
      const delay = shift.cabinet?.delayId === shift.cursor ? 4 : 0
      const seconds = Math.max(0, incoming.at + delay - shift.elapsed)
      alert.dataset.urgent = String(seconds <= 5)
      const wave = waveAt(shift.elapsed)
      const names = incoming.names.map((name) => t(name)).join(' + ')
      alert.textContent = seconds === 0
        ? t('Wave {wave} · Waiting: {names}', { wave, names })
        : t('Wave {wave} · In {seconds}s: {names}', { wave, seconds, names })
    }
    const lab = root.dataset.district === 'lab'
    const title = (level: number) => (lab ? ['Cell', 'Vial', 'Pod'][level] : items[level].name)
    const queue = JSON.stringify(shift.queue) + lab + shift.seed
    const free = freeBench(shift)
    const full = free === undefined
    panel.querySelector('#belt-action')!.textContent = !shift.queue.length
      ? t('Belt empty')
      : full
        ? t(thirdBench ? 'All benches full' : 'Both benches full')
        : t('Tap item → Bench {bench}', { bench: benchName(free) })
    const phase = visitPhase(shift)
    const queueKey = queue + full + capacity + standardDuration + shift.visitor?.id + shift.visitor?.kind + phase?.locked
    const icon = (level: number, id: number) =>
      lab ? '<b class="pocket-symbol">' + ['☢', '⚗', '☣'][level] + '</b>' : packageIcon(level, parcelDesign(shift, level, id))
    const benchStatus = shift.benches.map((slot) =>
      slot
        ? {
            id: slot.id,
            level: slot.state.level,
            wash: cleanliness(slot.state, shift.sink?.id === slot.id ? shift.sink.remaining : 0, lab),
            duration: rinseDuration(shift, slot.condition),
            remaining: shift.sink?.id === slot.id ? shift.sink.remaining : 0,
            left: levels[slot.state.level].pieces.length - slot.state.sorted.length,
            complete: slot.state.complete,
            started: Boolean(slot.state.loose.length || slot.state.sorted.length || slot.state.washed),
          }
        : null,
    )
    const benchKey = JSON.stringify([shift.seed, benchStatus]) + shift.active + lab + Boolean(shift.queue.length)
    let restoreBenchFocus = false
    if (!initialized || previousQueue !== queueKey) {
      const active = document.activeElement as HTMLButtonElement | null
      const focusedPick =
        active && belt.contains(active) ? (active.dataset.pick ?? active.dataset.visitor) : undefined
      belt.innerHTML = Array.from({ length: capacity }, (_, index) => {
        const entry = shift.queue[index]
        if (!entry) return '<span class="belt-pocket empty-pocket" aria-hidden="true"></span>'
        if (phase && shift.visitor?.id === entry.id) {
          const kind = shift.visitor.kind
          return `<button type="button" class="belt-pocket visitor ${kind}" data-visitor="${entry.id}" aria-disabled="${phase.locked}" aria-label="${phase.label}">${portrait(kind)}<span>${phase.action}</span></button>`
        }
        const item = title(entry.level)
        const name = t(item)
        const needsWash = !!washPiece(levels[entry.level])
        const seconds = rinseDuration(shift, entry.condition)
        const note = needsWash ? t(lab ? 'Stabilize · {seconds}s' : 'Dirty · {seconds}s', { seconds }) : ''
        const label = t('Move {name} to a workbench {note}', { name, note })

        return `<button type="button" class="belt-pocket ${needsWash ? 'needs-wash' : ''}" data-duration="${seconds}s"  data-pick="${entry.id}" aria-label="${label}" title="${name} ${note}" ${full ? 'aria-disabled="true"' : ''}>${icon(entry.level, entry.id)}<span>${t(item.split(' ')[0])}</span></button>`
      }).join('')
      previousQueue = queueKey
      if (focusedPick) {
        const next = Array.from(belt.querySelectorAll<HTMLButtonElement>('[data-pick],[data-visitor]')).find(
          (button) => (button.dataset.pick ?? button.dataset.visitor) === focusedPick,
        )
        if (next) next.focus()
        else restoreBenchFocus = true
      }
    }
    if (phase) {
      const label = belt.querySelector('.visitor span')
      if (label && label.textContent !== phase.action) {
        label.textContent = phase.action
        label.parentElement!.setAttribute('aria-label', phase.label)
      }
    }
    if (!initialized || previousBenches !== benchKey) {
      const active = document.activeElement as HTMLButtonElement | null
      const focusedBench = active && benches.contains(active) ? active.dataset.bench : undefined
      benches.innerHTML = benchStatus
        .map((slot, index) => {
          const name = benchName(index)
          const available = !slot || slot.complete
          const active = index === shift.active
          const status = available
            ? shift.queue.length
              ? index === free
                ? t('Pick item above')
                : t('Tap to use')
              : t('Awaiting items')
            : slot.wash
              ? slot.wash.icon +
                ' ' +
                t(slot.wash.text) +
                (slot.remaining
                  ? ' ' + t('{seconds}s', { seconds: slot.remaining })
                  : slot.wash.kind === 'dirty'
                    ? ' ' + t('{seconds}s', { seconds: slot.duration })
                    : '')
              : slot.started
                ? t('Keep sorting')
                : t('No rinse')
          const item = t(available ? 'Free' : title(slot.level))
          const action = t(active ? 'Active' : available ? 'Free' : 'Switch')
          const count = available ? '' : t(slot.left === 1 ? ', {left} part left' : ', {left} parts left', { left: slot.left })
          const thumbnail = available
            ? ''
            : `<span class="bench-item" aria-hidden="true" title="${item}${count}">${icon(slot.level, slot.id)}<b class="parts-left">${slot.left}</b></span>`
          const heading = available ? t(slot ? 'Sorted ✓' : 'Empty') : item
          const label = t('Bench {name}, {action}, {item}{count}, {status}', { name, action, item, count, status })
          return `<button type="button" class="bench-button ${slot?.remaining ? 'washing' : ''}" data-wash="${slot?.wash?.kind ?? ''}" data-bench="${index}" aria-pressed="${active}" aria-label="${label}"><span class="bench-key"><b>${name}</b><span>${action}</span></span><span class="bench-info"><strong>${heading}</strong><small>${status}</small></span>${thumbnail}</button>`
        })
        .join('')
      previousBenches = benchKey
      if (focusedBench) benches.querySelector<HTMLButtonElement>(`[data-bench="${focusedBench}"]`)?.focus()
    }
    if (restoreBenchFocus) benches.querySelector<HTMLButtonElement>(`[data-bench="${shift.active}"]`)?.focus()
    initialized = true
    const message =
      shift.done >= shift.total
        ? 'Conveyor clear.'
        : full && shift.queue.length
          ? 'Tap a bench to switch. Finish one item to free its bench.'
          : !shift.queue.length
            ? 'Conveyor empty. Finish the benches.'
            : !shift.benches[shift.active]
              ? 'Pick an item to start.'
              : 'The benches share one sink. Work on another bench during rinsing.'
    hint.hidden = !message
    hint.textContent = t(message)
  }
}
