import type { Destination, Piece } from './game'

interface InputCallbacks {
  select(piece: Piece): void
  drop(destination: Destination): void
  drag(piece: Piece, destination: Destination): void
  missed(): void
  blocked(): boolean
}

export function wireInput(root: HTMLElement, actions: InputCallbacks) {
  let gesture: { pointer: number; x: number; y: number; ghost?: HTMLElement } | undefined
  let suppressClick = false
  const destinationAt = (element: Element | null) => {
    const target = element?.closest<HTMLElement>('[data-target]')
    return (target?.dataset.target ?? (element?.closest('.station .drain') ? 'drain' : undefined)) as
      Destination | undefined
  }
  root.addEventListener('click', (event) => {
    const destination = destinationAt(event.target as Element)
    if (destination) actions.drop(destination)
  })
  for (const button of Array.from(root.querySelectorAll<HTMLButtonElement>('[data-piece]'))) {
    const piece = button.dataset.piece as Piece
    button.addEventListener('click', () => {
      if (!suppressClick) actions.select(piece)
    })
    button.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || actions.blocked() || gesture) return
      gesture = { pointer: event.pointerId, x: event.clientX, y: event.clientY }
      button.setPointerCapture(event.pointerId)
    })
    button.addEventListener('pointermove', (event) => {
      if (!gesture || gesture.pointer !== event.pointerId) return
      if (!gesture.ghost && Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) < 8) return
      if (!gesture.ghost) {
        gesture.ghost = document.createElement('span')
        gesture.ghost.className = 'flight drag-ghost ' + piece
        gesture.ghost.setAttribute('aria-hidden', 'true')
        root.append(gesture.ghost)
      }
      gesture.ghost.style.left = event.clientX + 'px'
      gesture.ghost.style.top = event.clientY + 'px'
    })
    const cancel = (event: PointerEvent) => {
      if (gesture?.pointer !== event.pointerId) return
      gesture.ghost?.remove()
      gesture = undefined
    }
    button.addEventListener('pointercancel', cancel)
    button.addEventListener('lostpointercapture', cancel)
    button.addEventListener('pointerup', (event) => {
      if (!gesture || gesture.pointer !== event.pointerId) return
      const dragged = gesture.ghost
      gesture = undefined
      if (!dragged) return
      dragged.remove()
      suppressClick = true
      setTimeout(() => {
        suppressClick = false
      }, 0)
      const destination = destinationAt(document.elementFromPoint(event.clientX, event.clientY))
      if (destination) actions.drag(piece, destination)
      else actions.missed()
    })
  }
}
