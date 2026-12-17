import test from 'node:test'
import assert from 'node:assert/strict'
import { manifest, startShift, reduceShift } from '../src/shift.ts'
import { localSession } from '../src/session.ts'

const run = (s, ...commands) => commands.reduce((state, c) => reduceShift(state, c).shift, s)
const pick = (id) => ({ type: 'pick', id })
const move = (id, action) => ({ type: 'move', id, action })
const select = (id, piece) => move(id, { type: 'select', piece })
const drop = (id, target) => move(id, { type: 'drop', target })

test('same seed gives a balanced manifest and stable unique ids', () => {
  assert.deepEqual(manifest(42), manifest(42))
  assert.notDeepEqual(manifest(42), manifest(1557))
  assert.deepEqual(
    manifest(42)
      .map((x) => x.level)
      .sort(),
    [0, 0, 0, 1, 1, 1, 2, 2, 2],
  )
  assert.equal(new Set(manifest(42).map((x) => x.id)).size, 9)
})

test('the conveyor stops at capacity, resumes on a free slot and rejects duplicate claims', () => {
  const tick = { type: 'deliver' }
  const full = run(startShift(5), tick, tick, tick, tick)
  assert.equal(full.queue.length, 6)
  const loaded = run(full, pick(1), tick)
  assert.equal(loaded.cursor, 8)
  assert.equal(run(loaded, pick(1), pick(2)), loaded)
})

test('parked puzzles retain components and selection, share score and reject stale actions', () => {
  const parked = run(startShift(1), select(0, 'can'), pick(1), select(1, 'cap'))
  assert.equal(run(parked, drop(0, 'metal')), parked)
  const sorted = run(parked, { type: 'focus', slot: 0 }, drop(0, 'drain'), drop(0, 'metal'), pick(2))
  assert.equal(sorted.done, 1)
  assert.equal(sorted.score, 150)
  assert.equal(sorted.benches[0].id, 2)
  assert.deepEqual(sorted.benches[1].state.loose, ['cap'])
  const resumed = run(sorted, { type: 'focus', slot: 1 }, drop(1, 'plastic'))
  assert.equal(resumed.score, 250)
  assert.equal(resumed.combo, 3)
})

test('session delivers snapshots and stops notifying after unsubscribe or disposal', () => {
  const session = localSession(startShift(9))
  const seen = []
  const off = session.subscribe((t) => seen.push(t.shift.cursor))
  session.dispatch({ type: 'deliver' })
  off()
  session.dispatch({ type: 'deliver' })
  session.dispose()
  session.dispatch({ type: 'deliver' })
  assert.deepEqual(seen, [5])
  assert.equal(session.snapshot.cursor, 6)
})
