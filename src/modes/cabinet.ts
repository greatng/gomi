import { initial, levels, step, type Item } from '../game/sorting.ts'
import { canProtect, canHandPress, pressOffline } from '../game/events.ts'
import { requiredTool } from '../game/tools.ts'
import type { Collectible } from '../collection/collectibles.ts'
import { beltCapacity, reduceShift, scheduledArrival, startShift, type Command, type Shift, type Transition } from '../game/shift.ts'

export const scenarios = {
  standard: { title: 'Standard shift', detail: 'Standard deliveries with one Karasu visit.' },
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
}

export function cabinetShift(seed: number, equipped: Collectible, best = 0, scenario: CabinetScenario = 'standard'): Shift {
  const shift: Shift = { ...startShift(seed, best), cabinet: { equipped, scenario, used: false } }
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

export function cabinetRules(previous: Shift, command: Command): Transition {
  const loadout = previous.cabinet!
  if (loadout && !previous.infinite && (command.type === 'retry' || command.type === 'restart')) {
    const seed = command.type === 'retry' ? previous.seed : command.seed
    return { shift: cabinetShift(seed, loadout.equipped, previous.best, loadout.scenario), effect: 'start', message: '' }
  }

  const crow = previous.visitor
  if (crow && (command.type === 'greet' || (command.type === 'pick' && command.id === crow.id))) {
    const locked = previous.elapsed - crow.arrived >= 6
    if (command.id !== crow.id || locked)
      return { shift: previous, effect: 'blocked', message: 'Karasu is holding that parcel.' }
    return {
      shift: { ...previous, visitor: undefined },
      effect: 'greet',
      message: 'Karasu flew off!',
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
  const hold = command.type === 'tick' && previous.status === 'running' &&
    loadout?.equipped === 'boxLegendary' && !loadout.used && !previous.overflow &&
    previous.queue.length >= beltCapacity(previous) && previous.elapsed + 1 === scheduledArrival(previous)
  const input = hold
    ? { ...previous, cabinet: { ...loadout, used: true, delayId: previous.cursor } }
    : previous
  const result = applyCabinet(previous, reduceShift(input, command))
  return hold ? { ...result, effect: result.effect === 'tick' ? 'greet' : result.effect, message: 'Express Box held the delivery for four seconds.' } : result
}

function applyCabinet(previous: Shift, transition: Transition): Transition {
  const next = transition.shift
  if (next === previous) return transition
  const cabinet = next.cabinet && { ...next.cabinet }
  const shift = { ...next, cabinet }
  let message = transition.message
  let effect = transition.effect
  if (shift.status !== 'running') return { ...transition, shift: { ...shift, visitor: undefined } }
  if (cabinet && !cabinet.used && cabinet.equipped === 'canLegendary' && !previous.overflow && next.overflow) {
    shift.overflow += 5
    cabinet.used = true
    effect = effect === 'tick' ? 'greet' : effect
    message = 'Sakura grants five extra seconds!'
  }
  if (cabinet && !cabinet.used && cabinet.equipped === 'canEpic' && transition.effect === 'rinse-start' && next.sink) {
    const duration = Math.max(1, next.sink.duration - 2)
    shift.sink = { ...next.sink, duration, remaining: duration }
    cabinet.used = true
    message = 'Peach sped up the rinse!'
  }
  if (cabinet && !cabinet.used && cabinet.equipped === 'bentoRare' && transition.effect === 'wrong' && previous.combo > 0) {
    shift.combo = previous.combo
    shift.fever = previous.fever
    shift.benches = next.benches.map((bench) => bench && {
      ...bench,
      state: { ...bench.state, combo: previous.combo },
    })
    cabinet.used = true
    message = 'Makunouchi saved your combo. ' + transition.message
  }
  if (!shift.rushCrowSeen && !shift.visitor && shift.elapsed >= 24 && shift.queue.length) {
    shift.visitor = { kind: 'crow', id: shift.queue[0].id, arrived: shift.elapsed }
    shift.rushCrowSeen = true
  }
  if (shift.visitor) {
    const age = shift.elapsed - shift.visitor.arrived
    if (age >= 6 && cabinet?.equipped === 'canRare' && !cabinet.used) {
      shift.visitor = undefined
      cabinet.used = true
      effect = effect === 'tick' ? 'greet' : effect
      message = 'Yuzu rescued the parcel!'
    } else if (age >= 9) shift.visitor = undefined
  }
  if (cabinet?.equipped === 'newsRare' && !cabinet.used && shift.event?.kind === 'rain' &&
      canProtect(previous) && !canProtect(shift)) {
    shift.event = { ...shift.event, protected: true }
    cabinet.used = true
    effect = effect === 'tick' ? 'greet' : effect
    message = 'Evening Edition covered the papers!'
  }
  const bench = shift.benches[shift.active]
  const piece = bench && levels[bench.state.level].pieces[0]
  if (cabinet && canHandPress(shift) && pressOffline(shift) && bench && piece &&
      requiredTool(bench.state, piece) === 'press') {
    const flattened = step(bench.state, { type: 'select', piece, tool: 'press' }).state
    shift.benches = shift.benches.map((entry, index) =>
      index === shift.active ? { ...bench, state: flattened } : entry)
    cabinet.used = true
    if (effect === 'select' || effect === 'cut') effect = 'press'
    else if (effect === 'tick') effect = 'greet'
    message = 'Rich Milk flattened the parcel!'
  }
  return { ...transition, shift, effect, message }
}
