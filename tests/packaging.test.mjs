import test from 'node:test'
import assert from 'node:assert/strict'
import { levels } from '../src/game.ts'
import { packaging } from '../src/packaging.ts'

test('all items rotate prints and colors predictably across batches', () => {
  for (const { item } of levels) {
    const designs = [0, 1, 2].map((batch) => packaging(item, 123, batch))
    assert.deepEqual(designs[0], packaging(item, 123))
    assert.equal(new Set(designs.map((d) => d.ja)).size, 3, item)
    assert.equal(new Set(designs.map((d) => d.color)).size, 3, item)
    assert.ok([1, 2, 3, 4, 5, 6].some((seed) => packaging(item, seed).ja !== designs[0].ja))
  }
})
