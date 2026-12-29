import { infiniteArrival, infiniteParcel, rushAt } from './infinite.ts'
import { requiredTool } from './tools.ts'
import { everyday, hint, initial, levels, step, type Action, type Destination, type State } from './game.ts'
import type { Score } from './score.ts'
import {
  surprise,
  canProtect,
  protectNewspaper,
  canHandPress,
  hasSpareRinse,
  collectTruck,
  pressOffline,
  refillWater,
  rinseSupply,
  wetPaper,
  type CampaignEvent,
} from './events.ts'
import {
  arrivalTimes,
  feverCombo,
  feverSeconds,
  isRush,
  maxLives,
  overflowGrace,
  shiftSeconds,
  starRating,
} from './arcade-clock.ts'

export type Condition = 'standard' | 'dirty'
export interface Delivery {
  id: number
  level: number
  condition: Condition
}
export interface Bench {
  id: number
  state: State
  condition: Condition
}
export interface SinkJob {
  id: number
  slot: number
  remaining: number
  duration: number
}
export interface Shift extends Score {
  infinite?: true
  cabinet?: import('./cabinet.ts').CabinetLoadout
  event?: CampaignEvent
  legacyEvents?: boolean
  upgrades?: import('./economy.ts').Upgrade[]
  visitor?: import('./visitors.ts').Encounter
  clearedGuests?: number[]
  stage?: import('./journey.ts').Stage
  peak?: number
  mistakes?: number
  legacyEight?: boolean
  original?: boolean
  seed: number
  total: number
  done: number
  queue: Delivery[]
  benches: (Bench | null)[]
  active: number
  cursor: number
  started: boolean
  status: 'ready' | 'running' | 'won' | 'lost'
  elapsed: number
  lives: number
  lost: number
  rush: boolean
  overflow: number
  fever: number
  stars: number
  sink: SinkJob | null
}

export type Command =
  | { type: 'protect' }
  | { type: 'hold-delivery' }
  | { type: 'greet'; id: number }
  | { type: 'pick'; id: number }
  | { type: 'focus'; slot: number }
  | { type: 'deliver' }
  | { type: 'tick'; seconds?: number }
  | { type: 'retry' }
  | { type: 'restart'; seed: number; original?: boolean }
  | { type: 'move'; id: number; action: Extract<Action, { type: 'select' | 'drop' }> }

export const capacity = 6
export function beltCapacity(s: Shift) {
  return s.upgrades?.includes('belt') ? 8 : capacity
}
export function rinseDuration(s: Shift, condition: Condition) {
  return (condition === 'dirty' ? 5 : 3) - Number(!!s.upgrades?.includes('faucet'))
}
export function freeBench(s: Shift) {
  return [s.active, ...s.benches.keys()].find((i) => !s.benches[i] || s.benches[i]?.state.complete)
}
function prepare(s: Shift, state: State) {
  if (!state.preparation || !s.upgrades?.length) return state
  const piece = levels[state.level].pieces[0]
  for (const tool of ['scissors', 'press'] as const) {
    if (tool === 'press' && pressOffline(s)) continue
    if (s.upgrades.includes(tool) && requiredTool(state, piece) === tool)
      state = step(state, { type: 'select', piece, tool }).state
  }
  return state
}
export const total = 18
export const initialDeliveryCount = total - arrivalTimes.length

// Each batch contains one of each material. Conditions use the same seeded generator.
export function manifest(seed: number, original = false, legacyEight = false): Delivery[] {
  const orders: Delivery[] = []
  let random = seed >>> 0
  const draw = () => {
    random = (Math.imul(1664525, random) + 1013904223) >>> 0
    return random / 2 ** 32
  }
  while (orders.length < total) {
    const batch = levels.slice(0, original ? 3 : legacyEight ? 8 : everyday.length).map((_, i) => i)
    if (orders.length) {
      for (let i = batch.length - 1; i > 0; i--) {
        const j = Math.floor(draw() * (i + 1))
        ;[batch[i], batch[j]] = [batch[j], batch[i]]
      }
    }
    for (const level of batch.slice(0, total - orders.length)) {
      const id = orders.length
      const condition = draw() < 0.33 && id > 0 && levels[level].bins.includes('drain') ? 'dirty' : 'standard'
      orders.push({ id, level, condition })
    }
  }
  return orders
}

