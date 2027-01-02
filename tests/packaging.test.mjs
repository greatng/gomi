import test from 'node:test'
import assert from 'node:assert/strict'
import { levels } from '../src/game/sorting.ts'
import { edition, packaging, tiers } from '../src/collection/packaging.ts'

test('every item has four distinct, reproducible prints with weighted rarity', () => {
  for (const { item } of levels) {
    const designs = tiers.map((t) => edition(item, t))
    assert.equal(new Set(designs.map((d) => d.ja)).size, 4, item)
    assert.equal(new Set(designs.map((d) => d.color)).size, 4, item)
    const counts = { Normal: 0, Rare: 0, Legendary: 0, Epic: 0 }
    for (let i = 0; i < 10000; i++) {
      const design = packaging(item, i, i % 2)
      counts[design.tier]++
      assert.deepEqual(design, packaging(item, i, i % 2))
    }
    for (const [tier, expected] of Object.entries({ Normal: 6000, Rare: 2500, Legendary: 1000, Epic: 500 }))
      assert.ok(Math.abs(counts[tier] - expected) < 200, item + ' ' + tier)
  }
})
