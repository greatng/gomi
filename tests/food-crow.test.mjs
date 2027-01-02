import test from 'node:test'
import assert from 'node:assert/strict'
import { begin, campaignRules, stages } from '../src/campaign/journey.ts'
import { encounter, foodTarget, visitPhase } from '../src/game/visitors.ts'

test('Karasu targets the bento instead of the jar in Closing time', () => {
  const ready = begin(stages[19])
  assert.equal(ready.visitor.id, 2)
  assert.equal(foodTarget(ready), 'Bento box')
  assert.match(visitPhase(ready).label, /Bento box.*6 seconds left/)
  const other = campaignRules(ready, { type: 'pick', id: 1 }).shift
  assert.equal(other.benches[1].id, 1)
  const shoo = campaignRules(other, { type: 'greet', id: 2 })
  assert.equal(shoo.effect, 'greet')
  assert.equal(shoo.shift.visitor, undefined)
  assert.deepEqual(shoo.shift.queue, other.queue)

  const locked = campaignRules(other, { type: 'tick', seconds: 6 }).shift
  assert.equal(visitPhase(locked).locked, true)
  assert.match(visitPhase(locked).label, /Bento box.*3 seconds/)
  assert.equal(campaignRules(locked, { type: 'greet', id: 2 }).effect, 'blocked')
  assert.equal(campaignRules(locked, { type: 'pick', id: 2 }).effect, 'blocked')
  const returned = campaignRules(locked, { type: 'tick', seconds: 3 }).shift
  assert.equal(returned.visitor, undefined)
  assert.deepEqual(returned.queue[0], other.queue[0])
})

test('the next encounter skips nonfood and picks the first food in its delivery group', () => {
  const stage = stages[29]
  const ready = begin(stage)
  assert.equal(foodTarget(ready), 'Shaved ice')
  const late = { ...ready, queue: stage.orders.slice(10), visitor: undefined }
  assert.equal(encounter(late).id, 10)
  assert.equal(foodTarget({ ...late, visitor: encounter(late) }), 'Yogurt')
})

test('legacy campaign checkpoints keep the original parcel and labels', () => {
  const ready = { ...begin(stages[19]), visitor: undefined, legacyEvents: true }
  const old = { ...ready, visitor: encounter(ready) }
  assert.equal(old.visitor.id, 1)
  assert.equal(foodTarget(old), undefined)
  assert.equal(visitPhase(old).label, 'Shoo Karasu, 6 seconds left')
})
