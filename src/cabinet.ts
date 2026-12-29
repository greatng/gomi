import { initial, levels, type Item } from './game.ts'
import { arrivalTimes } from './arcade-clock.ts'
import type { Collectible } from './collectibles.ts'
import { initialDeliveryCount, reduceShift, startShift, type Command, type Shift, type Transition } from './shift.ts'

export const scenarios = {
  standard: { title: 'Lunch rush', detail: 'Standard deliveries with one Karasu visit.' },
  rain: { title: 'Sudden downpour', detail: 'Cover the two newspapers before they get wet.' },
  water: { title: 'Water shortage', detail: 'The tank holds two rinses before it refills.' },
  outage: { title: 'Power outage', detail: 'The press is offline for the first 12 seconds.' },
} as const

export type CabinetScenario = keyof typeof scenarios

export interface CabinetLoadout {
  scenario: CabinetScenario
  delayId?: number
  equipped: Collectible
  used: boolean
  crowSeen: boolean
}

export function cabinetShift(seed: number, equipped: Collectible, best = 0, scenario: CabinetScenario = 'standard'): Shift {
  const shift: Shift = { ...startShift(seed, best), cabinet: { equipped, scenario, used: false, crowSeen: false } }
  const level = (item: Item) => levels.findIndex((entry) => entry.item === item)
  const parcel = (id: number, item: Item) => ({ id, level: level(item), condition: 'standard' as const })
  if (scenario === 'rain') {
    shift.queue = [parcel(1, 'news'), parcel(2, 'news'), ...shift.queue.slice(2)]
    shift.event = { kind: 'rain', paper: 1, stack: [1, 2], protected: false, arrived: 0 }
  }
  if (scenario === 'water') shift.event = { kind: 'water', charges: 2, refillAt: 0 }
  if (scenario === 'outage') {
    shift.event = { kind: 'outage', startsAt: 0, endsAt: 12 }
    shift.benches[0] = { ...parcel(0, 'box'), state: { ...initial(level('box'), best), preparation: 'raw' } }
  }
  return shift
}

export function canHoldDelivery(shift: Shift) {
  return shift.status === 'running' && shift.cabinet?.equipped === 'boxLegendary' &&
    !shift.cabinet.used && !shift.overflow && shift.elapsed < arrivalTimes[shift.cursor - initialDeliveryCount]
}

export function cabinetRules(previous: Shift, command: Command): Transition {
  const loadout = previous.cabinet!
  if (command.type === 'retry' || command.type === 'restart') {
    const seed = command.type === 'retry' ? previous.seed : command.seed
    return { shift: cabinetShift(seed, loadout.equipped, previous.best, loadout.scenario), effect: 'start', message: '' }
  }

  if (command.type === 'hold-delivery') {
    if (!canHoldDelivery(previous))
      return { shift: previous, effect: 'blocked', message: 'No upcoming delivery to hold.' }
    return {
      shift: { ...previous, cabinet: { ...loadout, used: true, delayId: previous.cursor } },
      effect: 'greet',
      message: 'Express Box held the next delivery for four extra seconds.',
    }
  }

  const crow = previous.visitor
  if (crow && (command.type === 'greet' || (command.type === 'pick' && command.id === crow.id))) {
    const locked = previous.elapsed - crow.arrived >= 6
    if (command.id !== crow.id || (locked && (loadout.used || loadout.equipped !== 'canRare')))
      return { shift: previous, effect: 'blocked', message: 'Karasu is holding that parcel.' }
    return {
      shift: { ...previous, visitor: undefined, cabinet: { ...loadout, used: loadout.used || !!locked } },
      effect: 'greet',
      message: locked ? 'Yuzu rescued the parcel!' : 'Karasu flew off!',
    }
  }

  if (command.type === 'tick' && (command.seconds ?? 1) > 1) {
    let result: Transition = { shift: previous, effect: 'tick', message: '' }
    for (let i = 0; i < Math.min(180, Math.floor(command.seconds!)); i++) {
      result = cabinetRules(result.shift, { type: 'tick', seconds: 1 })
      if (result.shift.status !== 'running') break
    }
    return result
  }
  return applyCabinet(previous, reduceShift(previous, command))
}

function applyCabinet(previous: Shift, transition: Transition): Transition {
  const next = transition.shift
  if (next === previous) return transition
  const cabinet = { ...next.cabinet! }
  const shift = { ...next, cabinet }
  let message = transition.message
  if (shift.status !== 'running') return { ...transition, shift: { ...shift, visitor: undefined } }
  if (!cabinet.used && cabinet.equipped === 'canLegendary' && !previous.overflow && next.overflow) {
    shift.overflow += 5
    cabinet.used = true
    message = 'Sakura grants five extra seconds!'
  }
  if (!cabinet.used && cabinet.equipped === 'canEpic' && transition.effect === 'rinse-start' && next.sink) {
    const duration = Math.max(1, next.sink.duration - 2)
    shift.sink = { ...next.sink, duration, remaining: duration }
    cabinet.used = true
    message = 'Peach sped up the rinse!'
  }
  if (!cabinet.used && cabinet.equipped === 'bentoRare' && transition.effect === 'wrong' && previous.combo > 0) {
    shift.combo = previous.combo
    shift.fever = previous.fever
    shift.benches = next.benches.map((bench) => bench && {
      ...bench,
      state: { ...bench.state, combo: previous.combo },
    })
    cabinet.used = true
    message = 'Makunouchi saved your combo. ' + transition.message
  }
  if (!cabinet.crowSeen && shift.elapsed >= 24 && shift.queue.length) {
    shift.visitor = { kind: 'crow', id: shift.queue[0].id, arrived: shift.elapsed }
    cabinet.crowSeen = true
  }
  if (shift.visitor && shift.elapsed - shift.visitor.arrived >= 9) shift.visitor = undefined
  return { ...transition, shift, message }
}
