import { cabinetRules } from './cabinet.ts'
import type { Collectible } from '../collection/collectibles.ts'
import { levels } from '../game/sorting.ts'
import { newSeed } from '../game/arcade-save.ts'
import { localSession } from '../game/session.ts'
import { startInfinite, type Command, type Shift, type Transition } from '../game/shift.ts'

export function startLunchpocalypse(seed: number, equipped?: Collectible, best = 0): Shift {
  const shift = startInfinite(seed, best)
  if (equipped) shift.cabinet = { scenario: 'standard', equipped, used: false }
  return shift
}

function advanceEvents(transition: Transition): Transition {
  const shift = transition.shift
  if (shift.status !== 'running') return transition
  const elapsed = shift.elapsed
  if (elapsed >= 60 && elapsed < 90 && !shift.event) {
    const paper = shift.queue.find((delivery) => levels[delivery.level].item === 'news')
    if (paper) return { ...transition, shift: {
      ...shift, event: { kind: 'rain', paper: paper.id, protected: false, arrived: elapsed },
    } }
  }
  if (elapsed === 90)
    return { ...transition, shift: { ...shift, event: { kind: 'water', charges: 2, refillAt: 0 } } }
  if (elapsed === 120 && shift.event?.kind === 'water')
    return { ...transition, shift: { ...shift, event: undefined } }
  if (elapsed === 150)
    return { ...transition, shift: {
      ...shift, event: { kind: 'outage', startsAt: elapsed, endsAt: elapsed + 12 },
    } }
  return transition
}

export function lunchpocalypseRules(shift: Shift, command: Command) {
  if (command.type !== 'tick') return cabinetRules(shift, command)
  let result: Transition = { shift, effect: 'tick', message: '' }
  const seconds = Math.min(180, Math.floor(command.seconds ?? 1))
  for (let count = 0; count < seconds && result.shift.status === 'running'; count++)
    result = advanceEvents(cabinetRules(result.shift, { type: 'tick' }))
  return result
}

export function createInfiniteSession(equipped: () => Collectible | undefined, resume?: Shift) {
  const key = (assisted: boolean) => assisted ? 'gomi.infinite.assisted.best' : 'gomi.infinite.best'
  function best(assisted: boolean) {
    try {
      const value = Number(localStorage.getItem(key(assisted)))
      if (Number.isSafeInteger(value) && value >= 0) return value
    } catch {}
    return 0
  }
  const initialLoadout = equipped()
  const session = localSession(resume ?? startLunchpocalypse(newSeed(), initialLoadout, best(!!initialLoadout)), (shift, command) => {
    if (command.type === 'retry' || command.type === 'restart') {
      const loadout = command.type === 'retry' ? shift.cabinet?.equipped : equipped()
      const seed = command.type === 'retry' ? shift.seed : command.seed
      return { shift: startLunchpocalypse(seed, loadout, best(!!loadout)), effect: 'start', message: '' }
    }
    return lunchpocalypseRules(shift, command)
  })
  session.subscribe(({ shift }) => {
    const assisted = !!shift.cabinet
    if (shift.best <= best(assisted)) return
    try { localStorage.setItem(key(assisted), String(shift.best)) } catch {}
  })
  return session
}
