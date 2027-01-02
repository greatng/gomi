import { valid } from './save.ts'
import { step } from './sorting.ts'
import { capacity, initialDeliveryCount, manifest, startShift, total, type Shift } from './shift.ts'
import { feverSeconds, isRush, maxLives, overflowGrace, shiftSeconds, starRating } from './arcade-clock.ts'

const key = 'gomi.arcade.v2'
const oldKey = 'gomi.arcade.v1'
type Store = Pick<Storage, 'getItem' | 'setItem'>

export function newSeed() {
  return Math.floor(Math.random() * 2 ** 32)
}

function integer(value: number, min: number, max = Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(value) && value >= min && value <= max
}

export function validShift(s: Shift) {
  if (
    !s ||
    s.total !== total ||
    !integer(s.seed, 0, 2 ** 32 - 1) ||
    !integer(s.cursor, initialDeliveryCount, total) ||
    !integer(s.elapsed, 0, shiftSeconds) ||
    !integer(s.done, 0, total) ||
    !integer(s.lives, 0, maxLives) ||
    !integer(s.lost, 0, maxLives) ||
    s.lives + s.lost !== maxLives ||
    ![s.score, s.best, s.combo].every((value) => integer(value, 0)) ||
    s.best < s.score ||
    !integer(s.fever, 0, feverSeconds) ||
    !integer(s.overflow, 0, overflowGrace) ||
    ![0, 1].includes(s.active) ||
    !Array.isArray(s.benches) ||
    s.benches.length !== 2 ||
    !Array.isArray(s.queue) ||
    s.queue.length > capacity
  )
    return false

  if (typeof s.started !== 'boolean' || typeof s.rush !== 'boolean') return false
  const allowedStatus = ['ready', 'running', 'won', 'lost']
  if (!allowedStatus.includes(s.status)) return false
  const terminal = s.status === 'won' || s.status === 'lost'
  if (
    s.started !== (s.status !== 'ready') ||
    (!s.started && (s.elapsed !== 0 || s.sink !== null)) ||
    s.rush !== (s.status === 'running' && isRush(s.elapsed)) ||
    s.stars !== (terminal ? starRating(s.done) : 0) ||
    (s.status === 'won' && (s.done + s.lost !== total || s.lives === 0)) ||
    (s.status === 'lost' && s.elapsed < shiftSeconds && s.lives > 0) ||
    (!terminal && (s.elapsed >= shiftSeconds || s.lives === 0 || s.done + s.lost === total)) ||
    (terminal && (s.overflow !== 0 || s.fever !== 0 || s.sink !== null)) ||
    (s.overflow > 0 && (s.queue.length < capacity || s.cursor === total))
  )
    return false

  if (s.original === undefined) s.original = true
  if (s.legacyEight === undefined) s.legacyEight = !s.original
  if (typeof s.legacyEight !== 'boolean' || typeof s.original !== 'boolean') return false
  const items = manifest(s.seed, s.original, s.legacyEight)
  const occupied = s.benches.filter((b) => b !== null)
  const ids = [...s.queue, ...occupied].map((entry) => entry?.id)
  if (
    new Set(ids).size !== ids.length ||
    ids.some((id) => !integer(id, 0, s.cursor - 1)) ||
    !s.queue.every(
      (entry) => items[entry.id].level === entry.level && items[entry.id].condition === entry.condition,
    ) ||
    !occupied.every(
      (bench) =>
        valid(bench.state) &&
        items[bench.id].condition === bench.condition &&
        bench.state.level === items[bench.id].level &&
        bench.state.score === s.score &&
        bench.state.combo === s.combo &&
        bench.state.best === s.best,
    ) ||
    s.done + s.lost + s.queue.length + occupied.filter((bench) => !bench.state.complete).length !== s.cursor
  )
    return false

  if (s.sink === null) return true
  const job = s.sink
  if (!job || !integer(job.slot, 0, 1) || !integer(job.remaining, 1, job.duration)) return false
  const bench = s.benches[job.slot]
  return Boolean(
    bench &&
    job.id === bench.id &&
    !bench.state.complete &&
    job.duration === (bench.condition === 'dirty' ? 5 : 3) &&
    step(bench.state, { type: 'drop', target: 'drain' }).effect === 'rinse',
  )
}

export function restore(store?: Store): Shift {
  let best = 0
  try {
    const storage = store ?? localStorage
    const saved = JSON.parse(storage.getItem(key) ?? 'null')
    if (validShift(saved)) return saved
    const legacy = JSON.parse(storage.getItem(oldKey) ?? 'null')
    if (legacy && integer(legacy.best, 0)) best = legacy.best
  } catch {
    /* Storage may be unavailable. */
  }
  return startShift(newSeed(), best)
}

export function persist(s: Shift, store?: Store) {
  try {
    ;(store ?? localStorage).setItem(key, JSON.stringify(s))
  } catch {
    /* Keep playing in memory. */
  }
}
