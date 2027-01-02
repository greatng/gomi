import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, levels } from '../src/game/sorting.ts'
import { cleanliness } from '../src/game/cleanliness.ts'

const item = (name) => initial(levels.findIndex((level) => level.item === name))

test('pouring tea leaves the bottle dirty until the rinse finishes', () => {
  const poured = { ...item('bottle'), washed: 1 }
  assert.equal(cleanliness(poured).kind, 'dirty')
  assert.equal(cleanliness(poured, 2).kind, 'washing')
  const rinsed = { ...poured, washed: 2 }
  assert.equal(cleanliness(rinsed).kind, 'clean')
  assert.equal(cleanliness({ ...rinsed, sorted: ['bottle'] }), undefined)
  assert.equal(cleanliness(item('news')), undefined)
})
