import type { Piece, State } from './sorting.ts'
export type Tool = 'scissors' | 'press'
export type Preparation = 'raw' | 'cut' | 'flat'
const recipes: Partial<Record<Piece, Partial<Record<Preparation, Tool>>>> = {
  carton: { raw: 'scissors', cut: 'press' },
  box: { raw: 'press' },
}
export function requiredTool(s: State, piece: Piece) {
  if (!s.preparation || s.complete || (piece === 'carton' && !s.washed)) return
  return recipes[piece]?.[s.preparation]
}
export function toolHint(tool: Tool) {
  return tool === 'scissors'
    ? 'Choose Scissors, then tap the carton.'
    : 'Choose Press, then tap the item to flatten it.'
}
