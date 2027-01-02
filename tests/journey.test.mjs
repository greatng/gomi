import test from 'node:test'
import assert from 'node:assert/strict'
import { begin, campaignRules, journey, stages } from '../src/campaign/journey.ts'
import { journeyStory } from '../src/campaign/journey-story.ts'
import { levels, suggested } from '../src/game/sorting.ts'
import { requiredTool } from '../src/game/tools.ts'

const move = (s, action) => ({ type: 'move', id: s.benches[s.active].id, action })
function solve(session) {
  for (let turn = 0; turn < 500; turn++) {
    const s = session.snapshot
    if (s.status === 'lost' || s.status === 'won') return s
    const state = s.benches[s.active].state
    if (state.complete) {
      session.dispatch({ type: 'pick', id: s.queue[0].id })
      if (session.snapshot === s) session.dispatch({ type: 'tick', seconds: 1 })
      continue
    }
    if (s.sink) {
      session.dispatch({ type: 'tick', seconds: 1 })
      continue
    }
    const piece = levels[state.level].pieces.find((p) => !state.sorted.includes(p))
    const tool = requiredTool(state, piece)
    const target = suggested(state)
    session.dispatch(move(s, tool || !target ? { type: 'select', piece, tool } : { type: 'drop', target }))
    if (session.snapshot === s) session.dispatch({ type: 'tick', seconds: 1 })
  }
  throw Error('stage stalled')
}
test('all 40 stages are playable, locked in order and can earn 120 stars', () => {
  const memory = new Map()
  const store = { getItem: (k) => memory.get(k), setItem: (k, v) => memory.set(k, v) }
  let trip = journey(store)
  trip.play(39)
  assert.equal(trip.session.snapshot.stage.index, 0)
  for (const stage of stages) {
    trip.play(stage.index)
    const s = solve(trip.session)
    assert.equal(s.status, 'won', stage.name)
    assert.equal(s.stars, 3, stage.name)
    if (s.event?.kind === 'festival') assert.equal(trip.earned, stage.index === 26 ? 20 : 24)
    trip = journey(store)
    assert.equal(trip.unlocked(), Math.min(39, stage.index + 1))
  }
  assert.equal(
    trip.records.reduce((a, b) => a + b.stars, 0),
    120,
  )
})
test('timeout and finale errors do not award stars', () => {
  let s = begin(stages[4])
  s = campaignRules(s, move(s, { type: 'select', piece: 'cap' })).shift
  for (let i = 0; i < 3; i++) {
    s = campaignRules(s, move(s, { type: 'drop', target: 'pet' })).shift
  }
  assert.equal(s.status, 'lost')
  assert.equal(s.stars, 0)
  const first = begin(stages[0])
  const running = campaignRules(first, move(first, { type: 'select', piece: 'can' })).shift
  const expired = campaignRules(running, { type: 'tick', seconds: 60 }).shift
  assert.equal(expired.status, 'lost')
  assert.equal(expired.stars, 0)
})

test('checkpoints survive stage changes and reloads without overwriting best stars', () => {
  const memory = new Map()
  const store = { getItem: (k) => memory.get(k), setItem: (k, v) => memory.set(k, v) }
  const trip = journey(store)
  solve(trip.session)
  trip.play(1)
  const s = trip.session.snapshot
  trip.session.dispatch(move(s, { type: 'select', piece: 'news' }))
  const parked = trip.session.snapshot
  trip.play(0)
  trip.session.dispatch(move(trip.session.snapshot, { type: 'select', piece: 'can' }))
  trip.session.dispatch(move(trip.session.snapshot, { type: 'drop', target: 'metal' }))
  assert.equal(solve(trip.session).stars, 2)
  assert.equal(trip.records[0].stars, 3)
  const restored = journey(store)
  restored.play(1)
  assert.deepEqual(restored.session.snapshot, parked)
  restored.session.dispatch({ type: 'retry' })
  assert.equal(restored.session.snapshot.seed, parked.seed)
})
test('finishing the order below the requested combo does not unlock the next stage', () => {
  const stage = { ...stages[0], streak: 5 }
  let s = begin(stage)
  const session = {
    get snapshot() {
      return s
    },
    dispatch(cmd) {
      s = campaignRules(s, cmd).shift
    },
  }
  const result = solve(session)
  assert.equal(result.done, result.total)
  assert.equal(result.status, 'lost')
  assert.equal(result.stars, 0)
})

test('each campaign stage has a unique story beat', () => {
  const beats = stages.map(({ chapter, index }) => journeyStory[chapter][index % 5])
  assert.equal(journeyStory.flat().length, stages.length)
  assert.ok(beats.every((exchange) => exchange.length >= 2 && exchange.every(([speaker, text]) => speaker && text.trim())))
  assert.equal(new Set(beats.map((exchange) => JSON.stringify(exchange))).size, stages.length)
})
