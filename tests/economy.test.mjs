import assert from 'node:assert/strict'
import test from 'node:test'
import { coinReward, costs, economy } from '../src/economy.ts'
import { journey } from '../src/journey.ts'
import { suggested } from '../src/game.ts'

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

test('coin rewards account for stars and optional campaign multiplier', () => {
  assert.deepEqual([0, 1, 2, 3].map((stars) => coinReward(stars)), [0, 15, 20, 25])
  assert.equal(coinReward(3, 2), 50)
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
  assert.equal(trip.earned, 25)
  trip.session.dispatch({ type: 'focus', slot: 0 })
  assert.equal(trip.coins, 25)
  trip.session.dispatch({ type: 'retry' })
  assert.equal(trip.earned, 0)
  clearFirstStage(trip.session)
  assert.equal(trip.coins, 50)
  trip.session.dispatch({ type: 'retry' })
  move(trip.session, { type: 'select', piece: 'can' })
  trip.session.dispatch({ type: 'tick', seconds: 60 })
  assert.equal(trip.session.snapshot.status, 'lost')
  assert.equal(trip.earned, 0)
  trip = journey(store)
  assert.equal(trip.coins, 50)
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
  assert.equal(trip.coins, 25)
})
