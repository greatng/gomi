import type { Shift } from './shift'

const items = [
  {
    name: 'Soda can',
    design:
      '<path fill="#a5c5bb" d="M14 5h20l3 5v26l-4 4H15l-4-4V10z"/><path fill="#4e99a0" d="M11 12h26v20H11z"/><path fill="#f4e8b7" d="M18 17q6-5 12 0v8q-6 5-12 0z"/><path fill="none" d="M11 10h26m-24 25h22m-14-15 6 2"/><ellipse fill="#d1dacf" cx="24" cy="6" rx="10" ry="3"/><path fill="none" d="M22 6h4"/>',
  },
  {
    name: 'Green tea',
    design:
      '<path fill="#9bbb9d" d="M20 9h8v6l6 6v16q0 3-3 3H17q-3 0-3-3V21l6-6z"/><path fill="#ac7643" d="M14 31h20v6q0 3-3 3H17q-3 0-3-3z"/><path fill="#417c54" d="M14 23h20v10H14z"/><path fill="#f6e4b1" d="M19 4h10v7H19z"/><path fill="#d2da87" d="M21 30q-2-6 7-6-1 6-7 6z"/><path fill="none" d="M17 20h14m-13 16h12"/>',
  },
  {
    name: 'Bento box',
    design:
      '<path fill="#ac624d" d="M7 14h31l5 6-2 13-6 5H11l-6-5-2-12z"/><path fill="#384638" d="M7 13h28l8 7-5 12H9L3 21z"/><path fill="#e9d8a7" d="M8 15h16l-2 14H10l-4-8z"/><path fill="#ad5544" d="M13 21q2-4 5-1 2 3-2 5-4 0-3-4z"/><path fill="#a4b977" d="m27 16 11 3-3 4-9-1z"/><path fill="#d69b60" d="m26 24 9 1-1 4h-9z"/><path fill="#eff4d1" fill-opacity=".4" d="M7 11h27l8 8-4 12H10L3 21z"/><path fill="none" stroke="#ffecd0" d="M10 15h21"/>',
  },
]

function itemIcon(level: number) {
  const item = items[level]
  return `<svg aria-hidden="true" viewBox="0 0 48 43" fill="none" stroke="#273e40" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${item.design}</svg>`
}

export function createConveyor(
  root: HTMLElement,
  onPick: (id: number) => void,
  onFocus: (slot: number) => void,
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
    if (target?.dataset.pick && target.getAttribute('aria-disabled') !== 'true')
      onPick(Number(target.dataset.pick))
    if (target?.dataset.bench) onFocus(Number(target.dataset.bench))
  })

  return (shift: Shift | null) => {
    root.classList.toggle('arcade-mode', shift !== null)
    panel.hidden = shift === null
    if (!shift) return

    progress.textContent = `${shift.done}/${shift.total} sorted`
    const lab = root.dataset.district === 'lab'
    const title = (level: number) => (lab ? ['Cell', 'Vial', 'Pod'][level] : items[level].name)
    const queue = JSON.stringify(shift.queue) + lab
    const full = shift.benches.every((bench) => bench && !bench.state.complete)
    const queueKey = queue + full
    const benchStatus = shift.benches.map((slot) =>
      slot
        ? {
            id: slot.id,
            level: slot.state.level,
            dirty: slot.condition === 'dirty',
            remaining: shift.sink?.id === slot.id ? shift.sink.remaining : 0,
            complete: slot.state.complete,
            started: Boolean(slot.state.loose.length || slot.state.sorted.length || slot.state.washed),
          }
        : null,
    )
    const benchKey = JSON.stringify(benchStatus) + shift.active + lab
    let restoreBenchFocus = false
    if (!initialized || previousQueue !== queueKey) {
      const active = document.activeElement as HTMLButtonElement | null
      const focusedPick = active && belt.contains(active) ? active.dataset.pick : undefined
      belt.innerHTML = Array.from({ length: 6 }, (_, index) => {
        const entry = shift.queue[index]
        if (!entry) return '<span class="belt-pocket empty-pocket" aria-hidden="true"></span>'
        const item = { name: title(entry.level) }
        return `<button type="button" class="belt-pocket ${entry.condition}" data-pick="${entry.id}" aria-label="Move ${entry.condition === 'dirty' ? 'dirty ' : ''}${item.name} to a workbench" title="${item.name}" ${full ? 'aria-disabled="true"' : ''}>${lab ? '<b class="pocket-symbol">' + ['☢', '⚗', '☣'][entry.level] + '</b>' : itemIcon(entry.level)}<span>${item.name.split(' ')[0]}</span></button>`
      }).join('')
      previousQueue = queueKey
      if (focusedPick) {
        const next = Array.from(belt.querySelectorAll<HTMLButtonElement>('[data-pick]')).find(
          (button) => button.dataset.pick === focusedPick,
        )
        if (next) next.focus()
        else restoreBenchFocus = true
      }
    }
    if (!initialized || previousBenches !== benchKey) {
      const active = document.activeElement as HTMLButtonElement | null
      const focusedBench = active && benches.contains(active) ? active.dataset.bench : undefined
      benches.innerHTML = benchStatus
        .map((slot, index) => {
          const name = index === 0 ? 'A' : 'B'
          const status = slot?.remaining
            ? 'Rinse ' + slot.remaining + 's'
            : slot?.dirty && !slot.complete && !slot.started
              ? 'Dirty · 5s'
              : !slot
                ? 'Empty'
                : slot.complete
                  ? 'Sorted'
                  : slot.started
                    ? 'In progress'
                    : 'Ready'
          const item = slot ? title(slot.level) : 'Empty'
          return `<button type="button" class="bench-button ${slot?.remaining ? 'washing' : ''}" data-bench="${index}" aria-pressed="${index === shift.active}" aria-label="Bench ${name}, ${slot ? item + ', ' + status : status}"><span class="bench-letter">${name}</span><span class="bench-info"><strong>${item}</strong><small>${slot ? status : 'Work bench'}</small></span></button>`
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
          ? 'Finish a bench to load another item.'
          : !shift.queue.length
            ? 'Conveyor empty. Finish the benches.'
            : !shift.benches[shift.active]
              ? 'Pick an item to start.'
              : ''
    hint.hidden = !message
    hint.textContent = message
  }
}
