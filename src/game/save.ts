import { initial, levels, washCount, type State } from './sorting.ts'

const key = 'gomi.shift.v1'
type Store = Pick<Storage, 'getItem' | 'setItem'>

export function valid(s: State): boolean {
  if (
    !s ||
    ![s.level, s.score, s.combo, s.best, s.startScore, s.startCombo, s.washed].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    )
  )
    return false
  const level = levels[s.level]
  if (!level || s.best < s.score || s.score < s.startScore || s.washed > washCount(level)) return false
  if (!Array.isArray(s.sorted) || !Array.isArray(s.loose)) return false
  if (s.preparation !== undefined) {
    if (!['raw', 'cut', 'flat'].includes(s.preparation) || !['box', 'carton'].includes(level.item))
      return false
    if (s.preparation === 'cut' && level.item !== 'carton') return false
    if (s.preparation !== 'raw' && level.item === 'carton' && !s.washed) return false
    if (s.complete && s.preparation !== 'flat') return false
  }
  const pieces = [...s.sorted, ...s.loose]
  return (
    pieces.every((p) => level.pieces.includes(p)) &&
    new Set(pieces).size === pieces.length &&
    s.complete === (s.sorted.length === level.pieces.length) &&
    (s.selected === null || (level.pieces.includes(s.selected) && !s.sorted.includes(s.selected)))
  )
}

export function load(store?: Store): State {
  try {
    const data = JSON.parse((store ?? localStorage).getItem(key) ?? 'null')
    if (valid(data)) return data
  } catch {
    /* Private browsing or a corrupted save. */
  }
  return initial()
}

export function save(state: State, store?: Store): void {
  try {
    ;(store ?? localStorage).setItem(key, JSON.stringify(state))
  } catch {
    /* The shift remains playable without persistent storage. */
  }
}