export function startShift(seed: number, best = 0, original = false, legacyEight = false): Shift {
  const items = manifest(seed, original, legacyEight)
  return {
    legacyEight,
    original,
    seed: seed >>> 0,
    best,
    score: 0,
    combo: 0,
    total,
    done: 0,
    cursor: initialDeliveryCount,
    queue: items.slice(1, initialDeliveryCount),
    active: 0,
    benches: [{ id: 0, condition: items[0].condition, state: initial(0, best) }, null],
    started: false,
    status: 'ready',
    elapsed: 0,
    lives: maxLives,
    lost: 0,
    rush: false,
    overflow: 0,
    fever: 0,
    stars: 0,
    sink: null,
  }
}

export function startInfinite(seed: number, best = 0): Shift {
  return {
    ...startShift(seed, best),
    infinite: true,
    total: Number.MAX_SAFE_INTEGER,
    cursor: 3,
    queue: [infiniteParcel(seed, 1), infiniteParcel(seed, 2)],
  }
}

function terminal(s: Shift) {
  return s.status === 'won' || s.status === 'lost'
}

function keepWorkAvailable(s: Shift): Shift {
  if (s.infinite || terminal(s) || s.queue.length || s.benches.some((bench) => bench && !bench.state.complete)) return s
  return deliver(s)
}

function heldDelivery(s: Shift) {
  return s.cabinet?.delayId === s.cursor && s.elapsed < arrivalTimes[s.cursor - initialDeliveryCount] + 4
}

function deliver(s: Shift): Shift {
  if (heldDelivery(s)) return s
  if (s.cursor >= s.total || s.queue.length >= beltCapacity(s)) return s
  const extra = surprise(s)
  const item = s.infinite ? infiniteParcel(s.seed, s.cursor) :
    (s.stage?.orders ?? manifest(s.seed, s.original, s.legacyEight))[s.cursor]
  return {
    ...s,
    ...(extra ? { event: extra } : {}),
    queue: [...s.queue, item],
    cursor: s.cursor + 1,
    overflow: 0,
  }
}

function settle(s: Shift): Shift {
  const won = !s.infinite && s.done + s.lost === s.total && s.lives > 0
  const lost = s.lives === 0 || (!s.infinite && s.elapsed >= (s.stage?.limit ?? shiftSeconds))
  if (!won && !lost) return s
  return {
    ...s,
    status: won ? 'won' : 'lost',
    stars: s.infinite ? 0 : starRating(s.done),
    rush: false,
    overflow: 0,
    fever: 0,
    sink: null,
  }
}

export function prompt(s: Shift): string {
  if (s.status === 'won') return 'Shift complete! ' + s.score + ' pts'
  if (s.status === 'lost')
    return s.lives === 0 ? 'Shift over. The conveyor overflowed.' : 'Time is up. Shift over.'
  if (s.sink?.slot === s.active) {
    const other = s.benches.findIndex((b, i) => i !== s.active && b && !b.state.complete)
    if (other >= 0) return 'Tap bench ' + 'ABC'[other] + ' to keep sorting.'
    const free = freeBench(s)
    if (s.queue.length && free !== undefined) return 'Tap a belt item to load bench ' + 'ABC'[free] + '.'
    return 'Wait for the sink timer.'
  }
  const bench = s.benches[s.active]
  if (bench && !bench.state.complete) return hint(bench.state)
  return s.queue.length ? 'Choose an item from the belt.' : 'Finish the other bench.'
}

type Effect =
  | ReturnType<typeof step>['effect']
  | 'delivery'
  | 'blocked'
  | 'rinse-start'
  | 'tick'
  | 'overflow'
  | 'finish'
  | 'greet'
export interface Transition {
  shift: Shift
  effect: Effect
  message: string
  target?: Destination
  bench?: number
}

function transition(shift: Shift, effect: Effect = 'start', message = prompt(shift)): Transition {
  return { shift, effect, message }
}

