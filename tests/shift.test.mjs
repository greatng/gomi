import test from 'node:test'
import assert from 'node:assert/strict'
import { isRush, shiftSeconds } from '../src/game/arcade-clock.ts'
import { manifest, startShift, reduceShift } from '../src/game/shift.ts'
import { localSession } from '../src/game/session.ts'
import { persist, restore } from '../src/game/arcade-save.ts'

const run = (s, ...commands) => commands.reduce((state, command) => reduceShift(state, command).shift, s)
const pick = (id) => ({ type: 'pick', id })
const focus = (slot) => ({ type: 'focus', slot })
const tick = (seconds) => ({ type: 'tick', seconds })
const move = (id, action) => ({ type: 'move', id, action })
const select = (id, piece) => move(id, { type: 'select', piece })
const drop = (id, target) => move(id, { type: 'drop', target })

const softStore = () => {
  const store = new Map()
  return { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) }
}

test('seeded 18-item manifests are balanced and reproduce object conditions', () => {
  assert.deepEqual(manifest(42), manifest(42))
  assert.notDeepEqual(manifest(42), manifest(1557))
  const items = manifest(42)
  assert.equal(new Set(items.map((item) => item.id)).size, 18)
  for (let level = 0; level < 11; level++) assert.ok(items.filter((x) => x.level === level).length >= 1)
  assert.ok(items.filter((x) => x.level === 4 || x.level === 5).every((x) => x.condition === 'standard'))
  assert.equal(items[0].condition, 'standard')
  assert.ok(items.some((item) => item.condition === 'dirty'))
})

test('the timer waits for an action, releases deliveries on schedule, and signals both rushes', () => {
  const ready = startShift(1)
  assert.equal(run(ready, tick(150)), ready)
  const started = run(ready, select(0, 'can'))
  assert.equal(started.status, 'running')
  const first = run(started, tick(12))
  assert.equal(first.elapsed, 12)
  assert.equal(first.cursor, 5)
  assert.equal(first.queue.length, 4)
  assert.equal(run(first, tick(28)).rush, true)
  assert.equal(isRush(51), true)
  assert.equal(isRush(52), false)
  assert.equal(isRush(107), false)
  assert.equal(isRush(108), true)
  assert.equal(isRush(121), true)
  assert.equal(isRush(122), false)
})

test('freeing a queue slot recovers from overflow and expiration loses exactly one life', () => {
  const full = run(startShift(5), select(0, 'can'), tick(42))
  assert.equal(full.queue.length, 6)
  assert.equal(full.overflow, 8)
  const recovered = run(full, pick(1))
  assert.equal(recovered.overflow, 0)
  assert.equal(recovered.queue.length, 6)
  assert.equal(recovered.cursor, 8)
  assert.equal(recovered.lives, 3)
  assert.equal(run(recovered, pick(1), pick(2)), recovered)
  const missed = run(full, tick(8))
  assert.equal(missed.overflow, 0)
  assert.equal(missed.lives, 2)
  assert.equal(missed.lost, 1)
})

test('the shared sink completes on the parked bench and awards only at completion', () => {
  const started = reduceShift(run(startShift(1), select(0, 'can')), drop(0, 'drain'))
  assert.equal(started.effect, 'rinse-start')
  assert.equal(started.shift.sink.duration, 3)
  assert.equal(started.shift.score, 0)
  assert.equal(started.shift.benches[0].state.washed, 0)
  const parked = run(
    started.shift,
    pick(1),
    select(1, 'cap'),
    drop(1, 'plastic'),
    select(1, 'bottle'),
    drop(1, 'drain'),
  )
  assert.equal(parked.score, 150)
  const waiting = reduceShift(parked, drop(1, 'drain'))
  assert.equal(waiting.effect, 'blocked')
  assert.equal(waiting.shift, parked)
  assert.equal(run(parked, tick(2)).score, parked.score)
  const finished = reduceShift(parked, tick(3))
  assert.equal(finished.effect, 'rinse')
  assert.equal(finished.bench, 0)
  assert.equal(finished.shift.active, 1)
  assert.equal(finished.shift.score, 200)
  assert.equal(finished.shift.benches[0].state.washed, 1)
  const sorted = run(finished.shift, focus(0), drop(0, 'metal'), pick(2))
  assert.equal(sorted.done, 1)
  assert.equal(sorted.benches[0].id, 2)
})

test('seeded dirty conditions require five seconds and survive a reload', () => {
  let seed = 0
  while (manifest(seed)[1].condition !== 'dirty') seed++
  const started = run(
    startShift(seed),
    pick(1),
    select(1, 'cap'),
    select(1, 'bottle'),
    drop(1, 'drain'),
    drop(1, 'drain'),
    tick(2),
  )
  assert.equal(started.sink.duration, 5)
  assert.equal(started.sink.remaining, 3)
  const store = softStore()
  persist(started, store)
  const loaded = restore(store)
  assert.deepEqual(loaded, started)
  const finished = run(loaded, tick(3))
  assert.equal(finished.sink, null)
  assert.equal(finished.benches[1].state.washed, 2)
})

test('fever multiplies the next award, then a wrong move breaks the streak', () => {
  const bake = run(
    startShift(1),
    select(0, 'can'),
    drop(0, 'drain'),
    tick(3),
    drop(0, 'metal'),
    pick(1),
    select(1, 'cap'),
    drop(1, 'plastic'),
    select(1, 'label'),
    drop(1, 'plastic'),
    select(1, 'bottle'),
    drop(1, 'drain'),
    drop(1, 'drain'),
    tick(5),
  )
  assert.equal(bake.combo, 6)
  assert.ok(bake.fever > 0)
  const next = run(bake, drop(1, 'pet'))
  assert.equal(next.score - bake.score, 600)
  const wrong = run(next, pick(2), select(2, 'tray'), drop(2, 'pet'))
  assert.equal(wrong.fever, 0)
  assert.equal(wrong.combo, 0)
})

