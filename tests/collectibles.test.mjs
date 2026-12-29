import assert from 'node:assert/strict'
import test from 'node:test'
import { collectibleDesign, eligible, nextHuntMark } from '../src/collectibles.ts'
import { cabinetRules, cabinetShift } from '../src/cabinet.ts'
import { stages } from '../src/journey.ts'

test('can editions identify their stage and only qualifying clears progress a hunt', () => {
  assert.equal(eligible('canEpic', stages[0]), false)
  assert.equal(eligible('canEpic', stages[29]), true)
  assert.equal(eligible('canLegendary', stages[4]), true)
  assert.equal(eligible('canLegendary', stages[29]), false)
  assert.equal(collectibleDesign('can', 20260917, 0, stages[0]).tier, 'Normal')
  assert.equal(collectibleDesign('can', 20260917, 0, stages[29]).tier, 'Epic')
  assert.equal(nextHuntMark(2, 'canEpic', { stage: stages[29], status: 'lost' }), 2)
  assert.equal(nextHuntMark(2, 'canEpic', { stage: stages[29], status: 'won' }), 3)
})

test('Peach charges once and retry refreshes the charge', () => {
  let shift = cabinetShift(123, 'canEpic')
  const move = action => { shift = cabinetRules(shift, { type: 'move', id: 0, action }).shift }
  move({ type: 'select', piece: 'can' })
  move({ type: 'drop', target: 'drain' })
  assert.equal(shift.sink.duration, 1)
  assert.equal(shift.cabinet.used, true)
  const retry = cabinetRules(shift, { type: 'retry' }).shift
  assert.equal(retry.seed, shift.seed)
  assert.equal(retry.cabinet.used, false)
})

test('Sakura has one overflow extension and Yuzu can release a captured parcel', () => {
  const sakura = cabinetShift(123, 'canLegendary')
  const shift = cabinetRules({ ...sakura, started: true, status: 'running' }, { type: 'tick', seconds: 80 }).shift
  assert.equal(shift.cabinet.used, true)
  const yuzu = cabinetShift(123, 'canRare')
  const rescue = cabinetRules({
    ...yuzu, started: true, status: 'running', elapsed: 30,
    visitor: { kind: 'crow', id: yuzu.queue[0].id, arrived: 24 },
  }, { type: 'greet', id: yuzu.queue[0].id }).shift
  assert.equal(rescue.visitor, undefined)
  assert.equal(rescue.cabinet.used, true)
})

test('new collectible hunts follow the matching item and home route', () => {
  const cases = [
    ['newsRare', 10], ['bentoRare', 6], ['boxLegendary', 30],
    ['bottleLegendary', 2], ['cartonLegendary', 12],
  ]
  for (const [id, index] of cases) {
    assert.equal(eligible(id, stages[index]), true, id)
    assert.equal(eligible(id, stages[0]), false, id)
    assert.equal(nextHuntMark(0, id, { status: 'won', stage: stages[index] }), 1, id)
  }
  assert.equal(eligible('boxLegendary', stages[31]), false)
})

test('only Evening Edition covers the whole rain stack and the charge resets with retry', () => {
  const normal = cabinetShift(123, 'canEpic', 0, 'rain')
  const protect = shift => cabinetRules(shift, { type: 'protect' }).shift
  assert.deepEqual(protect(normal).event.covered, [1])
  assert.deepEqual(protect(protect(normal)).event.covered, [1, 2])
  const special = cabinetShift(123, 'newsRare', 0, 'rain')
  const covered = protect(special)
  assert.equal(covered.event.protected, true)
  assert.equal(covered.cabinet.used, true)
  assert.equal(protect(covered), covered)
  const fresh = cabinetRules(covered, { type: 'retry' }).shift
  assert.equal(fresh.cabinet.scenario, 'rain')
  assert.equal(fresh.event.protected, false)
  assert.equal(fresh.cabinet.used, false)
})

test('Express delays one scheduled parcel without delaying the next one', () => {
  const change = (shift, command) => cabinetRules(shift, command).shift
  let shift = cabinetShift(123, 'boxLegendary')
  assert.equal(change(shift, { type: 'hold-delivery' }), shift)
  shift = change(shift, { type: 'focus', slot: 0 })
  shift = change(shift, { type: 'hold-delivery' })
  assert.equal(change(shift, { type: 'hold-delivery' }), shift)
  const cursor = shift.cursor
  shift = change(shift, { type: 'tick', seconds: 15 })
  assert.equal(shift.cursor, cursor)
  shift = change(shift, { type: 'tick', seconds: 1 })
  assert.equal(shift.cursor, cursor + 1)
  shift = change(shift, { type: 'tick', seconds: 8 })
  assert.equal(shift.cursor, cursor + 2)
})

test('Makunouchi keeps the combo through one wrong toss', () => {
  let shift = cabinetShift(123, 'bentoRare')
  const change = command => { shift = cabinetRules(shift, command).shift }
  const move = action => change({ type: 'move', id: 0, action })
  move({ type: 'select', piece: 'can' })
  move({ type: 'drop', target: 'drain' })
  change({ type: 'tick', seconds: 3 })
  move({ type: 'drop', target: 'papers' })
  assert.equal(shift.combo, 1)
  assert.equal(shift.cabinet.used, true)
  assert.equal(shift.done, 0)
  move({ type: 'drop', target: 'papers' })
  assert.equal(shift.combo, 0)
})

test('Matcha spends the reserve only when a dry tank accepts a valid rinse', () => {
  const ready = cabinetShift(123, 'bottleLegendary', 0, 'water')
  const dry = { ...ready, event: { kind: 'water', charges: 0, refillAt: 6 } }
  const move = (shift, action) => cabinetRules(shift, { type: 'move', id: 0, action })
  const selected = move(dry, { type: 'select', piece: 'can' }).shift
  const wrong = move(selected, { type: 'drop', target: 'papers' }).shift
  assert.equal(wrong.cabinet.used, false)
  const rinsing = move(selected, { type: 'drop', target: 'drain' }).shift
  assert.equal(rinsing.cabinet.used, true)
  assert.equal(rinsing.sink.remaining, 3)
  assert.equal(rinsing.event.charges, 0)
  const spent = { ...selected, cabinet: { ...selected.cabinet, used: true } }
  assert.equal(move(spent, { type: 'drop', target: 'drain' }).effect, 'blocked')
})

test('Rich Milk hand-presses once and standard controls still obey the outage', () => {
  const press = { type: 'move', id: 0, action: { type: 'select', piece: 'box', tool: 'press' } }
  const ready = cabinetShift(123, 'cartonLegendary', 0, 'outage')
  const result = cabinetRules(ready, press)
  assert.equal(result.effect, 'press')
  assert.equal(result.shift.benches[0].state.preparation, 'flat')
  assert.equal(result.shift.cabinet.used, true)
  const spent = { ...ready, cabinet: { ...ready.cabinet, used: true } }
  assert.equal(cabinetRules(spent, press).effect, 'blocked')
  const training = cabinetShift(123, 'canEpic', 0, 'outage')
  assert.equal(cabinetRules(training, press).effect, 'blocked')
})
