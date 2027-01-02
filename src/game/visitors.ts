import { t } from '../localization/i18n.ts'
import { levels, type Item } from './sorting.ts'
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

const foodRoutes = new Set([17, 19, 20, 23, 26, 29])
const foodItems = new Set<Item>(['bento', 'onigiri', 'ice', 'yogurt', 'pudding'])

function targetsFood(s: Shift) {
  return !!s.stage && foodRoutes.has(s.stage.index) && !s.legacyEvents
}

export function foodTarget(s: Shift): string | undefined {
  if (s.visitor?.kind !== 'crow' || !targetsFood(s)) return
  const target = s.queue.find((item) => item.id === s.visitor?.id)
  return target && levels[target.level].title
}

// Later food routes target the first food parcel in each group of five deliveries.
// Parcel zero starts on the workbench. Visitors only interact with parcels on the belt.
export function encounter(s: Shift): Encounter | undefined {
  const stage = s.stage
  if (!stage || s.status === 'won' || s.status === 'lost') return
  const kind = guest(stage.index)
  if (!kind) return
  const active = s.queue.find((item) => item.id === s.visitor?.id)
  if (s.visitor && active && !s.clearedGuests?.includes(active.id)) return s.visitor
  const food = kind === 'crow' && targetsFood(s)
  const target = s.queue.find((item) => {
    if (s.clearedGuests?.includes(item.id)) return false
    if (!food) return item.id % 5 === 1
    const start = item.id - (item.id % 5)
    const order = stage.orders
      .slice(Math.max(1, start), start + 5)
      .find((delivery) => foodItems.has(levels[delivery.level].item))
    return order?.id === item.id
  })
  if (!target) return
  return { kind, id: target.id, arrived: s.elapsed }
}

export function visitPhase(s: Shift) {
  const v = s.visitor
  if (!v) return
  if (v.kind === 'tanuki')
    return { action: t('Reveal'), label: t('Reveal Tanuki’s hidden delivery'), locked: false }
  const food = foodTarget(s)
  const age = s.elapsed - v.arrived
  if (age < 6)
    return {
      action: t('Shoo {seconds}', { seconds: 6 - age }),
      label: food
        ? t('Shoo Karasu away from {food}, {seconds} seconds left', { food: t(food), seconds: 6 - age })
        : t('Shoo Karasu, {seconds} seconds left', { seconds: 6 - age }),
      locked: false,
    }
  return {
    action: t('Back {seconds}', { seconds: 9 - age }),
    label: t('Karasu returns {food} in {seconds} seconds', { food: t(food ?? 'the delivery'), seconds: 9 - age }),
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
