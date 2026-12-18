import { requiredTool, toolHint, type Tool, type Preparation } from './tools.ts'
import { award, type Score } from './score.ts'

export type Piece =
  | 'can'
  | 'cap'
  | 'label'
  | 'bottle'
  | 'lid'
  | 'rice'
  | 'tray'
  | 'carton'
  | 'news'
  | 'box'
  | 'jar'
  | 'jarLid'
  | 'issho'
  | 'stopper'
  | 'foil'
  | 'cup'
  | 'wrapper'
  | 'crumbs'
  | 'seal'
  | 'pot'
  | 'battery'
  | 'device'
  | 'spoon'
  | 'ice'
export type Destination =
  | 'metal'
  | 'pet'
  | 'plastic'
  | 'drain'
  | 'burnable'
  | 'cartons'
  | 'papers'
  | 'cardboard'
  | 'glass'
  | 'returnable'
  | 'lids'
  | 'cells'
  | 'electronics'
export type Item =
  | 'can'
  | 'bottle'
  | 'bento'
  | 'carton'
  | 'news'
  | 'box'
  | 'jar'
  | 'issho'
  | 'yogurt'
  | 'onigiri'
  | 'pudding'
  | 'ice'
  | 'device'
export interface Level {
  item: Item
  title: string
  pieces: Piece[]
  bins: Destination[]
}
export const everyday: Level[] = [
  { item: 'can', title: 'Soda can', pieces: ['can'], bins: ['metal', 'plastic', 'drain'] },
  {
    item: 'bottle',
    title: 'Bottled tea',
    pieces: ['cap', 'label', 'bottle'],
    bins: ['pet', 'plastic', 'drain'],
  },
  {
    item: 'bento',
    title: 'Bento box',
    pieces: ['lid', 'rice', 'tray'],
    bins: ['burnable', 'plastic', 'drain'],
  },
  { item: 'carton', title: 'Milk carton', pieces: ['carton'], bins: ['papers', 'cartons', 'drain'] },
  { item: 'news', title: 'Newspapers', pieces: ['news'], bins: ['papers', 'cardboard', 'cartons'] },
  { item: 'box', title: 'Cardboard', pieces: ['box'], bins: ['cartons', 'papers', 'cardboard'] },
  { item: 'jar', title: 'Jam jar', pieces: ['jarLid', 'jar'], bins: ['glass', 'lids', 'drain'] },
  {
    item: 'issho',
    title: '1.8 L bottle',
    pieces: ['stopper', 'issho'],
    bins: ['lids', 'returnable', 'drain'],
  },
  { item: 'yogurt', title: 'Yogurt', pieces: ['foil', 'cup'], bins: ['plastic', 'burnable', 'drain'] },
  {
    item: 'onigiri',
    title: 'Onigiri',
    pieces: ['wrapper', 'crumbs'],
    bins: ['plastic', 'papers', 'burnable'],
  },
  { item: 'pudding', title: 'Pudding', pieces: ['seal', 'pot'], bins: ['burnable', 'plastic', 'drain'] },
]

export const levels: Level[] = [
  ...everyday,
  { item: 'ice', title: 'Shaved ice', pieces: ['spoon', 'ice'], bins: ['burnable', 'plastic', 'drain'] },
  {
    item: 'device',
    title: 'Handheld',
    pieces: ['battery', 'device'],
    bins: ['electronics', 'cells', 'metal'],
  },
]
export interface State extends Score {
  preparation?: Preparation
  level: number
  startScore: number
  startCombo: number
  selected: Piece | null
  loose: Piece[]
  sorted: Piece[]
  washed: number
  complete: boolean
}

export type Action =
  | { type: 'select'; piece: Piece; tool?: Tool }
  | { type: 'drop'; target: Destination }
  | { type: 'next' }
  | { type: 'replay' }

interface Result {
  state: State
  message: string
  effect: 'cut' | 'press' | 'detach' | 'select' | 'wrong' | 'pour' | 'rinse' | 'sort' | 'start'
}

type Wash = 'pour' | 'rinse'
interface Rule {
  bin: Exclude<Destination, 'drain'>
  instruction: string
  release?: string
  requires?: Piece
  wash?: Wash[]
}

