import { updateVisitors, visitPhase } from '../game/visitors.ts'
import { newSeed } from '../game/arcade-save.ts'
import { levels, type Item } from '../game/sorting.ts'
import { districtRules } from '../modes/district.ts'
import { reduceShift, startShift, type Command, type Shift, type Delivery } from '../game/shift.ts'
import { localSession } from '../game/session.ts'
import { coinReward, economy, readUpgrades, type Upgrade } from './economy.ts'
import { routeEvent, truckBonus } from '../game/events.ts'

export const chapters = [
  ['Sakura Village', '桜村', 'Hana', 'The blossoms fell a little early. So did everyone’s picnic.'],
  ['Konbini Street', '商店街', 'Ken', 'I sold six lunches before sunrise. The crow paid in buttons.'],
  ['School District', '学校前', 'Aoi', 'My paper tower reached the ceiling. Now the teacher wants it flat.'],
  ['Supermarket', 'スーパー', 'Miki', 'A sale on jam seemed like a good idea yesterday.'],
  ['Tokyo Station', '東京駅', 'Ren', 'The next train is on time. The passengers left their lunches behind.'],
  ['Summer Festival', '夏祭り', 'Yui', 'The fireworks are loud. The pudding stall is louder.'],
  ['Industrial District', '工業地帯', 'Tetsu', 'The sorting line just ate my lunch break. Watch the press.'],
  ['District 13', '第十三地区', 'Dr. Sora', 'That egg blinked. Start the stabilizer before the next pulse.'],
] as const

