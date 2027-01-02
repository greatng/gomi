import { levels, washCount, washPiece, type State } from './sorting.ts'

export function cleanliness(state: State, remaining = 0, lab = false) {
  const level = levels[state.level]
  const part = washPiece(level)
  if (!part || state.sorted.includes(part)) return
  if (remaining) return { part, kind: 'washing', text: lab ? 'Stabilizing' : 'Rinsing', icon: '◷' }
  if (state.washed >= washCount(level))
    return { part, kind: 'clean', text: lab ? 'Stable' : 'Clean', icon: '✓' }
  return { part, kind: 'dirty', text: lab ? 'Unstable' : 'Dirty', icon: '!' }
}
