import { portrait, type Character } from '../characters/portraits'
import { t } from '../localization/i18n'

type Local = 'ken' | 'aoi' | 'miki' | 'ren' | 'yui' | 'tetsu' | 'sora'
export type ChapterActor = Character | Local
type Point = readonly [x: number, y: number]
type Route = readonly [start: Point, end: Point]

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

const meetingPoints: ReadonlyArray<readonly [gomi: Point, host: Point, prop: Point]> = [
  [[37, 86], [68, 77], [53, 80]], // shrine path
  [[40, 86], [69, 78], [55, 81]], // shop pavement
  [[42, 89], [63, 75], [52, 82]], // between desks
  [[42, 90], [70, 79], [55, 83]], // supermarket aisle
  [[36, 86], [69, 81], [52, 84]], // yellow platform line
  [[38, 89], [66, 76], [52, 81]], // festival square
  [[36, 90], [66, 77], [51, 82]], // loading bay
  [[39, 90], [68, 79], [53, 83]], // lab aisle
]

function routeStyle([start, end]: Route) {
  return '--from-x:' + start[0] + '%;--from-y:' + start[1] + '%;--x:' + end[0] + '%;--y:' + end[1] + '%'
}

function actorSprite(id: ChapterActor, role: 'gomi' | 'companion', route: Route) {
  const local = id in locals ? locals[id as Local] : undefined
  const head = local ? '<span class="chapter-local-head"></span>' : portrait(id as Character)
  const shirt = local?.shirt ?? outfits[id as Character]
  const colors = ';--shirt:' + shirt + ';--hair:' + (local?.hair ?? '#252735')
  const tag = id === 'hana' ? '<span class="chapter-name">' + t('Hana') + '</span>' : ''
  return '<div class="chapter-actor chapter-' + role + '" data-actor="' + id + '" style="' + routeStyle(route) + colors + '">' +
    '<span class="chapter-actor-shadow"></span><span class="chapter-feet"></span>' +
    '<span class="chapter-coat"></span><div class="chapter-head">' + head + '</div>' + tag + '</div>'
}

export function stageChapterShot(chapter: number, shot: number, host: ChapterActor, guest: ChapterActor | undefined,
  prop: string, sprite: string, gomiSpeaks: boolean) {
  const [gomi, neighbor, focus] = meetingPoints[chapter]
  const closer: Point = [gomi[0] + 7, gomi[1] - 4]
  const stepBack: Point = [neighbor[0] + 5, neighbor[1] + 4]
  const gomiRoute: Route = shot === 0 ? [[gomi[0] - 15, 99], gomi] : [gomi, closer]
  const hostRoute: Route = guest
    ? [[neighbor[0] + 15, 94], neighbor]
    : shot === 0 ? [[neighbor[0] + 8, neighbor[1] - 7], neighbor] : [stepBack, neighbor]
  const propStart: Point = prop === 'cans' && chapter === 0 ? [focus[0], 58] : focus
  const propRoute: Route = [propStart, focus]
  return {
    markup: '<div class="chapter-effect"></div>' +
      actorSprite(guest ?? host, 'companion', hostRoute) +
      actorSprite('cat', 'gomi', gomiRoute) +
      '<div class="chapter-moving-prop" data-prop="' + prop + '" style="' + routeStyle(propRoute) + '">' +
      '<svg class="chapter-prop" viewBox="0 0 24 24" shape-rendering="crispEdges">' + sprite + '</svg></div>',
    speakerX: gomiSpeaks ? gomiRoute[1][0] : hostRoute[1][0],
  }
}
