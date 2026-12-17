import { newSeed, validShift } from './arcade-save.ts'
import { localSession } from './session.ts'
import { reduceShift, startShift, type Command, type Shift } from './shift.ts'

export type District = 'midori' | 'lab'
export const districtNames = { midori: 'Midori Park', lab: 'District 13' }

export function districtRules(district: District) {
  return (previous: Shift, command: Command) => {
    const event = reduceShift(
      previous,
      command.type === 'restart' ? { ...command, original: district === 'lab' } : command,
    )
    const s = event.shift
    if (previous.status !== 'running' || s.status === 'ready' || event.effect === 'blocked') return event
    const park = district === 'midori'
    // Park deliveries reward clearing one bench while the other is being washed.
    const parallel = park && event.effect === 'sort' && s.sink && s.sink.slot !== s.active
    // A containment pulse checks both benches, including the one off screen.
    const pulse =
      !park &&
      command.type === 'tick' &&
      s.status === 'running' &&
      Math.floor(previous.elapsed / 20) < Math.floor(s.elapsed / 20)
    if (!parallel && !pulse) return event
    const exposed =
      pulse && s.benches.some((b) => b && !b.state.complete && !b.state.washed && b.id !== s.sink?.id)
    const score = s.score + (parallel ? 200 : exposed ? 0 : 350)
    const best = Math.max(score, s.best)
    const combo = exposed ? 0 : s.combo
    const benches = s.benches.map((b) => b && { ...b, state: { ...b.state, score, combo, best } })
    return {
      ...event,
      shift: { ...s, score, best, combo, benches, fever: exposed ? 0 : s.fever },
      message: parallel
        ? 'Teamwork +200! ' + event.message
        : exposed
          ? 'Pulse! Unstable item broke the combo.'
          : 'Pulse cleared! +350',
    }
  }
}

export function districtSession(district: District) {
  const key = 'gomi.district.' + district
  let initial = startShift(newSeed(), 0, district === 'lab')
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (validShift(saved)) initial = saved
  } catch {}
  const session = localSession(initial, districtRules(district))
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
