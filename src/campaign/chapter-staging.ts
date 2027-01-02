import { chapterProps } from './chapter-scenes'
import { portrait, type Character } from '../characters/portraits'
import { t } from '../localization/i18n'

type Local = 'ken' | 'aoi' | 'miki' | 'ren' | 'yui' | 'tetsu' | 'sora'
export type ChapterActor = Character | Local
type Prop = keyof typeof chapterProps
type Subject = ChapterActor | Prop
type Point = readonly [x: number, y: number]
type Action = 'walk' | 'look' | 'shrug' | 'reach' | 'flutter' | 'slide' | 'rattle' | 'knock' | 'blink'
type Placement = readonly [subject: Subject, point: Point, hidden?: boolean]
type Cue = readonly [subject: Subject, action: Action, point?: Point]
interface Scene {
  mood: string
  cast: readonly ChapterActor[]
  positions: readonly Placement[]
  beats: readonly (readonly Cue[])[]
}

const locals = {
  ken: { hair: '#3d2a25', shirt: '#276f57' },
  aoi: { hair: '#3a2c51', shirt: '#415f9d' },
  miki: { hair: '#783d39', shirt: '#c88b4e' },
  ren: { hair: '#234854', shirt: '#295d73' },
  yui: { hair: '#3e304b', shirt: '#b14a67' },
  tetsu: { hair: '#88563a', shirt: '#70795c' },
  sora: { hair: '#667187', shirt: '#ccdedb' },
} as const

const outfits: Record<Character, string> = {
  cat: '#278c77',
  hana: '#47698a',
  granny: '#a64c70',
  crow: '#434568',
  robot: '#76c5cf',
  tanuki: '#a46a45',
}

const scenes: readonly Scene[] = [
  {
    mood: 'blossoms', cast: ['cat', 'hana'],
    positions: [['cat', [28, 88]], ['hana', [68, 79]], ['kimono', [54, 82]]],
    beats: [
      [['cat', 'walk', [37, 87]], ['kimono', 'slide', [62, 75]], ['hana', 'reach']],
      [['cat', 'look']],
      [['hana', 'shrug'], ['kimono', 'slide', [68, 77]]],
      [['hana', 'reach'], ['cat', 'walk', [45, 88]]],
    ],
  },
  {
    mood: 'street', cast: ['cat', 'ken', 'crow'],
    positions: [['cat', [39, 87]], ['ken', [65, 80]], ['crow', [89, 74]], ['spool', [57, 83]], ['button', [81, 90]]],
    beats: [
      [['ken', 'reach']],
      [['crow', 'flutter', [72, 82]], ['spool', 'slide', [75, 76]], ['button', 'slide', [58, 88]]],
      [['ken', 'look'], ['cat', 'shrug']],
    ],
  },
  {
    mood: 'paper', cast: ['cat', 'aoi'],
    positions: [['cat', [39, 94]], ['aoi', [60, 77]], ['cartons', [51, 77]]],
    beats: [
      [['aoi', 'look'], ['cartons', 'rattle']],
      [['cat', 'walk', [45, 87]]],
      [['aoi', 'shrug'], ['cartons', 'slide', [56, 82]]],
    ],
  },
  {
    mood: 'shelves', cast: ['cat', 'miki'],
    positions: [['cat', [42, 88]], ['miki', [69, 80]], ['jars', [55, 82]]],
    beats: [
      [['miki', 'reach']],
      [['cat', 'look'], ['jars', 'rattle']],
      [['miki', 'shrug'], ['jars', 'slide', [58, 86]]],
    ],
  },
  {
    mood: 'train', cast: ['cat', 'ren'],
    positions: [['cat', [36, 85]], ['ren', [69, 81]], ['ticket', [65, 74]], ['stub', [65, 74], true]],
    beats: [
      [['ren', 'reach'], ['ticket', 'slide', [45, 83]]],
      [['cat', 'look']],
      [['ren', 'reach'], ['stub', 'slide', [39, 80]]],
    ],
  },
  {
    mood: 'fireworks', cast: ['cat', 'hana', 'yui'],
    positions: [['cat', [35, 92]], ['hana', [53, 87]], ['yui', [73, 79]], ['kimono', [66, 63]]],
    beats: [
      [['yui', 'reach'], ['kimono', 'rattle']],
      [['hana', 'walk', [58, 84]]],
      [['yui', 'shrug'], ['cat', 'look']],
    ],
  },
  {
    mood: 'press', cast: ['cat', 'tetsu'],
    positions: [['cat', [37, 88]], ['tetsu', [65, 78]], ['handheld', [57, 85]], ['kimono', [48, 76]]],
    beats: [
      [['tetsu', 'reach']],
      [['cat', 'look'], ['handheld', 'blink']],
      [['tetsu', 'look'], ['handheld', 'rattle']],
    ],
  },
  {
    mood: 'pulse', cast: ['cat', 'sora'],
    positions: [['cat', [36, 88]], ['sora', [68, 79]], ['egg', [57, 78]], ['cotton', [42, 86]]],
    beats: [
      [['egg', 'knock'], ['sora', 'look']],
      [['cat', 'reach'], ['cotton', 'slide', [54, 71]]],
      [['sora', 'shrug']],
    ],
  },
]

