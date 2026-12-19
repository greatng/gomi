import { collectionCard } from './share-model'
import { openShare } from './share-dialog'
import { levels } from './game'
import { laboratory, lessons } from './lessons'
import { edition, nickname, tiers, type Design } from './packaging'
import { packageIcon } from './conveyor'
import './manual.css'

const total = levels.length * tiers.length + laboratory.length
const key = 'gomi.collection.v1.'
export function createManual(root: HTMLElement) {
  const dialog = root.querySelector<HTMLDialogElement>('#manual')!
  const entries = dialog.querySelector<HTMLElement>('#entries')!
  const seen = new Map<string, number>()
  dialog.querySelector<HTMLButtonElement>('#share-collection')!.onclick = () => {
    const icons = [...tiers]
      .reverse()
      .flatMap((tier) =>
        levels.flatMap(({ item }, index) =>
          seen.has(item + tier) ? [packageIcon(index, edition(item, tier))] : [],
        ),
      )
    openShare(collectionCard(seen, total, icons.slice(0, 5)))
  }
  function drawName(id: string) {
    const item = levels.find((level) => tiers.some((t) => level.item + t === id))?.item
    let roll = crypto.getRandomValues(new Uint32Array(1))[0]
    if (item) {
      const used = tiers.flatMap((t) => (seen.has(item + t) ? [nickname(item, seen.get(item + t)!)] : []))
      while (used.includes(nickname(item, roll))) roll++
    }
    return roll >>> 0
  }
  let current = '',
    fresh = false
  let name = ''
  let tier: Design['tier'] | undefined
  const ids = levels
    .flatMap(({ item }) => tiers.map((t) => item + t))
    .concat(laboratory.map(([name]) => 'lab' + name))
  try {
    for (const id of ids) {
      const saved =
        localStorage.getItem(key + id) ??
        (id.endsWith('Normal') ? localStorage.getItem(key + id.replace('Normal', 'Regular')) : null)
      if (saved) {
        const roll = saved.startsWith('n:') ? Number(saved.slice(2)) >>> 0 : drawName(id)
        seen.set(id, roll)
        if (saved === '1') localStorage.setItem(key + id, 'n:' + roll)
      }
    }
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
          return `<div class="${t}"><span class="edition-art" data-rarity="${t}">${packageIcon(index, design)}</span><span lang="ja">${design.ja}</span><small class="edition">${design.label}</small><strong class="nickname">${nickname(item, seen.get(item + t)!)}</strong><small>${t}</small></div>`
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
      const roll = seen.get(id) ?? drawName(id)
      seen.set(id, roll)
      name = nickname(levels[level].item, roll)
      try {
        localStorage.setItem(key + id, 'n:' + roll)
      } catch {}
    },
    badge() {
      const level = root.querySelector<HTMLElement>('#level')!
      if (!tier) return
      const mark = document.createElement('span')
      mark.className = 'rarity ' + tier
      mark.textContent = (fresh ? '★ ' : '') + tier
      if (root.dataset.district === 'arcade' && root.classList.contains('arcade-mode')) {
        level.title = level.textContent ?? ''
        level.textContent = name
      } else mark.title = name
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
