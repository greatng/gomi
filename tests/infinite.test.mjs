import assert from 'node:assert/strict'
import test from 'node:test'
import { infiniteArrival, infiniteParcel, incomingParcel } from '../src/modes/infinite.ts'
import { reduceShift, startInfinite } from '../src/game/shift.ts'

test('delivery previews match the seeded parcels through rush and recovery', () => {
  assert.deepEqual([0, 1, 2].map(id => infiniteParcel(1, id).condition), Array(3).fill('standard'))
  assert.equal(infiniteArrival(3).at, 11)
  assert.equal(infiniteArrival(4).at, 22)
  assert.equal(infiniteArrival(17).wave, 5)
  assert.equal(incomingParcel(1234, 10).names.length, 2)
  for (let id = 4; id < 500; id++) {
    assert.ok(infiniteArrival(id).at >= infiniteArrival(id - 1).at)
    assert.deepEqual(infiniteParcel(1234, id), infiniteParcel(1234, id))
  }
})

test('Lunchpocalypse keeps the clock running beyond three minutes and retries the seed', () => {
  const ready = startInfinite(1234)
  const running = reduceShift(ready, { type: 'focus', slot: 0 }).shift
  // Skip to a late wave with an empty belt, keeping the scheduled cursor in sync.
  const active = { ...running, elapsed: 180, cursor: 31, queue: [] }
  const later = reduceShift(active, { type: 'tick', seconds: 1 }).shift
  assert.equal(later.elapsed, 181)
  assert.equal(later.status, 'running')
  const retry = reduceShift({ ...later, best: 300 }, { type: 'retry' }).shift
  assert.deepEqual(retry.queue, ready.queue)
  assert.equal(retry.seed, ready.seed)
  assert.equal(retry.best, 300)
  assert.equal(retry.lives, 3)
})

test('each missed delivery costs a life and the third ends the run', () => {
  const ready = startInfinite(442)
  let shift = reduceShift(ready, { type: 'focus', slot: 0 }).shift
  const seen = new Set()
  for (let i = 0; i < 180 && shift.status === 'running'; i++) {
    shift = reduceShift(shift, { type: 'tick' }).shift
    seen.add(shift.lives)
    assert.ok(shift.queue.length <= 6)
  }
  assert.deepEqual([...seen], [3, 2, 1, 0])
  assert.equal(shift.status, 'lost')
  assert.equal(shift.lost, 3)
})

test('Lunchpocalypse uses the equipped passive perk without changing its wave rules', async () => {
  const { startLunchpocalypse, lunchpocalypseRules } = await import('../src/modes/infinite-session.ts')
  let assisted = startLunchpocalypse(123, 'canEpic')
  const move = action => { assisted = lunchpocalypseRules(assisted, { type: 'move', id: 0, action }).shift }
  move({ type: 'select', piece: 'can' })
  move({ type: 'drop', target: 'drain' })
  assert.equal(assisted.cabinet.used, true)
  assert.equal(assisted.sink.duration, 1)
  const late = lunchpocalypseRules({ ...assisted, elapsed: 89 }, { type: 'tick' }).shift
  assert.equal(late.event.kind, 'water')
  assert.equal(late.infinite, true)
})