function updateBench(s: Shift, slot: number, next: State, effect: Effect): Shift {
  const points = next.score - s.score
  const score = next.score + (s.fever > 0 ? points : 0)
  const combo = next.combo
  const best = Math.max(s.best, next.best, score)
  const fever = effect === 'wrong' ? 0 : points > 0 && combo % feverCombo === 0 ? feverSeconds : s.fever
  const benches = s.benches.map(
    (bench, index) =>
      bench && {
        ...bench,
        state: { ...(index === slot ? next : bench.state), score, combo, best },
      },
  )
  const event = next.complete ? collectTruck(s, s.benches[slot]!.id) : s.event
  const updated = { ...s, score, combo, best, fever, benches, done: s.done + Number(next.complete) }
  return keepWorkAvailable(settle(event === s.event ? updated : { ...updated, event }))
}

function arriving(s: Shift) {
  if (heldDelivery(s)) return false
  if (s.infinite) return s.elapsed >= infiniteArrival(s.cursor).at
  if (s.stage) {
    const batch = s.event?.kind === 'festival' ? Math.floor((s.cursor - 3) / 2) + 1 : s.cursor - 2
    return s.cursor < s.total && s.elapsed >= batch * s.stage.spacing
  }
  return s.cursor < total && s.elapsed >= arrivalTimes[s.cursor - initialDeliveryCount]
}

function clearWaitingDelivery(s: Shift): Shift {
  return s.overflow > 0 ? deliver(s) : s
}

function oneSecond(s: Shift): Transition {
  let next = { ...s, elapsed: s.elapsed + 1, fever: Math.max(0, s.fever - 1) }
  next.rush = next.infinite ? rushAt(next.elapsed) : isRush(next.elapsed)
  let effect: Effect = 'tick'
  let bench: number | undefined
  if (next.event?.kind === 'water') next.event = refillWater(next)
  if (pressOffline(s) && !pressOffline(next) && next.upgrades?.includes('press'))
    next.benches = next.benches.map((bench) => bench && { ...bench, state: prepare(next, bench.state) })
  if (next.sink) {
    const job = next.sink
    if (job.remaining > 1) next.sink = { ...job, remaining: job.remaining - 1 }
    else {
      next.sink = null
      const parked = next.benches[job.slot]
      if (parked?.id === job.id) {
        const result = step(parked.state, { type: 'drop', target: 'drain' })
        if (result.effect === 'rinse') {
          next = updateBench(next, job.slot, prepare(next, result.state), 'rinse')
          effect = 'rinse'
          bench = job.slot
        }
      }
    }
  }
  if (arriving(next)) {
    if (next.queue.length < beltCapacity(next)) {
      next = deliver(next)
      if (next.event?.kind === 'festival' && arriving(next)) next = deliver(next)
      if (next.infinite) {
        while (arriving(next) && next.queue.length < beltCapacity(next)) next = deliver(next)
        if (arriving(next)) next.overflow = overflowGrace
      }
      if (effect === 'tick') effect = 'delivery'
    } else {
      next.overflow = s.overflow === 0 ? overflowGrace : s.overflow - 1
      if (s.overflow === 0 && effect === 'tick') effect = 'overflow'
      if (s.overflow === 1) {
        next = { ...next, cursor: next.cursor + 1, lives: next.lives - 1, lost: next.lost + 1 }
        if (effect === 'tick') effect = 'overflow'
      }
    }
  }
  next = settle(next)
  const message = terminal(next)
    ? prompt(next)
    : effect === 'overflow'
      ? next.lives < s.lives
        ? 'Missed a delivery. Clear the conveyor before the next overflow.'
        : 'Conveyor full. Load an item to recover.'
      : effect === 'rinse' && bench !== undefined && bench !== next.active
        ? 'Rinse finished on Bench ' + 'ABC'[bench] + '.'
        : prompt(next)
  return {
    ...transition(next, terminal(next) ? 'finish' : effect, message),
    bench,
    target: bench === undefined ? undefined : 'drain',
  }
}

function tick(s: Shift, seconds: number): Transition {
  if (s.status !== 'running' || !Number.isFinite(seconds) || seconds < 1) return transition(s, 'tick')
  let result = transition(s, 'tick')
  let notable: Transition | undefined
  const count = Math.min(s.infinite ? shiftSeconds : shiftSeconds - s.elapsed, Math.floor(seconds))
  for (let i = 0; i < count && !terminal(result.shift); i++) {
    result = oneSecond(result.shift)
    if (result.effect !== 'tick') {
      if (notable?.effect !== 'rinse' || result.effect === 'rinse' || result.effect === 'finish')
        notable = result
    }
  }
  return notable ? { ...notable, shift: result.shift } : result
}