const codes: Record<string, Item> = {
  i: 'ice',
  d: 'device',
  c: 'can',
  t: 'bottle',
  b: 'bento',
  m: 'carton',
  n: 'news',
  x: 'box',
  j: 'jar',
  s: 'issho',
  y: 'yogurt',
  r: 'onigiri',
  p: 'pudding',
}
// Title, deliveries, seconds, required streak. Uppercase marks a long rinse.
const routes: [string, string, number, number][] = [
  ['First collection', 'cc', 60, 0],
  ['Morning paper', 'ncnc', 65, 0],
  ['Tea by the river', 'tcnct', 85, 0],
  ['Picnic patrol', 'rcntrc', 85, 3],
  ['Blossom parade', 'tcrnCtrc', 95, 4],
  ['Breakfast run', 'yrcyp', 75, 0],
  ['Lunch for two', 'brcbyr', 90, 4],
  ['Dessert shelf', 'pyYrcpp', 85, 5],
  ['Late shift', 'btPrYcbt', 105, 6],
  ['Last customer', 'rBtcpYbrtp', 115, 7],
  ['Paper club', 'nxnnxx', 65, 3],
  ['Milk monitor', 'mnxmnxm', 95, 4],
  ['Scissor practice', 'mMxnmxcm', 100, 6],
  ['Class cleanup', 'bxmnyMcbx', 105, 7],
  ['Final bell', 'mxbMntmxByx', 120, 8],
  ['Jam aisle', 'jcyJrj', 80, 4],
  ['Bottle return', 'sjtsjCs', 95, 6],
  ['Half price', 'jymSjbprx', 100, 7],
  ['Spill on aisle six', 'JmYsPjTbyx', 115, 8],
  ['Closing time', 'sjBxYmtJrscp', 125, 9],
  ['Local service', 'ctbrcTnr', 85, 5],
  ['Platform four', 'tbCrtbycx', 95, 6],
  ['Express transfer', 'btrTcBmrty', 105, 7],
  ['Rush hour', 'tBcrnTbYmcxt', 112, 9],
  ['Last train', 'btrctbTmrByctx', 125, 10],
  ['Lantern walk', 'icyrPrct', 80, 6],
  ['Street stalls', 'brisbYctp', 90, 7],
  ['Soda fountain', 'cCtiICTcrpy', 100, 8],
  ['Taiko drums', 'iyrBTsPcrbiI', 110, 9],
  ['Firework finale', 'sIbtCyiTbrYcpsx', 130, 12],
  ['Loading dock', 'dxnmxmJcx', 80, 6],
  ['Press line', 'mxdMxmJmxd', 90, 7],
  ['Glass works', 'sjdJmSxjtdx', 105, 9],
  ['Overtime', 'dxSMxjBmdJtmx', 120, 10],
  ['Factory reset', 'dxsjMtJdmBymxScx', 140, 12],
  ['First contact', 'ccbtctbc', 100, 5],
  ['Sample intake', 'tbcTctBcct', 115, 7],
  ['Incubator', 'bbCtbBcttcb', 125, 9],
  ['Containment', 'tBcTbtcBtcTbc', 145, 11],
  ['The last pulse', 'cbTbtcBtCbtTbcBctb', 180, 14],
]
const originalStages = routes.map(([name, pattern, limit, streak], index) => {
  const chapter = Math.floor(index / 5)
  const finale = index % 5 === 4
  const orders: Delivery[] = [...pattern].map((code, id) => {
    const level = levels.findIndex((l) => l.item === codes[code.toLowerCase()])
    return {
      id,
      level,
      condition: code !== code.toLowerCase() && levels[level].bins.includes('drain') ? 'dirty' : 'standard',
    }
  })
  const spacing = [12, 10, 9, 8, 5, 6, 5, 6][chapter]
  return {
    index,
    chapter,
    name,
    orders,
    limit,
    streak,
    finale,
    spacing,
    par: Math.floor(limit * (chapter < 2 ? 0.65 : 0.76)),
    number: chapter + 1 + '-' + ((index % 5) + 1),
  }
})
// [clear deadline, speed star]. Keep the original schedule for in-flight saves.
// Paper routes need fewer inputs than bottles, and late paired arrivals need extra belt space.
const timing: [number, number][][] = [
  [
    [26, 11],
    [35, 17],
    [60, 34],
    [60, 33],
    [78, 47],
  ],
  [
    [54, 35],
    [62, 42],
    [72, 49],
    [100, 64],
    [115, 73],
  ],
  [
    [39, 21],
    [55, 35],
    [75, 46],
    [82, 59],
    [110, 68],
  ],
  [
    [65, 43],
    [80, 58],
    [89, 59],
    [110, 75],
    [125, 83],
  ],
  [
    [76, 55],
    [94, 64],
    [105, 78],
    [112, 85],
    [125, 95],
  ],
  [
    [78, 57],
    [90, 68],
    [100, 79],
    [110, 88],
    [135, 101],
  ],
  [
    [68, 46],
    [90, 59],
    [101, 68],
    [112, 83],
    [140, 101],
  ],
  [
    [92, 62],
    [115, 80],
    [125, 94],
    [145, 110],
    [180, 136],
  ],
]
export const stages = originalStages.map((stage) => {
  const [limit, par] = timing[stage.chapter][stage.index % 5]
  const spacing = stage.index === 29 ? 12 : stage.index === 24 ? 6 : stage.chapter === 7 ? 7 : stage.spacing
  return { ...stage, limit, par, spacing }
})
export type Stage = (typeof stages)[number]
export function begin(
  stage: Stage,
  seed = 35179 + stage.index * 997,
  upgrades: readonly Upgrade[] = [],
  legacyEvents = false,
) {
  const shift = startShift(seed)
  const first = stage.orders[0]
  const cursor = Math.min(3, stage.orders.length)
  const event = legacyEvents ? undefined : routeEvent(stage)
  const s: Shift = {
    ...shift,
    stage,
    ...(event ? { event } : {}),
    ...(legacyEvents ? { legacyEvents } : {}),
    upgrades: [...upgrades],
    total: stage.orders.length,
    cursor,
    queue: stage.orders.slice(0, cursor),
    benches: upgrades.includes('bench') ? [null, null, null] : [null, null],
    mistakes: 0,
    peak: 0,
  }
  const loaded = reduceShift(s, { type: 'pick', id: first.id }).shift
  const ready = { ...loaded, status: 'ready' as const, started: false }
  updateVisitors(ready)
  return ready
}
export function campaignRules(s: Shift, command: Command) {
  const stage = s.stage!
  if (command.type === 'retry' || command.type === 'restart')
    return { shift: begin(stage, s.seed, s.upgrades, s.legacyEvents), effect: 'start' as const, message: '' }
  if (command.type === 'greet' || (command.type === 'pick' && s.visitor?.id === command.id)) {
    const guest = s.visitor
    if (!guest || guest.id !== command.id || visitPhase(s)?.locked)
      return { shift: s, effect: 'blocked' as const, message: 'Karasu will bring it back shortly.' }
    const shift: Shift = {
      ...s,
      started: true,
      status: 'running',
      clearedGuests: [...(s.clearedGuests ?? []), guest.id],
    }
    updateVisitors(shift)
    return {
      shift,
      effect: 'greet' as const,
      message:
        guest.kind === 'crow'
          ? 'Karasu flew off! Your delivery is safe.'
          : 'Tanuki’s trick revealed! Pick up the delivery.',
    }
  }
  const event = (stage.chapter === 7 ? districtRules : reduceShift)(s, command)
  const next = event.shift
  if (s.status === 'lost' || s.status === 'won' || next === s) return event
  const mistakes = (s.mistakes ?? 0) + Number(event.effect === 'wrong')
  const peak = Math.max(s.peak ?? 0, next.combo)
  const failed = next.lost > 0 || (stage.finale && mistakes > 2)
  const end = failed || next.status === 'lost' || next.status === 'won'
  const win = !failed && next.status === 'won' && peak >= stage.streak
  const shift: Shift = { ...next, peak, mistakes }
  if (end) {
    shift.status = win ? 'won' : 'lost'
    shift.stars = win ? 1 + Number(!mistakes) + Number(next.elapsed <= stage.par) : 0
    shift.sink = null
  }
  updateVisitors(shift)
  return { ...event, shift }
}

