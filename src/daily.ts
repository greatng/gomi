import { validShift } from './arcade-save'
import { localSession } from './session'
import { reduceShift, startShift, type Command, type Shift } from './shift'

export const utcDay = () => new Date().toISOString().slice(0, 10)

export function dailyChallenge(date = utcDay()) {
  const seed = Number(date.replaceAll('-', ''))
  const key = 'gomi.daily.' + date
  let state = startShift(seed)
  let first: number | undefined
  let recording = true
  let commands: Command[] = []
  try {
    const record = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (record && validShift(record.state) && record.state.seed === seed) {
      state = record.state
      if (Number.isSafeInteger(record.first)) first = record.first
      if (Array.isArray(record.commands) && record.commands.length <= 2048) commands = record.commands
      else recording = !state.started && first === undefined
      if (record.recording === false) recording = false
    }
  } catch {}
  const session = localSession(state, (previous, command) => {
    const transition = reduceShift(previous, command)
    if (first === undefined && recording && transition.shift !== previous) {
      if (commands.length >= 2048 || !['tick', 'pick', 'focus', 'move'].includes(command.type)) {
        recording = false
        commands = []
      } else commands.push(command)
    }
    return transition
  })
  session.subscribe(({ shift }) => {
    if (shift.status === 'won' || shift.status === 'lost') first ??= shift.score
    try {
      localStorage.setItem(key, JSON.stringify({ state: shift, first, commands, recording }))
    } catch {}
  })
  return {
    date,
    get entry() {
      return first !== undefined && recording && commands.length ? { date, commands } : undefined
    },
    session,
    summary: (s: Shift) => date + ' · ' + s.done + '/' + s.total + ' sorted · First score ' + first,
  }
}
