import type { Shift } from './shift.ts'

export type Visitor = 'crow' | 'tanuki'
export interface Encounter {
  kind: Visitor
  id: number
  arrived: number
}
export function guest(index: number): Visitor | undefined {
  if ([3, 4, 5, 7, 9, 13, 17, 19, 20, 23, 24, 26, 29, 33].includes(index)) return 'crow'
  if ([6, 8, 11, 14, 15, 16, 18, 21, 22, 25, 27, 28, 31, 32, 34].includes(index)) return 'tanuki'
}

// Target the second parcel, then another every five deliveries on later routes.
// Keep the original delivery on the belt so capacity, order and IDs never change.
export function encounter(s: Shift): Encounter | undefined {
  if (!s.stage || s.status === 'won' || s.status === 'lost') return
  const kind = guest(s.stage.index)
  if (!kind) return
  const target = s.queue.find((item) => item.id % 5 === 1 && !s.clearedGuests?.includes(item.id))
  if (!target) return
  if (s.visitor?.id === target.id) return s.visitor
  return { kind, id: target.id, arrived: s.elapsed }
}

export function visitPhase(s: Shift) {
  const v = s.visitor
  if (!v) return
  if (v.kind === 'tanuki')
    return { action: 'Reveal', label: 'Reveal Tanuki’s hidden delivery', locked: false }
  const age = s.elapsed - v.arrived
  if (age < 6)
    return {
      action: 'Shoo ' + (6 - age),
      label: 'Shoo Karasu, ' + (6 - age) + ' seconds left',
      locked: false,
    }
  return {
    action: 'Back ' + (9 - age),
    label: 'Karasu returns the delivery in ' + (9 - age) + ' seconds',
    locked: true,
  }
}

export function updateVisitors(s: Shift) {
  s.visitor = encounter(s)
  if (s.visitor?.kind === 'crow' && s.elapsed - s.visitor.arrived >= 9) {
    s.clearedGuests = [...(s.clearedGuests ?? []), s.visitor.id]
    s.visitor = encounter(s)
  }
}
