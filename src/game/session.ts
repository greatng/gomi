import { reduceShift, type Command, type Shift, type Transition } from './shift.ts'

type Listener = (transition: Transition) => void
export interface GameSession {
  readonly snapshot: Shift
  dispatch(command: Command): void
  subscribe(listener: Listener): () => void
  dispose(): void
}

export function localSession(initial: Shift, reduce = reduceShift): GameSession {
  let snapshot = initial
  const listeners = new Set<Listener>()
  let disposed = false
  return {
    get snapshot() {
      return snapshot
    },
    dispatch(command) {
      if (disposed) return
      const transition = reduce(snapshot, command)
      if ((transition.effect === 'delivery' || transition.effect === 'tick') && snapshot === transition.shift)
        return
      snapshot = transition.shift
      listeners.forEach((listener) => listener(transition))
    },
    subscribe(listener) {
      if (!disposed) listeners.add(listener)
      return () => listeners.delete(listener)
    },
    dispose() {
      disposed = true
      listeners.clear()
    },
  }
}
