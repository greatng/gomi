import { waveAt } from './infinite.ts'
import type { Shift } from './shift'

export interface ShareDataModel {
  heading: string
  joke: string
  stats: [string, string][]
  icons: string[]
  caption: string
  url: string
}

export function playLink(address: string) {
  const { protocol, hostname, origin, pathname } = new URL(address)
  if (
    !['https:', 'http:'].includes(protocol) ||
    !hostname.includes('.') ||
    /(^|\.)(localhost|local|internal)$|^[\d.]+$/.test(hostname)
  )
    return ''
  return origin + pathname
}

function card(
  heading: string,
  joke: string,
  stats: ShareDataModel['stats'],
  icons: string[],
): ShareDataModel {
  const line = stats.map(([label, value]) => value + ' ' + label.toLowerCase()).join(' · ')
  return {
    heading,
    joke,
    stats,
    icons,
    caption: `GOMI ゴミ · ${heading}\n${line}\n${joke}\nCome sort trash with me! #GomiGame`,
    url: playLink(location.href),
  }
}

export function resultCard(s: Shift, mode: string, icons: string[]) {
  if (s.infinite) return card('Lunchpocalypse', 'The deliveries never stopped. How far can you go?', [
    ['Points', String(s.score)], ['Sorted', String(s.done)], ['Wave reached', String(waveAt(s.elapsed))],
  ], icons)
  const heading = s.stage ? 'Stage ' + s.stage.number + (s.status === 'won' ? ' cleared' : ' attempt') : mode
  const joke =
    s.stars === 3
      ? 'Three stars. My recycling bin is asking for an autograph.'
      : s.status === 'won'
        ? 'I took out the trash. Your move, neighborhood champ.'
        : 'The trash took me out. Think you can beat my score?'
  return card(
    heading,
    joke,
    [
      ['Points', String(s.score)],
      ['Sorted', s.done + '/' + s.total],
      ['Stars', s.stars + '/3'],
    ],
    icons,
  )
}

export function progressCard(records: { stars: number }[], icons: string[]) {
  const cleared = records.filter((r) => r.stars > 0).length
  const stars = records.reduce((n, r) => n + r.stars, 0)
  return card(
    'My Gomi journey',
    'I came for the cherry blossoms. I stayed for the trash.',
    [
      ['Stages', cleared + '/' + records.length],
      ['Stars', stars + '/' + records.length * 3],
      ['Perfect', String(records.filter((r) => r.stars === 3).length)],
    ],
    icons,
  )
}

export function collectionCard(seen: ReadonlyMap<string, number>, total: number, icons: string[]) {
  const count = (tier: string) => String([...seen.keys()].filter((id) => id.endsWith(tier)).length)
  return card(
    'My trash collection',
    seen.size
      ? 'My prized possessions belong in the bin. How about yours?'
      : 'Seeking rare trash. Will trade one very clean can.',
    [
      ['Found', seen.size + '/' + total],
      ['Legendary', count('Legendary')],
      ['Epic', count('Epic')],
    ],
    icons,
  )
}