// A dependency means the part must be detached, even if it is still on the bench.
const rules: Record<Piece, Rule> = {
  spoon: {
    release: 'Remove the wooden spoon.',
    instruction: 'Send the wooden spoon to Burnable Waste.',
    bin: 'burnable',
  },
  ice: {
    requires: 'spoon',
    bin: 'plastic',
    wash: ['rinse'],
    instruction: 'Recycle the clean ice cup as Plastic Packaging.',
  },
  battery: {
    release: 'Slide out the dry cell.',
    bin: 'cells',
    instruction: 'Take the dry cell to Batteries.',
  },
  device: { requires: 'battery', bin: 'electronics', instruction: 'Take the handheld to Small Electronics.' },
  foil: {
    bin: 'burnable',
    release: 'Peel back the laminated lid.',
    instruction: 'This mixed-material lid goes in Burnable Waste.',
  },
  cup: {
    bin: 'plastic',
    requires: 'foil',
    wash: ['rinse'],
    instruction: 'Sort the rinsed cup as Plastic Packaging.',
  },
  wrapper: {
    bin: 'plastic',
    release: 'Pull open the onigiri wrapper.',
    instruction: 'Sort the film as Plastic Packaging.',
  },
  crumbs: { bin: 'burnable', requires: 'wrapper', instruction: 'Rice scraps go in Burnable Waste.' },
  seal: {
    bin: 'plastic',
    release: 'Peel off the plastic seal.',
    instruction: 'Sort the seal as Plastic Packaging.',
  },
  pot: {
    bin: 'plastic',
    requires: 'seal',
    wash: ['rinse'],
    instruction: 'Sort the rinsed pot as Plastic Packaging.',
  },
  carton: {
    bin: 'cartons',
    wash: ['rinse'],
    instruction: 'Send the clean, flattened carton to Paper Cartons.',
  },
  news: { bin: 'papers', instruction: 'Take the bundle to Newspapers.' },
  box: {
    bin: 'cardboard',
    release: 'Press the box to flatten it.',
    instruction: 'Sort the flattened box as Cardboard.',
  },
  jarLid: {
    bin: 'lids',
    release: 'Unscrew the metal lid.',
    instruction: 'Send the metal lid to Metal Lids.',
  },
  jar: { bin: 'glass', requires: 'jarLid', wash: ['rinse'], instruction: 'Recycle the clean jar in Glass.' },
  stopper: { bin: 'lids', release: 'Remove the metal cap.', instruction: 'Send the cap to Metal Lids.' },
  issho: {
    bin: 'returnable',
    requires: 'stopper',
    wash: ['rinse'],
    instruction: 'Take this marked 1.8 L bottle to Store Return.',
  },
  can: { bin: 'metal', instruction: 'Place the rinsed can in Empty Cans.', wash: ['rinse'] },
  cap: {
    bin: 'plastic',
    instruction: 'The cap goes in Plastic Packaging.',
    release: 'Twist off the cap before pouring.',
  },
  label: {
    bin: 'plastic',
    instruction: 'The label goes in Plastic Packaging.',
    release: 'Peel off the label before recycling the bottle.',
  },
  bottle: {
    bin: 'pet',
    instruction: 'Take the clean bottle to PET Bottles.',
    requires: 'cap',
    wash: ['pour', 'rinse'],
  },
  lid: {
    bin: 'plastic',
    instruction: 'The lid goes in Plastic Packaging.',
    release: 'Lift the lid to open the bento.',
  },
  rice: {
    bin: 'burnable',
    instruction: 'Food scraps go in Burnable Waste.',
    release: 'Remove the leftover rice before rinsing.',
    requires: 'lid',
  },
  tray: {
    bin: 'plastic',
    instruction: 'The clean tray goes in Plastic Packaging.',
    requires: 'rice',
    wash: ['rinse'],
  },
}

export function initial(level = 0, best = 0, score = 0, combo = 0): State {
  return {
    level,
    best,
    score,
    combo,
    startScore: score,
    startCombo: combo,
    loose: [],
    sorted: [],
    selected: null,
    washed: 0,
    complete: false,
  }
}

export function washPiece(level: Level) {
  return level.pieces.find((piece) => rules[piece].wash)
}

