import assert from 'node:assert/strict'
import test from 'node:test'
import { coinReward, costs, economy } from '../src/campaign/economy.ts'
import { journey } from '../src/campaign/journey.ts'
import { suggested } from '../src/game/sorting.ts'

const prefix = 'gomi.journey.v1.'
function storage() {
  const memory = new Map()
  return { getItem: (key) => memory.get(key), setItem: (key, value) => memory.set(key, value) }
}
function move(session, action) {
  const { benches, active } = session.snapshot
  session.dispatch({ type: 'move', id: benches[active].id, action })
}
function clearFirstStage(session) {
  for (let turn = 0; turn < 30 && session.snapshot.status !== 'won'; turn++) {
    const { active, benches, sink, queue } = session.snapshot
    const state = benches[active].state
    if (state.complete) session.dispatch({ type: 'pick', id: queue[0].id })
    else if (sink) session.dispatch({ type: 'tick', seconds: 1 })
    else if (suggested(state)) move(session, { type: 'drop', target: suggested(state) })
    else move(session, { type: 'select', piece: 'can' })
  }
  assert.equal(session.snapshot.status, 'won')
}

test('coin rewards scale by difficulty and reward improving a previous clear', () => {
  assert.deepEqual(
    [0, 1, 2, 3].map((stars) => coinReward(0, stars, 0)),
    [0, 3, 4, 5],
  )
  assert.equal(coinReward(0, 3, 1), 3)
  assert.equal(coinReward(39, 3, 0), 14)
})

test('economy validates stored data and purchases unlock exactly once', () => {
  let saved
  const wallet = economy({ coins: costs.faucet, owned: ['decor', 'decor', 'toString', 8] }, (state) => {
    saved = state
  })
  const owned = wallet.owned
  owned.push('bench')
  assert.deepEqual(wallet.owned, ['decor'])
  assert.equal(wallet.buy('toString'), false)
  assert.equal(wallet.buy('bench'), false)
  assert.equal(wallet.buy('faucet'), true)
  assert.equal(wallet.buy('faucet'), false)
  assert.deepEqual(saved, { coins: 0, owned: ['decor', 'faucet'] })
  for (const coins of [-1, 0.5, '25', Infinity, Number.MAX_SAFE_INTEGER + 1])
    assert.equal(economy({ coins }, () => {}).coins, 0)
})

test('campaign wins and replays award coins once per run while failures award none', () => {
  const store = storage()
  let trip = journey(store)
  clearFirstStage(trip.session)
  assert.equal(trip.earned, 5)
  trip.session.dispatch({ type: 'focus', slot: 0 })
  assert.equal(trip.coins, 5)
  trip.session.dispatch({ type: 'retry' })
  assert.equal(trip.earned, 0)
  clearFirstStage(trip.session)
  assert.equal(trip.coins, 6)
  trip.session.dispatch({ type: 'retry' })
  move(trip.session, { type: 'select', piece: 'can' })
  trip.session.dispatch({ type: 'tick', seconds: 60 })
  assert.equal(trip.session.snapshot.status, 'lost')
  assert.equal(trip.earned, 0)
  trip = journey(store)
  assert.equal(trip.coins, 6)
  assert.equal(trip.earned, 0)
})

test('new purchases apply to later runs while checkpoints and retries keep their original loadout', () => {
  const store = storage()
  store.setItem(prefix + 'economy', JSON.stringify({ coins: 60, owned: [] }))
  let trip = journey(store)
  move(trip.session, { type: 'select', piece: 'can' })
  assert.equal(trip.buy('bench'), true)
  trip = journey(store)
  assert.equal(trip.session.snapshot.status, 'running')
  assert.deepEqual(trip.session.snapshot.upgrades, [])
  trip.session.dispatch({ type: 'retry' })
  assert.equal(trip.session.snapshot.benches.length, 2)
  clearFirstStage(trip.session)
  trip.play(1)
  assert.deepEqual(trip.session.snapshot.upgrades, ['bench'])
  assert.equal(trip.session.snapshot.benches.length, 3)
  assert.equal(trip.coins, 5)
})

test('an opening district funds a faucet, but a single short tutorial cannot', () => {
  const total = (stars) => [0, 1, 2, 3, 4].reduce((sum, i) => sum + coinReward(i, stars, 0), 0)
  assert.equal(total(3), 29)
  assert.equal(total(2), 24)
  assert.ok(coinReward(0, 3, 0) < Math.min(...Object.values(costs)))
  assert.equal(coinReward(0, 3, 3), 1)
})

test('a pre-balance checkpoint keeps its old deadline through reload until a fresh replay', () => {
  const store = storage()
  store.setItem(
    prefix + 'run0',
    JSON.stringify([
      { type: 'focus', slot: 0 },
      { type: 'tick', seconds: 30 },
    ]),
  )
  store.setItem(prefix + 'eventVersion0', '1')
  const trip = journey(store)
  assert.equal(trip.session.snapshot.elapsed, 30)
  assert.equal(trip.briefing(0).limit, 60)
  trip.session.dispatch({ type: 'tick', seconds: 1 })
  const resumed = journey(store)
  assert.equal(resumed.session.snapshot.elapsed, 31)
  resumed.session.dispatch({ type: 'tick', seconds: 29 })
  resumed.play(0)
  assert.equal(resumed.session.snapshot.stage.limit, 26)
})
