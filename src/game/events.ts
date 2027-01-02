import { t } from '../localization/i18n.ts'
import { levels } from './sorting.ts'
import type { Stage } from '../campaign/journey.ts'
import type { Shift } from './shift.ts'

type Rain = {
  kind: 'rain'
  paper: number
  protected: boolean
  arrived: number
  stack?: number[]
  covered?: number[]
}

export type CampaignEvent =
  | Rain
  | { kind: 'truck'; item: number; name: string; cleared: boolean }
  | { kind: 'outage'; startsAt?: number; endsAt?: number }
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
    case 'rain': {
      const onBelt = rainOnBelt(s, event)
      const unprotected = onBelt.filter((id) => !isCovered(event, id))
      const age = s.elapsed - event.arrived
      if (!onBelt.length || age >= dryAt) return
      const label = event.stack ? t('{count} uncovered', { count: unprotected.length }) : t('Cover the newspaper')
      const autoCover = s.cabinet?.equipped === 'newsRare' && !s.cabinet.used
      return {
        kind: event.kind,
        title: t('Rain'),
        detail: !unprotected.length
          ? t('Newspaper covered.')
          : age < rainDeadline
            ? (autoCover ? t('Evening Edition will cover the stack') : label + ' · ' + t('{seconds}s', { seconds: rainDeadline - age }))
            : t('Wet newspaper dries in {seconds}s.', { seconds: dryAt - age }),
        action: canProtect(s) && !autoCover ? t('Protect newspaper') : undefined,
      }
    }
    case 'truck':
      return {
        kind: event.kind,
        title: t('Collection truck'),
        detail: event.cleared
          ? t('{item} collected · +3 on win', { item: t(event.name) })
          : s.elapsed > truckDeadline
            ? t('The truck has left.')
            : t('Clear the first {item} · {seconds}s · +3 on win', {
                item: t(event.name).toLowerCase(),
                seconds: Math.max(0, truckDeadline - s.elapsed),
              }),
      }
    case 'outage':
      if (pressOffline(s))
        return {
          kind: event.kind,
          title: t('Power outage'),
          detail: canHandPress(s)
            ? t('Rich Milk will flatten the next prepared parcel')
            : t('Press online in {seconds}s.', { seconds: (event.endsAt ?? outageEnd) - s.elapsed }),
        }
      if (s.elapsed < (event.startsAt ?? outageStart))
        return {
          kind: event.kind,
          title: t('Power outage'),
          detail: t('Press goes offline in {seconds}s.', { seconds: (event.startsAt ?? outageStart) - s.elapsed }),
        }
      break
    case 'water':
      return {
        kind: event.kind,
        title: t('Water shortage'),
        detail: event.charges
          ? t('{charges}/{capacity} rinses available', { charges: event.charges, capacity: waterCapacity })
          : hasSpareRinse(s) ? t('Matcha reserve ready · tap the sink') : t('Water refills in {seconds}s.', { seconds: event.refillAt - s.elapsed }),
      }
    case 'festival':
      return { kind: event.kind, title: t('Festival rush'), detail: t('Paired deliveries · Win for double coins.') }
  }
}

function rainOnBelt(s: Shift, event: Rain) {
  const targets = event.stack ?? [event.paper]
  return s.queue.filter(({ id }) => targets.includes(id)).map(({ id }) => id)
}

function isCovered(event: Rain, id: number) {
  return event.protected || !!event.covered?.includes(id)
}

export function canProtect(s: Shift) {
  const event = s.event
  return event?.kind === 'rain' && s.elapsed - event.arrived < rainDeadline &&
    rainOnBelt(s, event).some((id) => !isCovered(event, id))
}

export function protectNewspaper(s: Shift, event: Rain): Shift {
  const uncovered = rainOnBelt(s, event).filter((id) => !isCovered(event, id))
  return {
    ...s,
    event: event.stack
      ? { ...event, covered: [...(event.covered ?? []), uncovered[0]] }
      : { ...event, protected: true },
  }
}

export function wetPaper(s: Shift, id: number) {
  const event = s.event
  return event?.kind === 'rain' && (event.stack ?? [event.paper]).includes(id) && !isCovered(event, id) &&
    s.elapsed - event.arrived >= rainDeadline && s.elapsed - event.arrived < dryAt
}

export function hasSpareRinse(s: Shift) {
  return s.cabinet?.equipped === 'bottleLegendary' && !s.cabinet.used
}

export function canHandPress(s: Shift) {
  return s.cabinet?.equipped === 'cartonLegendary' && !s.cabinet.used
}

export function pressOffline(s: Shift) {
  return s.event?.kind === 'outage' && s.elapsed >= (s.event.startsAt ?? outageStart) && s.elapsed < (s.event.endsAt ?? outageEnd)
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
