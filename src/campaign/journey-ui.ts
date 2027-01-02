import { t } from '../localization/i18n'
import { coinReward } from './economy'
import { forecast, routeEvent } from '../game/events'
import { guest } from '../game/visitors'
import { characterLine } from '../characters/cast'
import { chapters, stages, journey } from './journey'
import { drawWorld, pins } from './world'
import { chapterCutscene } from './chapter-cutscene'
import { stageStory } from './journey-story-art'
import './journey.css'

export function campaignMap(
  root: HTMLElement,
  trip: ReturnType<typeof journey>,
  play: (index: number) => void,
) {
  const dialog = root.querySelector<HTMLDialogElement>('#journey')!
  const get = (s: string) => dialog.querySelector<HTMLElement>(s)!
  const map = get('.atlas')
  const canvas = dialog.querySelector('canvas')!
  const go = get('#depart') as HTMLButtonElement
  const watch = get('#watch-chapter') as HTMLButtonElement
  const cutscene = chapterCutscene(root)
  const speech = get('.speech')
  speech.setAttribute('aria-live', 'polite')
  let selected = 0
  const nodes = pins.map(([x, y], i) => {
    const b = document.createElement('button')
    b.style.left = x + '%'
    b.style.top = y + '%'
    b.textContent = String(i + 1)
    b.setAttribute('aria-label', t(chapters[i][0]))
    b.onclick = () => visit(i * 5 + Math.max(0, Math.min(4, trip.unlocked() - i * 5)))
    map.append(b)
    return b
  })
  function render(index: number) {
    selected = index
    const stage = trip.briefing(index),
      chapter = stage.chapter
    const [name, ja, who] = chapters[chapter]
    const limit = trip.unlocked()
    const record = trip.records[index]
    const earned = trip.records.reduce((n, r) => n + r.stars, 0)
    const cleared = trip.records.filter((r) => r.stars).length
    get('.passport').textContent = cleared + '/40  ·  ★ ' + earned + '/120'
    get('.town').textContent = t(name)
    get('.town-ja').textContent = ja
    speech.hidden = index > limit
    speech.replaceChildren()
    if (!speech.hidden) {
      speech.append(stageStory(chapter, index % 5, who))
      const visitor = guest(index)
      const tips: Record<number, string> = {
        1: 'Choose Newspapers for the tied bundle.',
        2: 'Empty the tea bottle first, then rinse it.',
        12: 'Rinse the carton, open it with scissors, then flatten it with the press.',
        16: 'Check the return mark on tall bottles.',
        19: 'Check the return mark on tall bottles.',
        36: 'Vials need two stabilizer cycles.',
        37: 'Remove the pod lid first. The egg goes to Biohazard.',
        38: 'Start stabilizing both benches before each 20-second pulse.',
      }
      if (visitor) {
        const trick =
          visitor === 'crow'
            ? 'Tap Shoo within 6s or I borrow a parcel for 3s. Fair trade, right?'
            : 'I hid a parcel. Tap Reveal, then load it as usual. No peeking!'
        speech.insertAdjacentHTML('beforeend', characterLine(visitor, trick))
      }
      const warning = forecast(index)
      if (warning) {
        const notice = document.createElement('div')
        notice.className = 'forecast'
        notice.textContent = t(warning)
        speech.append(notice)
      }
      if (tips[index]) {
        const tip = document.createElement('p')
        tip.className = 'story-tip'
        tip.textContent = t(tips[index])
        speech.append(tip)
      }
    }
    drawWorld(canvas, chapter)
    nodes.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i === chapter))
      b.className = i * 5 > limit ? 'locked-pin' : trip.records[i * 5 + 4].stars ? 'cleared-pin' : ''
    })
    const stops = get('.stops')
    stops.replaceChildren()
    for (let i = chapter * 5; i < chapter * 5 + 5; i++) {
      const b = document.createElement('button')
      const stars = trip.records[i].stars
      b.setAttribute('aria-pressed', String(index === i))
      b.setAttribute('aria-label', stages[i].number + ' ' + t(stages[i].name))
      b.innerHTML =
        stages[i].number +
        '<small>' +
        (i > limit ? t('Locked') : '★'.repeat(stars) + '☆'.repeat(3 - stars)) +
        '</small>'
      b.onclick = () => {
        render(i)
        const activeStop = stops.children[i % 5] as HTMLButtonElement
        activeStop.focus()
      }
      stops.append(b)
    }
    get('.mission').textContent = stage.finale ? t('Finale · {stage}', { stage: t(stage.name) }) : t(stage.name)
    get('.orders').textContent =
      t('Sort all {count} in {seconds}s.', { count: stage.orders.length, seconds: stage.limit }) +
      (stage.streak ? ' ' + t('Reach a {count} combo.', { count: stage.streak }) : '') +
      (stage.finale ? ' ' + t('Max 2 mistakes.') : '') +
      (chapter === 7 ? ' ' + t('Stabilize before each 20s pulse.') : '')
    get('.bonus').textContent = t('★ Clear   ★ No mistakes   ★ Finish in {seconds}s', { seconds: stage.par })
    get('.best-run').textContent = record.stars
      ? t('Best {seconds}s · {score} pts', { seconds: record.time, score: record.score })
      : index > limit
        ? t('Clear {stage} to unlock.', { stage: stages[index - 1].number })
        : ''
    if (index <= limit) {
      const factor = routeEvent(stage)?.kind === 'festival' ? 2 : 1
      const low = coinReward(index, 1, record.stars) * factor
      const high = coinReward(index, 3, record.stars) * factor
      const amount = low === high ? String(low) : low + '–' + high
      get('.best-run').textContent +=
        (record.stars ? ' · ' + t('Replay') : t('Clear')) + ' ' +
        t(high === 1 ? '+{amount} coin' : '+{amount} coins', { amount })
    }
    watch.hidden = chapter * 5 > limit
    watch.textContent = t('Watch intro')
    go.disabled = index > limit
    go.textContent = go.disabled
      ? t('Locked')
      : trip.hasRun(index)
        ? t('Resume stage')
        : record.stars
          ? t('Replay stage')
          : t('Start stage')
  }
  function visit(index: number) {
    render(index)
    const chapter = stages[index].chapter
    const first = chapter * 5
    if (first <= trip.unlocked() && !trip.records[first].stars && !trip.hasRun(first) && !cutscene.seen(chapter))
      cutscene.open(chapter, true)
  }
  watch.onclick = () => cutscene.open(stages[selected].chapter)
  go.onclick = () => {
    dialog.close()
    play(selected)
  }
  get('.return').onclick = () => dialog.close()
  return {
    dialog,
    cutscene: cutscene.dialog,
    open(index?: number) {
      const current = trip.session.snapshot
      dialog.showModal()
      visit(index ?? (current.status === 'running' ? current.stage!.index : trip.unlocked()))
      dialog.scrollTop = 0
    },
    label() {
      const current = trip.session.snapshot
      const stage = current.status === 'running' ? current.stage! : stages[trip.unlocked()]
      root.querySelector('#journey-label')!.textContent = trip.records[39].stars
        ? t('Journey complete · Chase 120 stars')
        : stage.number + ' · ' + t(chapters[stage.chapter][0])
    },
  }
}
