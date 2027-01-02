import test from 'node:test'
import assert from 'node:assert/strict'
import { districtRules } from '../src/modes/district.ts'
import { startShift } from '../src/game/shift.ts'
import { validShift } from '../src/game/arcade-save.ts'

const move = (id, action) => ({ type: 'move', id, action })
const select = (id, piece) => move(id, { type: 'select', piece })
const drop = (id, target) => move(id, { type: 'drop', target })
const pick = { type: 'pick', id: 1 }
const tick = (seconds) => ({ type: 'tick', seconds })
function play(...commands) {
  return commands.reduce((s, c) => districtRules(s, c).shift, startShift(100))
}
test('lab pulse checks the offscreen bench and rewards stabilized benches', () => {
  const start = [select(0, 'can'), drop(0, 'drain'), tick(3)]
  const clean = play(...start, tick(17))
  assert.equal(clean.score, 400)
  const parked = play(...start, pick, { type: 'focus', slot: 0 }, tick(17))
  assert.equal(parked.score, 50)
  assert.equal(parked.combo, 0)
  assert.ok(validShift(parked))
})
