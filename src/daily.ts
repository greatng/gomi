import { validShift } from './arcade-save'
import { localSession } from './session'
import { startShift, type Shift } from './shift'

export function dailyChallenge() {
  const date = new Date().toISOString().slice(0, 10)
  const seed = Number(date.replaceAll('-', ''))
  const key = 'gomi.daily.' + date
  let state = startShift(seed)
  let first: number | undefined
  try {
    const record = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (record && validShift(record.state) && record.state.seed === seed) {
      state = record.state
      if (Number.isSafeInteger(record.first)) first = record.first
    }
  } catch {}
  const session = localSession(state)
  session.subscribe(({ shift }) => {
    if (shift.status === 'won' || shift.status === 'lost') first ??= shift.score
    try {
      localStorage.setItem(key, JSON.stringify({ state: shift, first }))
    } catch {}
  })
  return {
    date,
    session,
    summary: (s: Shift) => date + ' · ' + s.done + '/' + s.total + ' sorted · First score ' + first,
  }
}

export async function copyResult(s: Shift, title: string) {
  const text =
    'ゴミ Gomi · ' +
    title +
    '\n' +
    '★'.repeat(s.stars) +
    '☆'.repeat(3 - s.stars) +
    ' · ' +
    s.score +
    ' pts · ' +
    s.done +
    '/' +
    s.total +
    ' sorted\n#GomiGame'
  const button = document.querySelector<HTMLButtonElement>('#share')!
  try {
    await navigator.clipboard.writeText(text)
    button.textContent = 'Copied!'
    setTimeout(() => (button.textContent = 'Copy result'), 1600)
  } catch {
    window.prompt('Copy your shift report', text)
  }
}
