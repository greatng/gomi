import { validShift } from './arcade-save'
import { localSession } from './session'
import { startShift, type Shift } from './shift'

export const utcDay = () => new Date().toISOString().slice(0, 10)

export function dailyChallenge(date = utcDay()) {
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
