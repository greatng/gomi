import { valid } from './save.ts'
import { capacity, manifest, startShift, total, type Shift } from './shift.ts'

const key = 'gomi.arcade.v1'
export function newSeed() {
  return Math.floor(Math.random() * 2 ** 32)
}
export function restore(): Shift {
  try {
    const s: Shift = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (
      s &&
      s.total === total &&
      [s.seed, s.cursor, s.done, s.score, s.best, s.combo].every((n) => Number.isSafeInteger(n) && n >= 0) &&
      s.cursor <= total &&
      s.cursor >= 4 &&
      [0, 1].includes(s.active) &&
      s.benches.length === 2 &&
      s.queue.length <= capacity
    ) {
      const items = manifest(s.seed)
      const occupied = s.benches.filter((b) => b !== null)
      const ids = [...s.queue, ...occupied].map((x) => x.id)
      if (
        new Set(ids).size === ids.length &&
        ids.every((id) => Number.isInteger(id) && id >= 0 && id < s.cursor) &&
        s.queue.every((x) => items[x.id].level === x.level) &&
        occupied.every(
          (b) =>
            valid(b.state) &&
            b.state.level === items[b.id].level &&
            b.state.score === s.score &&
            b.state.combo === s.combo &&
            b.state.best === s.best,
        ) &&
        s.done + s.queue.length + occupied.filter((b) => !b.state.complete).length === s.cursor
      )
        return s
    }
  } catch {
    /* Storage may be unavailable. */
  }
  return startShift(newSeed())
}

export function persist(s: Shift) {
  try {
    localStorage.setItem(key, JSON.stringify(s))
  } catch {
    /* Keep playing in memory. */
  }
}
