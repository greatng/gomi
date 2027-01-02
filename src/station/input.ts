import type { Destination, Piece } from '../game/sorting'

interface InputCallbacks {
  select(piece: Piece): void
  drop(destination: Destination): void
  drag(piece: Piece, destination: Destination): void
  missed(): void
  blocked(): boolean
}

function distance(rect: DOMRect, x: number, y: number) {
  return Math.hypot(Math.max(rect.left - x, 0, x - rect.right), Math.max(rect.top - y, 0, y - rect.bottom))
}

export function wireInput(root: HTMLElement, actions: InputCallbacks) {
  const pieces = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-piece]'))
  const hits = Array.from(root.querySelectorAll<HTMLElement>('[data-part-hit]'))
  const bins = Array.from(root.querySelectorAll<HTMLElement>('[data-target]'))
  const sink = root.querySelector<HTMLElement>('.station .drain')!
  const drain = root.querySelector<HTMLElement>('#drain-target')!
  let gesture: { pointer: number; x: number; y: number; piece: Piece; ghost?: HTMLElement } | undefined
  let highlighted: HTMLElement | undefined

  function highlight(target?: HTMLElement) {
    if (highlighted === target) return
    highlighted?.classList.remove('drop-hover')
    target?.classList.add('drop-hover')
    drain.classList.toggle('drop-hover', target === sink || target === drain)
    sink.classList.toggle('drop-hover', target === sink || target === drain)
    highlighted = target
  }

  function dropZone(event: PointerEvent) {
    let nearest: HTMLElement | undefined
    let best = event.pointerType === 'mouse' ? 32 : 44
    for (const target of [...bins, sink]) {
      if (target.hidden || !target.offsetWidth || (target === sink && drain.hidden)) continue
      const d = distance(target.getBoundingClientRect(), event.clientX, event.clientY)
      if (d < best) {
        nearest = target
        best = d
      }
    }
    return nearest
  }

  // Physical parts can sit close together. Use the nearest visible anchor.
  function nearestPart(event: PointerEvent, hit: HTMLElement) {
    let best = Infinity
    for (const candidate of hits) {
      if (candidate.hidden) continue
      const rect = candidate.getBoundingClientRect()
      const d = Math.hypot(event.clientX - rect.x - rect.width / 2, event.clientY - rect.y - rect.height / 2)
      if (d < best) {
        hit = candidate
        best = d
      }
    }
    return hit.dataset.partHit as Piece
  }

  root.addEventListener('click', (event) => {
    const el = event.target as Element
    const target = el.closest<HTMLElement>('[data-target]')
    if (target) actions.drop(target.dataset.target as Destination)
    else if (el.closest('.station .drain') && !drain.hidden) actions.drop('drain')
  })

  // Pointer taps resolve on release. Keyboard and assistive clicks have zero detail.
  for (const button of pieces) {
    button.addEventListener('click', (event) => {
      if (event.detail === 0 && !actions.blocked()) actions.select(button.dataset.piece as Piece)
    })
  }
  for (const handle of [...pieces, ...hits]) {
    handle.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || actions.blocked() || gesture) return
      gesture = {
        pointer: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        piece: (handle.dataset.piece ?? nearestPart(event, handle)) as Piece,
      }
      handle.setPointerCapture(event.pointerId)
    })
    handle.addEventListener('pointermove', (event) => {
      if (!gesture || gesture.pointer !== event.pointerId) return
      if (!gesture.ghost && Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) < 12) return
      if (!gesture.ghost) {
        gesture.ghost = document.createElement('span')
        gesture.ghost.className = 'flight drag-ghost ' + gesture.piece
        gesture.ghost.setAttribute('aria-hidden', 'true')
        root.append(gesture.ghost)
      }
      highlight(dropZone(event))
      gesture.ghost.style.left = event.clientX + 'px'
      gesture.ghost.style.top = event.clientY + 'px'
    })
    function cancel(event: PointerEvent) {
      if (gesture?.pointer !== event.pointerId) return
      gesture.ghost?.remove()
      highlight()
      gesture = undefined
    }
    handle.addEventListener('pointercancel', cancel)
    handle.addEventListener('lostpointercapture', cancel)
    handle.addEventListener('pointerup', (event) => {
      if (!gesture || gesture.pointer !== event.pointerId) return
      const { piece, ghost, x, y } = gesture
      cancel(event)
      if (!ghost && Math.hypot(event.clientX - x, event.clientY - y) < 12) return actions.select(piece)
      const zone = dropZone(event)
      if (zone) actions.drag(piece, zone === sink ? 'drain' : (zone.dataset.target as Destination))
      else actions.missed()
    })
  }
}