test('terminal shifts preserve best on same-seed retry and new run', () => {
  const paused = run(startShift(9, 500), select(0, 'can'), drop(0, 'drain'), tick(shiftSeconds))
  assert.equal(paused.status, 'lost')
  assert.ok(paused.elapsed <= shiftSeconds)
  const retry = run(paused, { type: 'retry' })
  assert.deepEqual(retry, startShift(9, 500))
  assert.deepEqual(run(paused, { type: 'restart', seed: 14 }), startShift(14, 500))
})

test('session delivers snapshots and stops notifying after unsubscribe or disposal', () => {
  const session = localSession(startShift(9))
  const seen = []
  const off = session.subscribe((t) => seen.push(t.shift.cursor))
  session.dispatch(tick(1))
  session.dispatch(select(0, 'can'))
  session.dispatch(tick(12))
  off()
  session.dispatch(tick(12))
  session.dispose()
  session.dispatch(tick(12))
  assert.deepEqual(seen, [4, 5])
  assert.equal(session.snapshot.cursor, 6)
})

test('clearing both benches calls the next delivery early and a full run earns three stars', () => {
  let state = startShift(33)
  const clearBench = () => {
    const { id, state: item } = state.benches[state.active]
    if (item.level >= 3) {
      const [piece, bin, lid, lidBin = 'lids'] = [
        ['carton', 'cartons'],
        ['news', 'papers'],
        ['box', 'cardboard'],
        ['jar', 'glass', 'jarLid'],
        ['issho', 'returnable', 'stopper'],
        ['cup', 'plastic', 'foil', 'burnable'],
        ['crumbs', 'burnable', 'wrapper', 'plastic'],
        ['pot', 'plastic', 'seal', 'plastic'],
      ][item.level - 3]
      if (lid) state = run(state, select(id, lid), drop(id, lidBin))
      state = run(state, select(id, piece))
      if (!['news', 'box', 'crumbs'].includes(piece)) state = run(state, drop(id, 'drain'), tick(5))
      if (piece === 'carton') state = run(state, move(id, { type: 'select', piece, tool: 'scissors' }))
      if (['box', 'carton'].includes(piece))
        state = run(state, move(id, { type: 'select', piece, tool: 'press' }))
      state = run(state, drop(id, bin))
      assert.ok(state.benches[state.active].state.complete)
    } else if (item.level === 0) {
      state = run(state, select(id, 'can'), drop(id, 'drain'), tick(5), drop(id, 'metal'))
    } else if (item.level === 1) {
      state = run(
        state,
        select(id, 'cap'),
        drop(id, 'plastic'),
        select(id, 'label'),
        drop(id, 'plastic'),
        select(id, 'bottle'),
        drop(id, 'drain'),
        drop(id, 'drain'),
        tick(5),
        drop(id, 'pet'),
      )
    } else {
      state = run(
        state,
        select(id, 'lid'),
        drop(id, 'plastic'),
        select(id, 'rice'),
        drop(id, 'burnable'),
        select(id, 'tray'),
        drop(id, 'drain'),
        tick(5),
        drop(id, 'plastic'),
      )
    }
  }
  clearBench()
  while (state.status === 'running') {
    assert.ok(state.queue.length, 'a free bench should never be left waiting for a delivery')
    state = run(state, pick(state.queue[0].id))
    clearBench()
  }
  assert.equal(state.status, 'won')
  assert.equal(state.done, 18)
  assert.equal(state.stars, 3)
  assert.equal(state.lives, 3)
  const store = softStore()
  persist(state, store)
  assert.deepEqual(restore(store), state)
})

test('legacy shifts keep their deliveries on retry and get new items on restart', () => {
  const store = softStore()
  const legacy = startShift(23, 0, true)
  delete legacy.original
  persist(legacy, store)
  const saved = restore(store)
  assert.deepEqual(run(saved, { type: 'retry' }), startShift(23, 0, true))
  assert.deepEqual(run(saved, { type: 'restart', seed: 32 }), startShift(32))
})

test('existing eight-item shifts retain their lineup until a new shift starts', () => {
  const store = softStore()
  const saved = startShift(133, 0, false, true)
  delete saved.legacyEight
  persist(saved, store)
  const restored = restore(store)
  assert.deepEqual(run(restored, { type: 'retry' }), startShift(133, 0, false, true))
  assert.deepEqual(run(restored, { type: 'restart', seed: 1 }), startShift(1))
})

test('carton tools require a rinse, survive focus changes and cannot be skipped', () => {
  const use = (tool) => move(3, { type: 'select', piece: 'carton', tool })
  let s = run(startShift(42), pick(3), use('scissors'))
  assert.equal(s.benches[1].state.preparation, 'raw')
  s = run(s, select(3, 'carton'), drop(3, 'drain'), tick(5), use('press'), drop(3, 'cartons'))
  assert.equal(s.done, 0)
  assert.equal(s.combo, 1)
  s = run(s, use('scissors'), focus(0), focus(1), drop(3, 'cartons'))
  assert.equal(s.benches[1].state.preparation, 'cut')
  assert.equal(s.done, 0)
  s = run(s, use('press'), drop(3, 'cartons'))
  assert.equal(s.done, 1)
})
