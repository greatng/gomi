import { t } from '../localization/i18n'
import { cleanliness } from '../game/cleanliness'
import './cleanliness.css'
import type { Shift } from '../game/shift'
import { everyday, levels, suggested, type Destination, type Piece, type State } from '../game/sorting'
import { reducedMotion } from '../render/scene'

const detachedNames: Partial<Record<Piece, string>> = {
  box: 'Flatten the box',
  jarLid: 'Unscrew the lid',
  stopper: 'Remove the metal cap',
  cap: 'Twist off the cap',
  label: 'Peel off the label',
  lid: 'Lift off the lid',
  rice: 'Remove the leftover rice',
}

export function createUI(root: HTMLElement) {
  const washBadge = root.querySelector<HTMLElement>('#wash-status')!
  const feedback = root.querySelector<HTMLElement>('#feedback')!
  const stamp = root.querySelector<HTMLElement>('#completion-stamp')!
  const next = root.querySelector<HTMLButtonElement>('#next')!
  const replay = root.querySelector<HTMLButtonElement>('#replay')!
  const stationDrain = root.querySelector<HTMLElement>('.station .drain')!
  const sinkDrain = stationDrain.querySelector<SVGEllipseElement>('[data-sink-drain]')!
  function sinkPoint() {
    const rect = sinkDrain.getBoundingClientRect()
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
  }
  const hud = {
    level: root.querySelector<HTMLElement>('#level')!,
    score: root.querySelector<HTMLElement>('#score')!,
    combo: root.querySelector<HTMLElement>('#combo')!,
    best: root.querySelector<HTMLElement>('#best')!,
  }
  const pieces = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-piece]'))
  const bins = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-target]'))
  const hits = root.querySelector<HTMLElement>('.piece-hits')!
  const partControls = root.querySelector<HTMLElement>('.pieces')!
  const partHit = new Map(pieces.map((button) => {
    const hit = document.createElement('span')
    const piece = button.dataset.piece as Piece
    hit.className = 'piece-hit'
    hit.dataset.partHit = piece
    hit.hidden = true
    hits.append(hit)
    return [piece, hit] as const
  }))
  const binControl = (bin: Destination) => bins.find((button) => button.dataset.target === bin)!

  const stream = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  stream.classList.add('liquid-stream')
  stream.setAttribute('aria-hidden', 'true')
  const streamPath = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  const highlight = streamPath.cloneNode() as SVGPathElement
  const ripple = document.createElementNS(stream.namespaceURI!, 'ellipse')
  streamPath.classList.add('tea-body')
  highlight.classList.add('tea-highlight')
  ripple.classList.add('tea-ripple')
  stream.append(streamPath, highlight, ripple)
  root.append(stream)

  return {
    next,
    replay,
    update(state: State, shift: Shift | null) {
      const washing = shift?.sink && shift.sink.slot === shift.active
      hits.inert = !!washing
      partControls.inert = !!washing
      const empty = !!shift && !shift.benches[shift.active]
      const level = levels[state.level]
      partControls.style.setProperty('--part-count', String(level.pieces.length))
      root.dataset.item = level.item
      const remaining = shift?.sink && shift.sink.slot === shift.active ? shift.sink.remaining : 0
      const wash = empty ? undefined : cleanliness(state, remaining, root.dataset.district === 'lab')
      washBadge.hidden = !wash
      if (wash) {
        washBadge.dataset.wash = wash.kind
        const text = wash.icon + ' ' + t(wash.text) + (remaining ? ' ' + t('{seconds}s', { seconds: remaining }) : '')
        if (washBadge.textContent !== text) washBadge.textContent = text
      }
      const recommendation = suggested(state)
      const final = state.level === everyday.length - 1
      hud.level.textContent = shift
        ? empty
          ? t('Empty bench')
          : t(level.title)
        : `${state.level + 1}/${everyday.length} · ${t(level.title)}`
      hud.score.textContent = String(state.score)
      hud.combo.textContent = String(state.combo)
      hud.best.textContent = String(state.best)
      for (const button of pieces) {
        const piece = button.dataset.piece as Piece
        const slot = level.pieces.indexOf(piece)
        button.hidden = empty || slot < 0 || state.sorted.includes(piece)
        if (!button.hidden) button.style.gridColumn = String(slot + 1)
        const hit = partHit.get(piece)!
        hit.hidden = button.hidden
        hit.dataset.selected = String(piece === state.selected)
        if (wash?.part === piece) button.dataset.wash = wash.kind
        else delete button.dataset.wash
        const loose = state.loose.includes(piece)
        button.dataset.loose = String(loose)
        button.setAttribute('aria-pressed', String(piece === state.selected))
        button.setAttribute(
          'aria-label',
          !loose && detachedNames[piece]
            ? t(detachedNames[piece])
            : t('Select {piece}', { piece: t(piece === 'jarLid' ? 'lid' : piece === 'issho' ? '1.8 L bottle' : piece) }),
        )
      }
      for (const button of bins) {
        const bin = button.dataset.target as Destination
        const index = level.bins.indexOf(bin)
        button.hidden = empty || index === -1
        button.style.order = String(index)
        button.classList.toggle('suggested', bin === recommendation)
      }
      stationDrain.classList.toggle('suggested', recommendation === 'drain')
      stamp.hidden = !state.complete
      next.hidden = !!shift || !state.complete || final
      replay.hidden = shift ? true : !state.complete
      replay.textContent = t(shift ? 'New shift' : final ? 'Play again' : 'Replay item')
    },
    tell(message: string, tone = 'normal') {
      feedback.textContent = t(message)
      feedback.dataset.tone = tone
    },
    position(piece: Piece, point: { x: number; y: number }) {
      const hit = partHit.get(piece)!
      const rect = root.getBoundingClientRect()
      hit.style.left = point.x - rect.x + 'px'
      hit.style.top = point.y - rect.y + 'px'
    },
    shake(target: Destination) {
      binControl(target).animate(
        [
          { transform: 'translateX(0)' },
          { transform: 'translateX(-4px)' },
          { transform: 'translateX(4px)' },
          { transform: 'translateX(0)' },
        ],
        reducedMotion.matches ? 0 : 220,
      )
    },
    sinkPoint,
    flow(effect: 'pour' | 'rinse', opening: { x: number; y: number } | undefined, progress: number) {
      if (effect === 'rinse') {
        if (progress > 0 && progress < 1) stationDrain.dataset.water = 'rinse'
        else delete stationDrain.dataset.water
        return
      }
      if (!opening || progress <= 0.25 || progress >= 0.75) {
        delete stream.dataset.water
        return
      }
      const rootRect = root.getBoundingClientRect()
      const end = sinkPoint()
      const x = opening.x - rootRect.x
      const y = opening.y - rootRect.y
      const endX = end.x - rootRect.x
      const endY = end.y - rootRect.y
      const thickness = Math.min(1, (progress - 0.25) / 0.05, (0.75 - progress) / 0.1)
      const path = `M ${x} ${y} Q ${x + (endX - x) * 0.76} ${y + 7} ${endX} ${endY}`
      stream.dataset.water = 'tea'
      stream.style.setProperty('--pour-width', 2 + 5 * thickness + 'px')
      streamPath.setAttribute('d', path)
      highlight.setAttribute('d', path)
      ripple.setAttribute('cx', String(endX))
      ripple.setAttribute('cy', String(endY))
      ripple.setAttribute('rx', String(6 + thickness * 6))
      ripple.setAttribute('ry', String(2 + 2 * thickness))
    },
    flyTo(piece: Piece, target: Destination) {
      const source = partHit.get(piece)!.getBoundingClientRect()
      const end = binControl(target).querySelector('.mouth')!.getBoundingClientRect()
      const origin = root.getBoundingClientRect()
      const token = document.createElement('span')
      token.className = 'flight ' + piece
      token.setAttribute('aria-hidden', 'true')
      token.style.left = source.x + source.width / 2 - origin.x + 'px'
      token.style.top = source.y + source.height / 2 - origin.y + 'px'
      root.append(token)
      const x = end.x + end.width / 2 - source.x - source.width / 2
      const y = end.y + end.height / 2 - source.y - source.height / 2
      void token
        .animate(
          [
            { transform: 'translate(-50%,-50%)' },
            { transform: `translate(calc(-50% + ${x / 2}px), calc(-50% + ${y / 2 - 24}px)) rotate(24deg)` },
            {
              transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) rotate(62deg) scale(.15)`,
              opacity: 0,
            },
          ],
          { duration: reducedMotion.matches ? 0 : 430, easing: 'ease-in' },
        )
        .finished.then(() => token.remove())
    },
    focusFirst() {
      pieces.find((button) => !button.hidden)?.focus()
    },
  }
}
