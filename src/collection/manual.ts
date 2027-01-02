import { t } from '../localization/i18n'
import { collectibles, huntRoutes, isCollectible, nextHuntMark, type Collectible } from './collectibles'
import { stages } from '../campaign/journey'
import type { Shift } from '../game/shift'
import { collectionCard } from '../community/share-model'
import { openShare } from '../community/share-dialog'
import { levels } from '../game/sorting'
import { laboratory, lessons } from '../station/lessons'
import { edition, nickname, tiers, type Design } from './packaging'
import { packageIcon } from '../station/conveyor'
import './manual.css'

const total = levels.length * tiers.length + laboratory.length
const key = 'gomi.collection.v1.'
function displayNickname(item: Parameters<typeof nickname>[0], roll: number) {
  return nickname(item, roll).split(' ').map((word) => t(word)).join(' ')
}
export function createManual(root: HTMLElement, routes: { unlocked: () => number; open: (index: number) => void }) {
  const dialog = root.querySelector<HTMLDialogElement>('#manual')!
  const entries = dialog.querySelector<HTMLElement>('#entries')!
  const seen = new Map<string, number>()
  const cabinet = dialog.querySelector<HTMLElement>('#collection-cabinet')!
  let equipped: Collectible | undefined
  let pinned: Collectible | undefined
  const marks: Partial<Record<Collectible, number>> = {}
  function saveCabinet() {
    try {
      localStorage.setItem('gomi.collection.cabinet', JSON.stringify({ equipped, pinned, marks }))
    } catch {}
  }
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
  try {
    const saved = JSON.parse(localStorage.getItem('gomi.collection.cabinet') ?? 'null')
    if (isCollectible(saved?.equipped) && seen.has(saved.equipped)) equipped = saved.equipped
    if (isCollectible(saved?.pinned) && !seen.has(saved.pinned)) pinned = saved.pinned
    for (const id of Object.keys(collectibles).filter(isCollectible)) {
      const count = saved?.marks?.[id]
      if (Number.isInteger(count) && count >= 0 && count < 3) marks[id] = count
    }
  } catch {}
  function bank(id: string) {
    if (!id || seen.has(id)) return false
    const roll = drawName(id)
    seen.set(id, roll)
    if (id === pinned) {
      pinned = undefined
      saveCabinet()
    }
    try {
      localStorage.setItem(key + id, 'n:' + roll)
    } catch {}
    return true
  }
  function renderCabinet() {
    cabinet.replaceChildren()
    for (const id of Object.keys(collectibles).filter(isCollectible)) {
      const spec = collectibles[id]
      const card = document.createElement('section')
      const owned = seen.has(id)
      card.className = spec.tier
      card.dataset.collectible = id
      const level = levels.findIndex(({ item }) => item === spec.item)
      const icon = packageIcon(level, edition(spec.item, spec.tier))
      card.innerHTML = `<div class="collectible-name"><span class="edition-art" data-rarity="${spec.tier}">${icon}</span><b>${t(spec.name)}</b></div><small>${t(spec.home)}</small><p>${t(spec.perk)}</p>`
      const button = document.createElement('button')
      button.textContent = t(owned ? equipped === id ? 'Unequip' : 'Equip' : pinned === id ? 'Unpin hunt' : 'Pin hunt')
      button.onclick = () => {
        if (owned) equipped = equipped === id ? undefined : id
        else pinned = pinned === id ? undefined : id
        saveCabinet()
        renderCabinet()
        const replacement = cabinet.querySelectorAll('section > button')[Object.keys(collectibles).indexOf(id)]
        if (replacement instanceof HTMLElement) replacement.focus()
      }
      card.append(button)
      if (!owned && id === pinned) {
        const progress = document.createElement('p')
        progress.textContent = t('{count}/3 clears · Sort the matching item and clear the shift.', { count: marks[id] ?? 0 })
        card.append(progress)
        const available = huntRoutes(id, stages, routes.unlocked())
        for (const stage of available.slice(0, 3)) {
          const jump = document.createElement('button')
          jump.textContent = stage.number + ' · ' + t(stage.name)
          jump.onclick = () => {
            dialog.close()
            routes.open(stage.index)
          }
          card.append(jump)
        }
        if (!available.length) {
          const locked = document.createElement('p')
          locked.textContent = t('Advance in Campaign to unlock a matching route.')
          card.append(locked)
        }
      }
      cabinet.append(card)
    }
  }
  dialog.querySelector<HTMLButtonElement>('#close-book')!.onclick = () => dialog.close()
  function row(title: string, lines: string[], cards: string, active: boolean) {
    const entry = document.createElement('details')
    entry.open = active
    entry.innerHTML = `<summary><b>${t(title)}</b>${active ? `<em>${t('On bench')}</em>` : ''}<div class="stamps">${cards}</div></summary><ol>${lines.map((line) => '<li>' + t(line) + '</li>').join('')}</ol>`
    if (active) entries.prepend(entry)
    else entries.append(entry)
  }
  function locked(label: string) {
    return `<div class="locked"><strong>?</strong><small>${t(label)}</small></div>`
  }
  function render() {
    entries.replaceChildren()
    renderCabinet()
    levels.forEach(({ item, title }, index) => {
      const active = current === item
      const known = tiers.some((t) => seen.has(item + t))
      const cards = tiers
        .map((tier) => {
          if (!seen.has(item + tier)) return locked(tier)
          const design = edition(item, tier)
          return `<div class="${tier}"><span class="edition-art" data-rarity="${tier}">${packageIcon(index, design)}</span><span lang="ja">${design.ja}</span><small class="edition">${t(design.label)}</small><strong class="nickname">${displayNickname(item, seen.get(item + tier)!)}</strong><small>${t(tier)}</small></div>`
        })
        .join('')
      const lines = [...lessons[item]]
      if (item === 'box' || item === 'carton')
        lines.push(
          item === 'box'
            ? 'In Classic, the item flattens automatically when you tap it.'
            : 'In Classic, the item flattens automatically when you rinse it.',
        )
      if (known || active) row(title, lines, cards, active)
      else
        entries.insertAdjacentHTML(
          'beforeend',
          `<section><b>#${String(index + 1).padStart(2, '0')} · ${t('Undiscovered')}</b><div class="stamps">${cards}</div></section>`,
        )
    })
    entries.insertAdjacentHTML(
      'beforeend',
      `<h3>${t('District 13')}</h3><p>${t('Find these three special items in the lab.')}</p>`,
    )
    laboratory.forEach(([name, ...steps], i) => {
      if (seen.has('lab' + name))
        row(name, steps, `<div class="lab">${['☢', '⚗', '☣'][i]} ${t('Special')}</div>`, current === 'lab' + name)
      else entries.insertAdjacentHTML('beforeend', `<section>？ · ${t('Undiscovered')}</section>`)
    })
  }
  return {
    dialog,
    get equipped() { return equipped },
    get ownedPerks() { return [...seen.keys()].filter(isCollectible) },
    equip(id: Collectible) {
      if (!seen.has(id)) return false
      equipped = id
      saveCabinet()
      return true
    },
    collect(level: number, design: Design, lab: boolean) {
      const id = lab ? 'lab' + laboratory[level][0] : levels[level].item + design.tier
      const added = bank(id)
      if (added && current === (lab ? id : levels[level].item)) {
        name = displayNickname(levels[level].item, seen.get(id)!)
        fresh = false
      }
      return added
    },
    clear(shift: Shift) {
      const id = pinned
      if (!id) return ''
      const count = nextHuntMark(marks[id] ?? 0, id, shift)
      if (count === (marks[id] ?? 0)) return ''
      if (count === 3) {
        bank(id)
        delete marks[id]
        saveCabinet()
        return t('{name} collected!', { name: t(collectibles[id].name) })
      }
      marks[id] = count
      saveCabinet()
      return t('{name} hunt · {count}/3 clears', { name: t(collectibles[id].name), count })
    },
    visit(level: number, design: Design, lab: boolean, occupied: boolean) {
      current = occupied ? (lab ? 'lab' + laboratory[level][0] : levels[level].item) : ''
      tier = occupied && !lab ? design.tier : undefined
      if (!current) return
      const id = current + (tier ?? '')
      fresh = !seen.has(id)
      name = fresh ? t(levels[level].title) : displayNickname(levels[level].item, seen.get(id)!)
    },
    badge(useNickname: boolean) {
      const level = root.querySelector<HTMLElement>('#level')!
      if (!tier) return
      const mark = document.createElement('span')
      mark.className = 'rarity ' + tier
      mark.textContent = (fresh ? '★ ' : '') + t(tier)
      if (useNickname && root.dataset.district === 'arcade' && root.classList.contains('arcade-mode')) {
        level.title = level.textContent ?? ''
        level.textContent = name
      } else mark.title = name
      level.append(' ', mark)
    },
    updateCount() {
      root.querySelector('#guide')!.textContent = t('Inventory & guide') + ' · ' + seen.size + '/' + total
    },
    open() {
      render()
      dialog.querySelector('#count')!.textContent = t('{count} / {total} discovered', { count: seen.size, total })
      const bar = dialog.querySelector('progress')!
      bar.max = total
      bar.value = seen.size
      dialog.showModal()
      dialog.querySelector('.pages')!.scrollTop = 0
    },
  }
}
