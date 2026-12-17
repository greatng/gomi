import { hint, initial, levels, step, type Action, type Destination, type State } from './game.ts'
import type { Score } from './score.ts'

export interface Delivery {
  id: number
  level: number
}
interface Bench {
  id: number
  state: State
}
export interface Shift extends Score {
  seed: number
  total: number
  done: number
  queue: Delivery[]
  benches: (Bench | null)[]
  active: number
  cursor: number
}

export type Command =
  | { type: 'pick'; id: number }
  | { type: 'focus'; slot: number }
  | { type: 'deliver' }
  | { type: 'restart'; seed: number }
  | { type: 'move'; id: number; action: Extract<Action, { type: 'select' | 'drop' }> }

export const capacity = 6
export const total = levels.length * 3

// Start with one of each item, then shuffle each subsequent set independently.
export function manifest(seed: number): Delivery[] {
  const orders: Delivery[] = []
  let random = seed >>> 0
  while (orders.length < total) {
    const batch = levels.map((_, i) => i)
    if (orders.length) {
      for (let i = batch.length - 1; i > 0; i--) {
        random = (Math.imul(1664525, random) + 1013904223) >>> 0
        const j = Math.floor((random / 2 ** 32) * (i + 1))
        ;[batch[i], batch[j]] = [batch[j], batch[i]]
      }
    }
    for (const level of batch) orders.push({ id: orders.length, level })
  }
  return orders
}

export function startShift(seed: number, best = 0): Shift {
  const items = manifest(seed)
  return {
    seed,
    best,
    score: 0,
    combo: 0,
    total,
    done: 0,
    cursor: 4,
    queue: items.slice(1, 4),
    active: 0,
    benches: [{ id: 0, state: initial(0, best) }, null],
  }
}

function deliver(s: Shift): Shift {
  if (s.cursor >= total || s.queue.length >= capacity) return s
  return { ...s, queue: [...s.queue, manifest(s.seed)[s.cursor]], cursor: s.cursor + 1 }
}

export function prompt(s: Shift): string {
  if (s.done === total) return 'Shift complete! ' + s.score + ' pts'
  const bench = s.benches[s.active]
  if (bench && !bench.state.complete) return hint(bench.state)
  return s.queue.length ? 'Choose an item from the belt.' : 'Finish the other bench.'
}

type Effect = ReturnType<typeof step>['effect'] | 'delivery' | 'blocked'
export interface Transition {
  shift: Shift
  effect: Effect
  message: string
  target?: Destination
}

export function reduceShift(s: Shift, command: Command): Transition {
  const change = (shift: Shift, effect: Effect = 'start', message = prompt(shift)) => ({
    shift,
    effect,
    message,
  })
  const blocked = (message: string) => change(s, 'blocked', message)
  switch (command.type) {
    case 'deliver':
      return change(deliver(s), 'delivery')
    case 'restart':
      return s.done === total ? change(startShift(command.seed, s.best)) : blocked('Finish the shift first.')
    case 'focus':
      if (command.slot !== 0 && command.slot !== 1) return blocked('Unknown bench.')
      return change({ ...s, active: command.slot })
    case 'pick': {
      const item = s.queue.find((x) => x.id === command.id)
      if (!item) return blocked('Choose an available item.')
      const active = [s.active, 1 - s.active].find((i) => !s.benches[i] || s.benches[i]?.state.complete)
      if (active === undefined) return blocked('Both benches are full. Finish one first.')
      const benches = s.benches.slice()
      benches[active] = { id: item.id, state: initial(item.level, s.best, s.score, s.combo) }
      const updated = { ...s, active, benches, queue: s.queue.filter((x) => x.id !== item.id) }
      // A fast player never has to wait for the arrival clock.
      return change(updated.queue.length ? updated : deliver(updated))
    }
    case 'move': {
      const bench = s.benches[s.active]
      if (!bench || bench.id !== command.id || bench.state.complete) return blocked(prompt(s))
      const { state, effect, message } = step(bench.state, command.action)
      const { score, combo, best } = state
      const benches = s.benches.map((b, i) => {
        if (!b) return null
        return { id: b.id, state: i === s.active ? state : { ...b.state, score, combo, best } }
      })
      const shift = { ...s, score, combo, best, benches, done: s.done + Number(state.complete) }
      return {
        ...change(shift, effect, state.complete ? prompt(shift) : message),
        target: command.action.type === 'drop' ? command.action.target : undefined,
      }
    }
  }
}
