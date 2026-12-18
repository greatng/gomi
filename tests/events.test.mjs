import assert from 'node:assert/strict'
import test from 'node:test'
import { eventView, forecast, truckBonus } from '../src/events.ts'
import { begin, campaignRules, journey, stages } from '../src/journey.ts'

const move = (s, action) => ({ type: 'move', id: s.benches[s.active].id, action })
const change = (s, command) => campaignRules(s, command).shift
const tick = (s, seconds) => change(s, { type: 'tick', seconds })
const start = (s) => change(s, { type: 'focus', slot: s.active })
const select = (s, piece, tool) => change(s, move(s, { type: 'select', piece, tool }))
const drop = (s, target) => change(s, move(s, { type: 'drop', target }))

test('rain can be covered once, or temporarily blocks picking the wet newspaper', () => {
  const ready = begin(stages[10])
  assert.equal(eventView(ready).action, 'Protect newspaper')
  const { paper } = ready.event
  const pick = { type: 'pick', id: paper }
  const dry = tick(change(ready, { type: 'protect' }), 4)
  assert.equal(change(dry, pick).benches[1].id, paper)
  const wet = tick(start(ready), 4)
  assert.equal(change(wet, pick), wet)
  assert.equal(eventView(wet).action, undefined)
  assert.equal(change(tick(wet, 4), pick).benches[1].id, paper)
})

test('outage blocks manual and automatic press, then resumes auto-press on parked benches', () => {
  let shift = begin(stages[12], 123, ['scissors', 'press'])
  shift = tick(drop(select(shift, 'carton'), 'drain'), 3)
  assert.equal(eventView(shift).kind, 'outage')
  assert.equal(shift.benches[0].state.preparation, 'cut')
  assert.equal(select(shift, 'carton', 'press'), shift)
  shift = change(shift, { type: 'pick', id: 2 })
  assert.equal(shift.benches[1].state.preparation, 'raw')
  shift = change(shift, { type: 'focus', slot: 0 })
  const singleTicks = Array.from({ length: 7 }).reduce((s) => tick(s, 1), shift)
  shift = tick(shift, 7)
  assert.deepEqual(shift, singleTicks)
  assert.equal(eventView(shift), undefined)
  assert.equal(shift.benches[0].state.preparation, 'flat')
  assert.equal(shift.benches[1].state.preparation, 'flat')
})

test('the water tank meters rinses and refills from the campaign clock', () => {
  const orders = [0, 1, 2].map((id) => ({ id, level: 0, condition: 'standard' }))
  let shift = begin({ ...stages[22], orders }, 123, ['faucet'])
  const rinse = (s) => drop(select(s, 'can'), 'drain')
  shift = rinse(shift)
  assert.equal(shift.event.charges, 1)
  shift = drop(tick(shift, 2), 'metal')
  shift = change(shift, { type: 'greet', id: 1 })
  shift = change(shift, { type: 'pick', id: 1 })
  shift = rinse(shift)
  assert.equal(shift.event.charges, 0)
  shift = drop(tick(shift, 2), 'metal')
  shift = change(shift, { type: 'pick', id: 2 })
  shift = select(shift, 'can')
  assert.equal(drop(shift, 'drain'), shift)
  shift = tick(shift, 4)
  assert.equal(shift.event.charges, 2)
  assert.equal(drop(shift, 'drain').event.charges, 1)
})

function savedAt(index, commands) {
  const memory = new Map()
  const store = { getItem: (key) => memory.get(key), setItem: (key, value) => memory.set(key, value) }
  const prefix = 'gomi.journey.v1.'
  for (let i = 0; i < index; i++)
    store.setItem(prefix + 'stars' + i, JSON.stringify({ stars: 3, score: 100, time: 20 }))
  store.setItem(prefix + 'current', JSON.stringify(index))
  if (commands) store.setItem(prefix + 'run' + index, JSON.stringify(commands))
  return store
}

test('truck bonus for the specific item persists once and survives a lost stage', () => {
  const store = savedAt(20)
  let trip = journey(store)
  const { session } = trip
  const send = (action) => session.dispatch(move(session.snapshot, action))
  send({ type: 'select', piece: 'can' })
  send({ type: 'drop', target: 'drain' })
  session.dispatch({ type: 'tick', seconds: 3 })
  send({ type: 'drop', target: 'metal' })
  assert.equal(truckBonus(session.snapshot), 10)
  trip = journey(store)
  assert.equal(truckBonus(trip.session.snapshot), 10)
  trip.session.dispatch({ type: 'tick', seconds: 90 })
  assert.equal(trip.session.snapshot.status, 'lost')
  assert.equal(trip.earned, 10)
  assert.equal(trip.coins, 10)
  trip.session.dispatch({ type: 'focus', slot: 0 })
  assert.equal(trip.coins, 10)
})

test('festival schedules paired arrivals and forecasts the finale', () => {
  const ready = begin(stages[26])
  const first = tick(start(ready), stages[26].spacing)
  assert.equal(first.cursor, ready.cursor + 2)
  assert.match(forecast(29), /double win coins/)
})

test('older checkpoint logs and their retries keep legacy rules across reload', () => {
  const store = savedAt(12, [
    { type: 'focus', slot: 0 },
    { type: 'tick', seconds: 3 },
  ])
  let trip = journey(store)
  assert.equal(trip.session.snapshot.status, 'running')
  assert.equal(eventView(trip.session.snapshot), undefined)
  trip.session.dispatch({ type: 'retry' })
  assert.equal(trip.session.snapshot.legacyEvents, true)
  trip = journey(store)
  assert.equal(trip.session.snapshot.legacyEvents, true)
  trip.play(12)
  assert.equal(eventView(trip.session.snapshot).kind, 'outage')
})

test('a late delivery triggers a reproducible surprise with a fresh protection window', () => {
  const stage = stages[14]
  const arrive = (seed) => tick(start(begin(stage, seed)), stage.spacing * 2)
  const s = arrive(2)
  assert.equal(eventView(s).action, 'Protect newspaper')
  assert.equal(eventView(tick(s, 4)).action, undefined)
  assert.equal(eventView(arrive(3)).kind, 'water')
  const retry = change(s, { type: 'retry' })
  assert.deepEqual(tick(start(retry), stage.spacing * 2).event, s.event)
})