const speakers: Record<string, ChapterActor> = {
  'Gomi-chan': 'cat',
  Hana: 'hana',
  Ken: 'ken',
  Karasu: 'crow',
  Aoi: 'aoi',
  Miki: 'miki',
  Ren: 'ren',
  Yui: 'yui',
  Tetsu: 'tetsu',
  'Dr. Sora': 'sora',
}

function actorSprite(id: ChapterActor) {
  const local = id in locals ? locals[id as Local] : undefined
  const head = local ? '<span class="chapter-local-head"></span>' : portrait(id as Character)
  const shirt = local?.shirt ?? outfits[id as Character]
  const colors = '--shirt:' + shirt + ';--hair:' + (local?.hair ?? '#252735')
  const tag = id === 'hana' ? '<span class="chapter-name">' + t('Hana') + '</span>' : ''
  return '<div class="chapter-actor chapter-' + (id === 'cat' ? 'gomi' : 'companion') + '" data-actor="' + id + '" style="' + colors + '">' +
    '<span class="chapter-actor-shadow"></span><span class="chapter-feet"></span>' +
    '<span class="chapter-coat"></span><div class="chapter-head">' + head + '</div>' + tag + '</div>'
}

function place(element: HTMLElement, [x, y]: Point) {
  element.style.setProperty('--x', x + '%')
  element.style.setProperty('--y', y + '%')
}

export function stageChapter(art: HTMLElement, chapter: number) {
  const scene = scenes[chapter]
  art.dataset.motion = scene.mood
  art.innerHTML = '<div class="chapter-effect"></div>' + scene.cast.map(actorSprite).join('') +
    scene.positions.filter(([id]) => id in chapterProps).map(([id]) =>
      '<div class="chapter-moving-prop" data-prop="' + id + '"><svg class="chapter-prop" viewBox="0 0 24 24" shape-rendering="crispEdges">' +
      chapterProps[id as Prop] + '</svg></div>').join('')

  const subjects = new Map<Subject, { element: HTMLElement; point: Point }>(scene.positions.map(([id, point, hidden]) => {
    const element = art.querySelector<HTMLElement>('[data-actor="' + id + '"], [data-prop="' + id + '"]')!
    place(element, point)
    element.hidden = hidden ?? false
    return [id, { element, point }] as const
  }))
  return (beat: number, speaker: string) => {
    art.dataset.beat = String(beat)
    for (const { element } of subjects.values()) delete element.dataset.cue
    for (const [id, action, to] of scene.beats[beat]) {
      const subject = subjects.get(id)!
      if (to) {
        subject.element.style.setProperty('--from-x', subject.point[0] + '%')
        subject.element.style.setProperty('--from-y', subject.point[1] + '%')
        subject.point = to
        place(subject.element, to)
      }
      subject.element.hidden = false
      subject.element.dataset.cue = action
    }
    return subjects.get(speakers[speaker])?.point[0] ?? 50
  }
}
