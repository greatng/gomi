import { levels, everyday, type Item } from '../game/sorting.ts'
import { edition, packaging, type Design } from './packaging.ts'
import type { Shift } from '../game/shift.ts'

type CollectibleSpec = {
  item: Item
  name: string
  tier: Design['tier']
  home: string
  perk: string
  chapter?: number
  stage?: string
  suggested?: string
}

export const collectibles = {
  canRare: {
    item: 'can',
    name: 'Yuzu Soda Can',
    tier: 'Rare',
    home: 'Any district that stocks soda cans',
    perk: 'Automatically rescue one parcel when Karasu grabs it.',
  },
  canLegendary: {
    item: 'can',
    name: 'Sakura Soda Can',
    tier: 'Legendary',
    home: 'Sakura Village routes with soda cans',
    chapter: 0,
    perk: 'Gain five extra seconds on the first overflow countdown.',
  },
  canEpic: {
    item: 'can',
    name: 'Peach Soda Can',
    tier: 'Epic',
    home: 'Summer Festival · Firework finale',
    stage: '6-5',
    perk: 'Shorten the first rinse by two seconds.',
  },
  newsRare: {
    item: 'news',
    tier: 'Rare',
    name: 'Evening Edition Newspaper',
    home: 'Paper Club and other newspaper routes',
    suggested: '3-1',
    perk: 'Automatically cover the newspaper stack just before it gets wet.',
  },
  bentoRare: {
    item: 'bento',
    tier: 'Rare',
    name: 'Makunouchi Bento',
    home: 'Konbini routes with bento',
    chapter: 1,
    perk: 'Keep your combo through one wrong-bin toss.',
  },
  boxLegendary: {
    item: 'box',
    tier: 'Legendary',
    name: 'Express Cardboard Box',
    home: 'Industrial District · Loading dock',
    stage: '7-1',
    perk: 'Delay one arrival by four seconds when the belt is full.',
  },
  bottleLegendary: {
    item: 'bottle',
    tier: 'Legendary',
    name: 'Matcha Tea Bottle',
    home: 'Tea by the River and other tea bottle routes',
    suggested: '1-3',
    perk: 'Get one extra rinse when the water tank runs dry.',
  },
  cartonLegendary: {
    item: 'carton',
    tier: 'Legendary',
    name: 'Rich Milk Carton',
    home: 'Scissor Practice and other milk carton routes',
    suggested: '3-3',
    perk: 'Automatically flatten one box or cut carton during an outage.',
  },
} as const satisfies Record<string, CollectibleSpec>

export type Collectible = keyof typeof collectibles

export function isCollectible(value: unknown): value is Collectible {
  return typeof value === 'string' && Object.hasOwn(collectibles, value)
}

export function eligible(id: Collectible, stage: NonNullable<Shift['stage']>) {
  const spec: CollectibleSpec = collectibles[id]
  return stage.chapter !== 7 &&
    (spec.chapter === undefined || spec.chapter === stage.chapter) &&
    (spec.stage === undefined || spec.stage === stage.number) &&
    stage.orders.some(({ level }) => levels[level].item === spec.item)
}

export function parcelDesign(shift: Shift, level: number, id: number): Design {
  return collectibleDesign(levels[level].item, shift.seed, Math.floor(id / everyday.length), shift.stage)
}

export function collectibleDesign(item: Item, seed: number, batch = 0, stage?: Shift['stage']): Design {
  const design = packaging(item, seed, batch)
  const collectible = item + design.tier
  if (isCollectible(collectible)) {
    const spec: CollectibleSpec = collectibles[collectible]
    const allowed = stage ? eligible(collectible, stage) : spec.stage === undefined && spec.chapter === undefined
    if (!allowed) return edition(item, 'Normal')
  }
  return design
}

export function nextHuntMark(current: number, id: Collectible, shift: Shift): number {
  return shift.status === 'won' && shift.stage && eligible(id, shift.stage) ? Math.min(3, current + 1) : current
}

export function huntRoutes(id: Collectible, stages: NonNullable<Shift['stage']>[], unlocked: number) {
  const spec: CollectibleSpec = collectibles[id]
  const routes = stages.filter((stage) => stage.index <= unlocked && eligible(id, stage))
  const preferred = routes.find((stage) => stage.number === spec.suggested)
  return preferred ? [preferred, ...routes.filter((stage) => stage !== preferred)] : routes
}
