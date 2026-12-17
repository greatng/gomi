import { levels } from './game'
import { laboratory, lessons } from './lessons'
import { edition, tiers, type Design } from './packaging'
import { packageIcon } from './conveyor'
import './manual.css'

const total = levels.length * tiers.length + laboratory.length
const key = 'gomi.collection.v1.'
export function createManual(root: HTMLElement) {
  const dialog = root.querySelector<HTMLDialogElement>('#manual')!
  const entries = dialog.querySelector<HTMLElement>('#entries')!
  const seen = new Set<string>()
  let current = '',
    fresh = false
  let tier: Design['tier'] | undefined
  const ids = levels
    .flatMap(({ item }) => tiers.map((t) => item + t))
    .concat(laboratory.map(([name]) => 'lab' + name))
  try {
    for (const id of ids) if (localStorage.getItem(key + id)) seen.add(id)
  } catch {}
  dialog.querySelector<HTMLButtonElement>('#close-book')!.onclick = () => dialog.close()
  function row(title: string, lines: string[], cards: string, active: boolean) {
    const entry = document.createElement('details')
    entry.open = active
    entry.innerHTML = `<summary><b>${title}</b>${active ? '<em>On bench</em>' : ''}<div class="stamps">${cards}</div></summary><ol>${lines.map((line) => '<li>' + line + '</li>').join('')}</ol>`
    if (active) entries.prepend(entry)
    else entries.append(entry)
  }
  function locked(label: string) {
    return `<div class="locked"><strong>?</strong><small>${label}</small></div>`
  }
  function render() {
    entries.replaceChildren()
    levels.forEach(({ item, title }, index) => {
      const active = current === item
      const known = tiers.some((t) => seen.has(item + t))
      const cards = tiers
        .map((t) => {
          if (!seen.has(item + t)) return locked(t)
          const design = edition(item, t)
          return `<div class="${t}">${packageIcon(index, design)}<span lang="ja">${design.ja}</span><small class="edition">${design.label}</small><small>${t}</small></div>`
        })
        .join('')
      const lines = [...lessons[item]]
      if (item === 'box' || item === 'carton')
        lines.push(
          'In Classic, the item flattens automatically when you ' +
            (item === 'box' ? 'tap it.' : 'rinse it.'),
        )
      if (known) row(title, lines, cards, active)
      else
        entries.insertAdjacentHTML(
          'beforeend',
          `<section><b>#${String(index + 1).padStart(2, '0')} · Undiscovered</b><div class="stamps">${cards}</div></section>`,
        )
    })
    entries.insertAdjacentHTML(
      'beforeend',
      '<h3>District 13</h3><p>Find these three special items in the lab.</p>',
    )
    laboratory.forEach(([name, ...steps], i) => {
      if (seen.has('lab' + name))
        row(name, steps, `<div class="lab">${['☢', '⚗', '☣'][i]} Special</div>`, current === 'lab' + name)
      else entries.insertAdjacentHTML('beforeend', '<section>？ · Undiscovered</section>')
    })
  }
  return {
    dialog,
    visit(level: number, design: Design, lab: boolean, occupied: boolean) {
      current = occupied ? (lab ? 'lab' + laboratory[level][0] : levels[level].item) : ''
      tier = occupied && !lab ? design.tier : undefined
      if (!current) return
      const id = current + (tier ?? '')
      fresh = !seen.has(id)
      seen.add(id)
      try {
        localStorage.setItem(key + id, '1')
      } catch {}
    },
    badge() {
      const level = root.querySelector<HTMLElement>('#level')!
      if (!tier) return
      const mark = document.createElement('span')
      mark.className = 'rarity ' + tier
      mark.textContent = (fresh ? '★ ' : '') + tier
      level.append(' ', mark)
    },
    updateCount() {
      root.querySelector('#guide')!.textContent = 'Discovery manual · ' + seen.size + '/' + total
    },
    open() {
      render()
      dialog.querySelector('#count')!.textContent = seen.size + ' / ' + total + ' discovered'
      const bar = dialog.querySelector('progress')!
      bar.max = total
      bar.value = seen.size
      dialog.showModal()
      dialog.querySelector('.pages')!.scrollTop = 0
    },
  }
}
