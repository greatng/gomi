import { coinReward } from './economy'
import { forecast, routeEvent } from './events'
import { guest } from './visitors'
import { characterLine } from './cast'
import { chapters, stages, journey } from './journey'
import { drawWorld, pins } from './world'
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
  const speech = get('.speech')
  speech.setAttribute('aria-live', 'polite')
  let selected = 0
  const nodes = pins.map(([x, y], i) => {
    const b = document.createElement('button')
    b.style.left = x + '%'
    b.style.top = y + '%'
    b.textContent = String(i + 1)
    b.setAttribute('aria-label', chapters[i][0])
    b.onclick = () => render(i * 5 + Math.max(0, Math.min(4, trip.unlocked() - i * 5)))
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
    get('.town').textContent = name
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
        notice.textContent = warning
        speech.append(notice)
      }
      if (tips[index]) {
        const tip = document.createElement('p')
        tip.className = 'story-tip'
        tip.textContent = tips[index]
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
      b.setAttribute('aria-label', stages[i].number + ' ' + stages[i].name)
      b.innerHTML =
        stages[i].number +
        '<small>' +
        (i > limit ? 'Locked' : '★'.repeat(stars) + '☆'.repeat(3 - stars)) +
        '</small>'
      b.onclick = () => {
        render(i)
        const activeStop = stops.children[i % 5] as HTMLButtonElement
        activeStop.focus()
      }
      stops.append(b)
    }
    get('.mission').textContent = (stage.finale ? 'Finale · ' : '') + stage.name
    get('.orders').textContent =
      'Sort all ' +
      stage.orders.length +
      ' in ' +
      stage.limit +
      's.' +
      (stage.streak ? ' Reach a ' + stage.streak + ' combo.' : '') +
      (stage.finale ? ' Max 2 mistakes.' : '') +
      (chapter === 7 ? ' Stabilize before each 20s pulse.' : '')
    get('.bonus').textContent = '★ Clear   ★ No mistakes   ★ Finish in ' + stage.par + 's'
    get('.best-run').textContent = record.stars
      ? 'Best ' + record.time + 's · ' + record.score + ' pts'
      : index > limit
        ? 'Clear ' + stages[index - 1].number + ' to unlock.'
        : ''
    if (index <= limit) {
      const factor = routeEvent(stage)?.kind === 'festival' ? 2 : 1
      const low = coinReward(index, 1, record.stars) * factor
      const high = coinReward(index, 3, record.stars) * factor
      const amount = low === high ? String(low) : low + '–' + high
      get('.best-run').textContent +=
        (record.stars ? ' · Replay ' : 'Clear ') + '+' + amount + (high === 1 ? ' coin' : ' coins')
    }
    go.disabled = index > limit
    go.textContent = go.disabled
      ? 'Locked'
      : trip.hasRun(index)
        ? 'Resume stage'
        : record.stars
          ? 'Replay stage'
          : 'Start stage'
  }
  go.onclick = () => {
    dialog.close()
    play(selected)
  }
  get('.return').onclick = () => dialog.close()
  return {
    dialog,
    open(index?: number) {
      const current = trip.session.snapshot
      render(index ?? (current.status === 'running' ? current.stage!.index : trip.unlocked()))
      dialog.showModal()
      dialog.scrollTop = 0
    },
    label() {
      const current = trip.session.snapshot
      const stage = current.status === 'running' ? current.stage! : stages[trip.unlocked()]
      root.querySelector('#journey-label')!.textContent = trip.records[39].stars
        ? 'Journey complete · Chase 120 stars'
        : stage.number + ' · ' + chapters[stage.chapter][0]
    },
  }
}