type Store = Pick<Storage, 'getItem' | 'setItem'>
interface RecordCard {
  stars: number
  time: number
  score: number
}
export function journey(store?: Store, coinMultiplier: (stage: Stage) => number = () => 1) {
  const prefix = 'gomi.journey.v1.'
  function read(key: string) {
    try {
      return JSON.parse((store ?? localStorage).getItem(prefix + key) ?? 'null')
    } catch {
      return null
    }
  }
  function write(key: string, data: unknown) {
    try {
      ;(store ?? localStorage).setItem(prefix + key, JSON.stringify(data))
    } catch {}
  }
  const wallet = economy(read('economy'), (data) => write('economy', data))
  const records: RecordCard[] = stages.map(({ index }) => {
    const found = read('stars' + index)
    return [1, 2, 3].includes(found?.stars) ? found : { stars: 0, time: 0, score: 0 }
  })
  const unlocked = () => {
    const i = records.findIndex((r) => !r.stars)
    return i < 0 ? stages.length - 1 : i
  }
  const last = read('current')
  let index = Number.isInteger(last) && last >= 0 && last <= unlocked() ? last : unlocked()
  const checkpoints = new Map<number, Command[]>()
  function checkpoint(i: number) {
    if (!checkpoints.has(i)) {
      const saved = read('run' + i)
      checkpoints.set(i, Array.isArray(saved) ? saved : [])
    }
    return checkpoints.get(i)!
  }
  function restore(i: number, fresh = false) {
    const commands = checkpoint(i)
    const saved = read('seed' + i)
    const seed = Number.isInteger(saved) && (!fresh || commands.length) ? saved : newSeed()
    const version = read('eventVersion' + i)
    const legacyEvents = commands.length > 0 ? version !== 1 : !fresh && version === 0
    const upgrades = commands.length || legacyEvents ? readUpgrades(read('loadout' + i)) : wallet.owned
    const oldTiming = commands.length && read('pace' + i) !== 2
    let state: Shift = begin(oldTiming ? originalStages[i] : stages[i], seed, upgrades, legacyEvents)
    if (!commands.length) return state
    try {
      for (const command of commands) {
        // Older checkpoint logs have no visitor commands. Preserve their successful picks.
        if (legacyEvents && command.type === 'pick' && command.id === state.visitor?.id)
          state = {
            ...state,
            visitor: undefined,
            clearedGuests: [...(state.clearedGuests ?? []), command.id],
          }
        state = campaignRules(state, command).shift
      }
      if (state.status === 'running') return state
    } catch {}
    checkpoints.set(i, [])
    return begin(stages[i], seed, wallet.owned)
  }
  const session = localSession(restore(index), (s, cmd) => {
    if (cmd.type === 'restart') return { shift: restore(index, true), effect: 'start' as const, message: '' }
    const event = campaignRules(s, cmd)
    if (cmd.type === 'retry') checkpoints.set(index, [])
    else if (event.shift !== s) checkpoint(index).push(cmd)
    return event
  })
  let status = session.snapshot.status
  let earned = 0
  session.subscribe(({ shift: s }) => {
    const finished = s.status === 'won' || s.status === 'lost'
    if (!finished) earned = 0
    else if (status !== 'won' && status !== 'lost') {
      const multiplier = coinMultiplier(stages[index]) * (s.event?.kind === 'festival' ? 2 : 1)
      const base = coinReward(index, s.stars, records[index].stars)
      earned = wallet.credit(base * multiplier + (s.status === 'won' ? truckBonus(s) : 0))
    }
    status = s.status
    if (s.status === 'won') {
      const best = records[index]
      records[index] = {
        stars: Math.max(s.stars, best.stars),
        score: Math.max(s.score, best.score),
        time: best.stars ? Math.min(s.elapsed, best.time) : s.elapsed,
      }
      write('stars' + index, records[index])
    }
    if (s.status !== 'running') checkpoints.set(index, [])
    write('seed' + index, s.seed)
    write('pace' + index, s.stage === originalStages[index] ? 1 : 2)
    write('loadout' + index, s.upgrades ?? [])
    write('eventVersion' + index, s.legacyEvents && !finished ? 0 : 1)
    write('run' + index, checkpoint(index))
    write('current', s.status === 'won' ? unlocked() : index)
  })
  return {
    session,
    records,
    get coins() {
      return wallet.coins
    },
    get owned() {
      return wallet.owned
    },
    get earned() {
      return earned
    },
    buy: wallet.buy,
    unlocked,
    briefing: (i: number) => (checkpoint(i).length && read('pace' + i) !== 2 ? originalStages[i] : stages[i]),
    hasRun: (i: number) => checkpoint(i).length > 0,
    play(i: number) {
      if (!stages[i] || i > unlocked()) return
      if (i === index && session.snapshot.status === 'running') return
      index = i
      session.dispatch({ type: 'restart', seed: session.snapshot.seed })
    },
  }
}
