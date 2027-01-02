import { levels } from '../game/sorting.ts'

export const waveSeconds = 30

const opening = [
  [11, 22],
  [7, 17, 25],
  [5, 15, 23, 23],
  [4, 12, 17, 23, 23],
]
const cycle = [
  [9, 18, 25],
  [5, 11, 17, 24, 24],
  [4, 10, 15, 20, 20, 24],
]

export function waveAt(elapsed: number) {
  return Math.floor(elapsed / waveSeconds) + 1
}

function locate(index: number, schedules: number[][], startWave: number) {
  for (const [offset, slots] of schedules.entries()) {
    if (index < slots.length) {
      const wave = startWave + offset
      return { wave, at: (wave - 1) * waveSeconds + slots[index] }
    }
    index -= slots.length
  }
  throw new RangeError('Unknown delivery')
}

export function infiniteArrival(id: number) {
  const index = id - 3
  if (index < 0) return { wave: 1, at: 0 }
  if (index < 14) return locate(index, opening, 1)
  const adjusted = index - 14
  return locate(adjusted % 14, cycle, 5 + Math.floor(adjusted / 14) * cycle.length)
}

const levelFor = (item: string) => levels.findIndex((level) => level.item === item)
const starter = ['can', 'news', 'bottle'].map(levelFor)
const basic = ['can', 'news', 'bottle', 'bento', 'box'].map(levelFor)
const mixed = [...basic, ...['carton', 'onigiri', 'jar', 'yogurt'].map(levelFor)]
const full = [...mixed, ...['issho', 'pudding'].map(levelFor)]

export function infiniteParcel(seed: number, id: number) {
  const { wave } = infiniteArrival(id)
  const pool = wave < 3 ? basic : wave < 5 ? mixed : full
  let hash = Math.imul(seed ^ id, 0x9e3779b1)
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b)
  hash = (hash ^ (hash >>> 13)) >>> 0
  const level = starter[id] ?? pool[hash % pool.length]
  const dirty = wave >= 3 && hash % 5 === 0 && levels[level].bins.includes('drain')
  return { id, level, condition: dirty ? 'dirty' as const : 'standard' as const }
}

export function incomingParcel(seed: number, cursor: number) {
  const { at } = infiniteArrival(cursor)
  const first = infiniteParcel(seed, cursor)
  const next = infiniteArrival(cursor + 1).at === at ? infiniteParcel(seed, cursor + 1) : undefined
  return { at, names: next ? [levels[first.level].title, levels[next.level].title] : [levels[first.level].title] }
}

export function rushAt(elapsed: number) {
  const wave = waveAt(elapsed)
  return elapsed % waveSeconds >= 19 && (wave === 3 || wave === 4 || (wave >= 5 && (wave - 5) % 3 !== 0))
}
