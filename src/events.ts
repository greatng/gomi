import { levels } from './game.ts'
import type { Stage } from './journey.ts'
import type { Shift } from './shift.ts'

export type CampaignEvent =
  | { kind: 'rain'; paper: number; protected: boolean; arrived: number }
  | { kind: 'truck'; item: number; name: string; cleared: boolean }
  | { kind: 'outage' }
  | { kind: 'water'; charges: number; refillAt: number }
  | { kind: 'festival' }

const rainDeadline = 4
const dryAt = 8
const truckDeadline = 16
const outageStart = 3
const outageEnd = 10
const waterCapacity = 2
const refillSeconds = 6

export function routeEvent(stage: Stage): CampaignEvent | undefined {
  switch (stage.index) {
    case 10: {
      const paper = stage.orders.slice(1).find((order) => levels[order.level].item === 'news')
      return paper && { kind: 'rain', paper: paper.id, protected: false, arrived: 0 }
    }
    case 11:
    case 20:
      return {
        kind: 'truck',
        item: stage.orders[0].id,
        name: levels[stage.orders[0].level].title,
        cleared: false,
      }
    case 12:
    case 31:
      return { kind: 'outage' }
    case 16:
    case 22:
      return { kind: 'water', charges: waterCapacity, refillAt: 0 }
    case 26:
    case 29:
      return { kind: 'festival' }
  }
}

// A fresh run can change the surprise. Retries and checkpoint replays keep it.
export function surprise(s: Shift): CampaignEvent | undefined {
  if (!s.stage || s.legacyEvents || s.event || ![13, 14, 23].includes(s.stage.index)) return
  const incoming = s.stage.orders[s.cursor]
  if (!incoming || levels[incoming.level].item !== 'news') return
  return s.seed % 2 === 0
    ? { kind: 'rain', paper: incoming.id, protected: false, arrived: s.elapsed }
    : { kind: 'water', charges: waterCapacity, refillAt: 0 }
}

export function forecast(index: number) {
  switch (index) {
    case 10:
      return 'Rain · Cover the newspaper on the belt before it gets wet.'
    case 11:
      return 'Collection truck · Clear the first milk carton within 16s for 3 extra coins on a win.'
    case 20:
      return 'Collection truck · Clear the first soda can within 16s for 3 extra coins on a win.'
    case 12:
    case 31:
      return 'Power outage · The press goes offline at 3s and recovers at 10s.'
    case 16:
    case 22:
      return 'Water shortage · Two rinses per refill.'
    case 26:
    case 29:
      return 'Festival rush · Paired arrivals and double win coins.'
  }
}

export function eventView(
  s: Shift,
): { kind: CampaignEvent['kind']; title: string; detail: string; action?: string } | undefined {
  const event = s.event
  if (!event || s.status === 'won' || s.status === 'lost') return
  switch (event.kind) {
    case 'rain':
      if (!s.queue.some(({ id }) => id === event.paper) || s.elapsed - event.arrived >= dryAt) return
      return {
        kind: event.kind,
        title: 'Rain',
        detail: event.protected
          ? 'Newspaper covered.'
          : s.elapsed - event.arrived < rainDeadline
            ? 'Cover the newspaper · ' + (rainDeadline + event.arrived - s.elapsed) + 's'
            : 'Wet newspaper dries in ' + (dryAt + event.arrived - s.elapsed) + 's.',
        action: canProtect(s) ? 'Protect newspaper' : undefined,
      }
    case 'truck':
      return {
        kind: event.kind,
        title: 'Collection truck',
        detail: event.cleared
          ? event.name + ' collected · +3 on win'
          : s.elapsed > truckDeadline
            ? 'The truck has left.'
            : 'Clear the first ' +
              event.name.toLowerCase() +
              ' · ' +
              Math.max(0, truckDeadline - s.elapsed) +
              's · +3 on win',
      }
    case 'outage':
      if (pressOffline(s))
        return {
          kind: event.kind,
          title: 'Power outage',
          detail: 'Press online in ' + (outageEnd - s.elapsed) + 's.',
        }
      if (s.elapsed < outageStart)
        return {
          kind: event.kind,
          title: 'Power outage',
          detail: 'Press goes offline in ' + (outageStart - s.elapsed) + 's.',
        }
      break
    case 'water':
      return {
        kind: event.kind,
        title: 'Water shortage',
        detail: event.charges
          ? event.charges + '/' + waterCapacity + ' rinses available'
          : 'Water refills in ' + (event.refillAt - s.elapsed) + 's.',
      }
    case 'festival':
      return { kind: event.kind, title: 'Festival rush', detail: 'Paired deliveries · Win for double coins.' }
  }
}

export function canProtect(s: Shift) {
  const event = s.event
  return (
    event?.kind === 'rain' &&
    !event.protected &&
    s.elapsed - event.arrived < rainDeadline &&
    s.queue.some(({ id }) => id === event.paper)
  )
}

export function wetPaper(s: Shift, id: number) {
  const event = s.event
  return (
    event?.kind === 'rain' &&
    id === event.paper &&
    !event.protected &&
    s.elapsed - event.arrived >= rainDeadline &&
    s.elapsed - event.arrived < dryAt
  )
}

export function pressOffline(s: Shift) {
  return s.event?.kind === 'outage' && s.elapsed >= outageStart && s.elapsed < outageEnd
}

export function rinseSupply(s: Shift) {
  if (s.event?.kind !== 'water') return s.event
  const charges = s.event.charges - 1
  return { ...s.event, charges, refillAt: charges === 0 ? s.elapsed + refillSeconds : 0 }
}

export function refillWater(s: Shift) {
  if (s.event?.kind !== 'water' || s.event.charges || s.elapsed < s.event.refillAt) return s.event
  return { ...s.event, charges: waterCapacity, refillAt: 0 }
}

export function collectTruck(s: Shift, id: number) {
  if (s.event?.kind !== 'truck' || s.event.cleared || id !== s.event.item || s.elapsed > truckDeadline)
    return s.event
  return { ...s.event, cleared: true }
}

export function truckBonus(s: Shift) {
  return s.event?.kind === 'truck' && s.event.cleared ? 3 : 0
}
