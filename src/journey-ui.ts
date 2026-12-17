import { chapters, stages, journey } from './journey'
import { drawWorld, pins } from './world'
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
    const stage = stages[index],
      chapter = stage.chapter
    const [name, ja, who, quote] = chapters[chapter]
    const limit = trip.unlocked()
    const record = trip.records[index]
    const earned = trip.records.reduce((n, r) => n + r.stars, 0)
    const cleared = trip.records.filter((r) => r.stars).length
    get('.passport').textContent = cleared + '/40  ·  ★ ' + earned + '/120'
    get('.town').textContent = name
    get('.town-ja').textContent = ja
    get('.speaker').textContent = who
    get('.quote').textContent = stage.finale
      ? [
          'One more picnic before the petals fall. Keep that streak alive!',
          'Last order! I’ll lock the door when you clear the belt.',
          'The bell is ringing. Can you beat it with the press?',
          'Final markdowns! Watch for the return mark on the tall bottles.',
          'Last train! Clear space before the next crowd arrives.',
          'Save a spoon for me. The grand finale starts now!',
          'Last batch! Sort every battery before the whistle.',
          'The last pulse is coming. Let’s get everyone home.',
        ][chapter]
      : quote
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
      b.onclick = () => render(i)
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
