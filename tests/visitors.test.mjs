import test from 'node:test'
import assert from 'node:assert/strict'
import { begin, campaignRules, journey, stages } from '../src/campaign/journey.ts'
import { visitPhase } from '../src/game/visitors.ts'

const advance = (s, seconds) => campaignRules(s, { type: 'tick', seconds }).shift
const greet = { type: 'greet', id: 1 }
const pick = { type: 'pick', id: 1 }
const start = { type: 'focus', slot: 0 }

test('crow takes only its parcel, then returns it without changing score or order', () => {
  const ready = begin(stages[3])
  assert.equal(advance(ready, 20).elapsed, 0)
  const busy = advance(campaignRules(ready, start).shift, 6)
  assert.equal(visitPhase(busy).locked, true)
  assert.equal(campaignRules(busy, pick).effect, 'blocked')
  assert.equal(campaignRules(busy, greet).effect, 'blocked')
  const other = campaignRules(busy, { type: 'pick', id: 2 }).shift
  assert.equal(other.benches[1].id, 2)
  const restored = advance(busy, 3)
  assert.equal(restored.visitor, undefined)
  assert.deepEqual(restored.queue, ready.queue)
  assert.equal(restored.lost, 0)
  assert.equal(restored.score, 0)
  assert.equal(campaignRules(restored, pick).shift.benches[1].id, 1)
})
test('visitors can be dismissed with both benches occupied, and reset on retry', () => {
  for (const index of [3, 6]) {
    const full = campaignRules(begin(stages[index]), { type: 'pick', id: 2 }).shift
    const result = campaignRules(full, greet)
    assert.equal(result.shift.visitor, undefined)
    assert.deepEqual(result.shift.benches, full.benches)
    assert.equal(campaignRules(result.shift, greet).effect, 'blocked')
    assert.equal(campaignRules(result.shift, { type: 'retry' }).shift.visitor.id, 1)
  }
})
test('pre-visitor checkpoint picks still load the correct parcel', () => {
  const store = {
    getItem(key) {
      if (key.endsWith('current')) return '3'
      if (key.endsWith('run3')) return JSON.stringify([start, { type: 'tick', seconds: 7 }, pick])
      if (/stars[012]$/.test(key)) return '{"stars":1,"score":100,"time":25}'
      return null
    },
    setItem() {},
  }
  const s = journey(store).session.snapshot
  assert.equal(s.benches[1].id, 1)
  assert.equal(s.elapsed, 7)
  assert.equal(s.visitor, undefined)
})