export function washCount(level: Level) {
  return level.pieces.reduce((count, p) => count + (rules[p].wash?.length ?? 0), 0)
}

function attached(s: State, p: Piece) {
  return !s.loose.includes(p) && !s.sorted.includes(p)
}

function blocked(s: State, piece: Piece): string | undefined {
  const prerequisite = rules[piece].requires
  if (prerequisite && attached(s, prerequisite)) {
    return blocked(s, prerequisite) ?? rules[prerequisite].release
  }
}

function nextWash(s: State, p: Piece) {
  return rules[p].wash?.[s.washed]
}

function instruction(s: State, p: Piece): string {
  const reason = blocked(s, p)
  if (reason) return reason
  if (nextWash(s, p) === 'pour') return 'Pour out the tea at the sink.'
  if (nextWash(s, p) === 'rinse')
    return 'Rinse the ' + (p === 'ice' ? 'ice cup' : p === 'issho' ? '1.8 L bottle' : p) + ' at the sink.'
  if (p === 'bottle' && attached(s, 'label')) return rules.label.release!
  return rules[p].instruction
}

export function hint(s: State): string {
  if (s.complete)
    return s.level === everyday.length - 1 ? 'Shift complete! ' + s.score + ' pts' : 'Sorting complete!'
  const tool = requiredTool(s, levels[s.level].pieces[0])
  if (tool) return toolHint(tool)
  if (s.selected) return instruction(s, s.selected)
  const piece = levels[s.level].pieces.find((p) => !s.sorted.includes(p))!
  return (attached(s, piece) && rules[piece].release) || instruction(s, piece)
}

export function suggested(s: State): Destination | null {
  const p = s.selected
  if (!p || blocked(s, p) || requiredTool(s, p)) return null
  if (nextWash(s, p)) return 'drain'
  if (p === 'bottle' && attached(s, 'label')) return null
  return rules[p].bin
}

export function step(s: State, action: Action): Result {
  const result = (state: State, effect: Result['effect'], message = hint(state)): Result => ({
    state,
    effect,
    message,
  })
  const wrong = (message: string) => result({ ...s, combo: 0 }, 'wrong', message)
  if (action.type === 'replay') {
    const restart = s.complete && s.level === everyday.length - 1
    return result(
      restart ? initial(0, s.best) : initial(s.level, s.best, s.startScore, s.startCombo),
      'start',
    )
  }
  if (action.type === 'next' && s.complete && s.level + 1 < everyday.length)
    return result(initial(s.level + 1, s.best, s.score, s.combo), 'start')
  if (s.complete || action.type === 'next') return result(s, 'select')

  const level = levels[s.level]
  if (action.type === 'select') {
    const p = action.piece
    if (!level.pieces.includes(p) || s.sorted.includes(p)) return result(s, 'select')
    const tool = requiredTool(s, p)
    if (action.tool) {
      if (!tool || tool !== action.tool) return result(s, 'select', hint(s))
      const cut = tool === 'scissors'
      return result(
        { ...s, selected: p, preparation: cut ? 'cut' : 'flat', loose: [p] },
        cut ? 'cut' : 'press',
      )
    }
    if (tool) return result({ ...s, selected: p }, 'select', toolHint(tool))
    if (rules[p].release && attached(s, p)) {
      const reason = blocked(s, p)
      if (reason) return wrong(reason)
      return result({ ...s, selected: p, loose: [...s.loose, p] }, 'detach')
    }
    return result({ ...s, selected: p }, 'select')
  }

  const p = s.selected
  if (!p) return result(s, 'select', 'Select a piece first, or drag it to a destination.')
  const tool = requiredTool(s, p)
  if (tool) return result(s, 'select', toolHint(tool))
  if (action.target !== suggested(s)) return wrong(instruction(s, p))
  const wash = nextWash(s, p)
  if (wash) return result(award({ ...s, washed: s.washed + 1 }, 50), wash)
  const sorted = [...s.sorted, p]
  return result(
    award(
      {
        ...s,
        selected: null,
        loose: s.loose.filter((x) => x !== p),
        sorted,
        complete: sorted.length === level.pieces.length,
      },
      100,
    ),
    'sort',
  )
}
