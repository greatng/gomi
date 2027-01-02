import { t } from '../localization/i18n'
import { portrait, type Character } from './portraits'
import type { Shift } from '../game/shift'
import './cast.css'

export const cast: Record<Character, [string, string, string]> = {
  cat: [
    'Gomi-chan',
    'ゴミちゃん',
    'I was hired for my paws. Tap a piece and then its bin, or drag it until the bin lights up.',
  ],
  hana: [
    'Hana',
    'ハナ',
    'I run the Sakura Village parade. The cans have applied to march again. I’ve forwarded their paperwork to you.',
  ],
  granny: [
    'Obaachan',
    'おばあちゃん',
    'I’ve been sorting since before that robot had wheels. Open the Discovery Manual for a refresher on any item you’ve found.',
  ],
  crow: [
    'Karasu',
    'カラス',
    'Six seconds, then it’s MINE! Tap Shoo on the belt or wait three seconds for me to bring it back.',
  ],
  tanuki: [
    'Tanuki',
    'タヌキ',
    'Is that a lunch box or a very convincing leaf? Tap Reveal on the belt to uncover my mystery parcel, then load it as usual.',
  ],
  robot: [
    'Bunbetsu-kun',
    '分別くん',
    'My hobby is counting. My other hobby is counting faster. Check your shift report for a tip on the next star.',
  ],
}
export function characterLine(id: Character, text: string) {
  return `<div class="neighbor ${id}">${portrait(id)}<div><b>${t(cast[id][0])}</b><small lang="ja">${cast[id][1]}</small><p>${t(text)}</p></div></div>`
}
export function introduceCast(root: HTMLElement) {
  const dialog = root.querySelector<HTMLDialogElement>('#neighbors')!
  dialog.querySelector('.roster')!.innerHTML = (Object.keys(cast) as Character[])
    .map((id) => characterLine(id, cast[id][2]))
    .join('')
  root.querySelector<HTMLButtonElement>('#meet')!.onclick = () => {
    dialog.showModal()
    dialog.scrollTop = 0
  }
  dialog.querySelector('button')!.onclick = () => dialog.close()
  root.querySelector('#menu h2')!.insertAdjacentHTML('afterbegin', portrait('cat'))
  root
    .querySelector('#manual .odds')!
    .insertAdjacentHTML(
      'afterend',
      characterLine(
        'granny',
        'Look for the return mark on big bottles. The size alone won’t tell you where they go.',
      ),
    )
}
export function verdict(s: Shift) {
  const stage = s.stage
  const line = s.lost
    ? 'Conveyor jam detected. Open a free bench before the warning expires.'
    : s.status === 'lost' && stage?.finale && (s.mistakes ?? 0) > 2
      ? 'Third mistake detected. Open the manual when you need a reminder.'
      : stage && s.done === s.total && (s.peak ?? 0) < stage.streak
        ? 'Your streak fell short. Build it early with consecutive correct moves.'
        : s.status === 'lost'
          ? 'My clock won this round. Try sorting on one bench while the other rinses.'
          : s.stars === 3
            ? 'Three stars! Recalculating… Still three. Excellent.'
            : stage && s.mistakes
              ? 'For another star, finish without a sorting mistake.'
              : stage
                ? t('Try the second bench to finish in {seconds} seconds.', { seconds: stage.par })
                : 'A cleaner belt means more deliveries. Try for all 18!'
  const quip = s.status === 'lost'
    ? 'Incident report filed. The conveyor has declined to comment.'
    : s.stars === 3
      ? 'I am printing your certificate. The printer requests a certificate of its own.'
      : 'I have placed your score on the fridge. The fridge has asked to remain neutral.'
  return characterLine('robot', t(quip) + ' ' + t(line))
}