export function reduceShift(s: Shift, command: Command): Transition {
  const blocked = (message: string) => transition(s, 'blocked', message)
  if (s.infinite && (command.type === 'retry' || command.type === 'restart'))
    return transition(startInfinite(command.type === 'retry' ? s.seed : command.seed, s.best))
  if (command.type === 'retry') return transition(startShift(s.seed, s.best, s.original, s.legacyEight))
  if (command.type === 'restart') return transition(startShift(command.seed, s.best, command.original))
  if (command.type === 'tick') return tick(s, command.seconds ?? 1)
  if (terminal(s)) return blocked(prompt(s))
  if (command.type === 'deliver') return s.infinite ? blocked('Wait for the next delivery.') : transition(deliver(s), 'delivery')
  const running: Shift = s.started ? s : { ...s, started: true, status: 'running' }
  switch (command.type) {
    case 'protect': {
      if (s.event?.kind !== 'rain' || !canProtect(s)) return blocked('No newspaper to protect.')
      const protectedShift = protectNewspaper(running, s.event)
      const message = !s.cabinet?.used && protectedShift.cabinet?.used
        ? 'Evening Edition covered the stack!'
        : 'Newspaper covered!'
      return transition(protectedShift, 'greet', message)
    }
    case 'hold-delivery':
      return blocked('No delivery hold available.')
    case 'greet':
      return blocked('No visitor here.')
    case 'focus':
      if (!Number.isInteger(command.slot) || command.slot < 0 || command.slot >= s.benches.length)
        return blocked('Unknown bench.')
      return transition({ ...running, active: command.slot })
    case 'pick': {
      const item = s.queue.find((entry) => entry.id === command.id)
      if (!item) return blocked('Choose an available item.')
      if (wetPaper(s, item.id)) return blocked('Wait for the newspaper to dry.')
      const active = freeBench(s)
      if (active === undefined) return blocked('All benches are full. Finish one first.')
      const benches = s.benches.slice()
      benches[active] = {
        id: item.id,
        condition: item.condition,
        state: prepare(s, {
          ...initial(item.level, s.best, s.score, s.combo),
          ...(['box', 'carton'].includes(levels[item.level].item) ? { preparation: 'raw' as const } : {}),
        }),
      }
      return transition(
        clearWaitingDelivery({
          ...running,
          active,
          benches,
          queue: s.queue.filter((entry) => entry.id !== item.id),
        }),
      )
    }
    case 'move': {
      const bench = s.benches[s.active]
      if (!bench || bench.id !== command.id || bench.state.complete) return blocked(prompt(s))
      if (s.sink?.slot === s.active) return blocked(prompt(s))
      if (command.action.type === 'select' && command.action.tool === 'press' && pressOffline(s) && !canHandPress(s))
        return blocked('Power outage. The press is offline.')
      const { state, effect, message } = step(bench.state, command.action)
      const target = command.action.type === 'drop' ? command.action.target : undefined
      if (effect === 'rinse') {
        if (s.sink) return blocked('The sink is busy on the other bench.')
        const dryTank = s.event?.kind === 'water' && !s.event.charges
        if (dryTank && !hasSpareRinse(s)) return blocked('Wait for the water tank to refill.')
        const duration = rinseDuration(s, bench.condition)
        const shift = { ...running, sink: { id: bench.id, slot: s.active, remaining: duration, duration } }
        if (s.event?.kind === 'water') {
          if (dryTank && s.cabinet) {
            shift.cabinet = { ...s.cabinet, used: true }
          } else shift.event = rinseSupply(s)
        }
        return { ...transition(shift, 'rinse-start', dryTank ? 'Matcha supplied a reserve rinse!' : undefined), target, bench: s.active }
      }
      const prepared = prepare(s, state)
      const shift = updateBench(running, s.active, prepared, effect)
      const handPressed = effect === 'press' && pressOffline(s) && canHandPress(s)
      if (handPressed && s.cabinet) shift.cabinet = { ...s.cabinet, used: true }
      const feedback = handPressed ? 'Rich Milk hand-pressed the parcel!' :
        state.complete || state !== prepared ? prompt(shift) : message
      return {
        ...transition(shift, effect, feedback),
        target,
        bench: s.active,
      }
    }
  }
}
