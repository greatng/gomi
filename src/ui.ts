import { cleanliness } from './cleanliness'
import './cleanliness.css'
import type { Shift } from './shift'
import { everyday, levels, suggested, type Destination, type Piece, type State } from './game'
import { reducedMotion } from './scene'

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
  const hud = {
    level: root.querySelector<HTMLElement>('#level')!,
    score: root.querySelector<HTMLElement>('#score')!,
    combo: root.querySelector<HTMLElement>('#combo')!,
    best: root.querySelector<HTMLElement>('#best')!,
  }
  const pieces = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-piece]'))
  const bins = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-target]'))
  const pieceControl = (piece: Piece) => pieces.find((button) => button.dataset.piece === piece)!
  const binControl = (bin: Destination) => bins.find((button) => button.dataset.target === bin)!

  const stream = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  stream.classList.add('liquid-stream')
  stream.setAttribute('aria-hidden', 'true')
  const streamPath = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  stream.append(streamPath)
  root.append(stream)

  return {
    next,
    replay,
    update(state: State, shift: Shift | null) {
      const empty = !!shift && !shift.benches[shift.active]
      const level = levels[state.level]
      root.dataset.item = level.item
      const remaining = shift?.sink && shift.sink.slot === shift.active ? shift.sink.remaining : 0
      const wash = empty ? undefined : cleanliness(state, remaining, root.dataset.district === 'lab')
      washBadge.hidden = !wash
      if (wash) {
        washBadge.dataset.wash = wash.kind
        const text = wash.icon + ' ' + wash.text + (remaining ? ' ' + remaining + 's' : '')
        if (washBadge.textContent !== text) washBadge.textContent = text
      }
      const recommendation = suggested(state)
      const final = state.level === everyday.length - 1
      hud.level.textContent = shift
        ? empty
          ? 'Empty bench'
          : level.title
        : `${state.level + 1}/${everyday.length} · ${level.title}`
      hud.score.textContent = String(state.score)
      hud.combo.textContent = String(state.combo)
      hud.best.textContent = String(state.best)
      for (const button of pieces) {
        const piece = button.dataset.piece as Piece
        button.hidden = empty || !level.pieces.includes(piece) || state.sorted.includes(piece)
        if (wash?.part === piece) button.dataset.wash = wash.kind
        else delete button.dataset.wash
        const loose = state.loose.includes(piece)
        button.dataset.loose = String(loose)
        button.setAttribute('aria-pressed', String(piece === state.selected))
        button.setAttribute(
          'aria-label',
          (!loose && detachedNames[piece]) ||
            'Select ' + (piece === 'jarLid' ? 'lid' : piece === 'issho' ? '1.8 L bottle' : piece),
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
      replay.textContent = shift ? 'New shift' : final ? 'Play again' : 'Replay item'
    },
    tell(message: string, tone = 'normal') {
      feedback.textContent = message
      feedback.dataset.tone = tone
    },
    position(piece: Piece, point: { x: number; y: number }) {
      const button = pieceControl(piece)
      const rect = root.getBoundingClientRect()
      const halfWidth = Math.max(24, button.offsetWidth / 2)
      button.style.left = Math.min(rect.width - halfWidth, Math.max(halfWidth, point.x - rect.x)) + 'px'
      button.style.top = point.y - rect.y + 'px'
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
    flow(effect: 'pour' | 'rinse', opening: { x: number; y: number }, progress: number) {
      const rootRect = root.getBoundingClientRect()
      const drain = stationDrain.getBoundingClientRect()
      const endX = drain.x + drain.width / 2 - rootRect.x
      const endY = drain.y + drain.height * (95 / 140) - rootRect.y
      const x = opening.x - rootRect.x
      const y = opening.y - rootRect.y
      const visible = progress > 0 && progress < 1
      if (visible) {
        stationDrain.dataset.water = effect === 'pour' ? 'tea' : 'rinse'
        if (effect === 'rinse') return
        stream.dataset.water = stationDrain.dataset.water
        stream.style.opacity = String(Math.max(0, (Math.sin(Math.PI * progress) - 0.66) * 3))
        streamPath.setAttribute('d', `M ${x} ${y} Q ${endX} ${y + 12} ${endX} ${endY}`)
      } else {
        delete stream.dataset.water
        delete stationDrain.dataset.water
      }
    },
    flyTo(piece: Piece, target: Destination) {
      const source = pieceControl(piece).getBoundingClientRect()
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
