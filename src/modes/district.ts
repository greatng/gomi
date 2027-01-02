import { newSeed, validShift } from '../game/arcade-save.ts'
import { localSession } from '../game/session.ts'
import { reduceShift, startShift, type Command, type Shift } from '../game/shift.ts'

export function districtRules(previous: Shift, command: Command) {
  const event = reduceShift(previous, command.type === 'restart' ? { ...command, original: true } : command)
  const s = event.shift
  // A containment pulse checks both benches, including the one off screen.
  const pulse =
    previous.status === 'running' &&
    event.effect !== 'blocked' &&
    command.type === 'tick' &&
    s.status === 'running' &&
    Math.floor(previous.elapsed / 20) < Math.floor(s.elapsed / 20)
  if (!pulse) return event
  const exposed = s.benches.some((b) => b && !b.state.complete && !b.state.washed && b.id !== s.sink?.id)
  const score = s.score + (exposed ? 0 : 350)
  const best = Math.max(score, s.best)
  const combo = exposed ? 0 : s.combo
  const benches = s.benches.map((b) => b && { ...b, state: { ...b.state, score, combo, best } })
  return {
    ...event,
    shift: { ...s, score, best, combo, benches, fever: exposed ? 0 : s.fever },
    message: exposed ? 'Pulse! Unstable item broke the combo.' : 'Pulse cleared! +350',
  }
}

export function districtSession() {
  const key = 'gomi.district.lab'
  let initial = startShift(newSeed(), 0, true)
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (validShift(saved)) initial = saved
  } catch {}
  const session = localSession(initial, districtRules)
  session.subscribe(({ shift }) => {
    try {
      localStorage.setItem(key, JSON.stringify(shift))
    } catch {}
  })
  return session
}

export function medals(name: string, stars = 0) {
  const key = 'gomi.stars.' + name
  let record = stars
  try {
    record = Math.max(record, Number(localStorage.getItem(key)) || 0)
    if (stars) localStorage.setItem(key, String(record))
  } catch {}
  return '★'.repeat(Math.min(record, 3)) + '☆'.repeat(Math.max(0, 3 - record))
}
