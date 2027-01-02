import test from 'node:test'
import assert from 'node:assert/strict'
import { begin, stages, campaignRules } from '../src/campaign/journey.ts'
import { levels } from '../src/game/sorting.ts'
import { beltCapacity, startShift, rinseDuration } from '../src/game/shift.ts'

function run(item, owned) {
  const level = levels.findIndex((l) => l.item === item)
  let s = begin({ ...stages[0], orders: [{ level, id: 0, condition: 'standard' }] }, 1, owned)
  const send = (command) => {
    s = campaignRules(s, command).shift
  }
  const move = (action) => send({ type: 'move', id: 0, action })
  if (item === 'carton') {
    move({ type: 'select', piece: item })
    move({ type: 'drop', target: 'drain' })
    send({ type: 'tick', seconds: 3 })
  }
  return s.benches[0].state
}

test('automatic tools respect preparation order and leave manual tasks intact', () => {
  assert.equal(run('box', ['press']).preparation, 'flat')
  assert.equal(run('carton', ['press']).preparation, 'raw')
  assert.equal(run('carton', ['scissors']).preparation, 'cut')
  assert.equal(run('carton', ['scissors', 'press']).preparation, 'flat')
  assert.equal(run('carton', []).preparation, 'raw')
})

test('extra bench accepts a delivery, faster tap and large belt stay out of Arcade', () => {
  let s = begin(stages[1], 1, ['bench', 'faucet', 'belt'])
  for (const id of [1, 2]) s = campaignRules(s, { type: 'pick', id }).shift
  assert.equal(s.active, 2)
  assert.equal(s.benches[2].id, 2)
  assert.equal(beltCapacity(s), 8)
  assert.equal(rinseDuration(s, 'dirty'), 4)
  const arcade = startShift(1)
  assert.equal(arcade.benches.length, 2)
  assert.equal(beltCapacity(arcade), 6)
  assert.equal(rinseDuration(arcade, 'standard'), 3)
})
