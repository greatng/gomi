import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step, levels, suggested } from '../src/game.ts'
import { load, save } from '../src/save.ts'

const select = (piece) => ({ type: 'select', piece })
const drop = (target) => ({ type: 'drop', target })
const play = (state, ...actions) => actions.reduce((s, action) => step(s, action).state, state)
const next = { type: 'next' }
const replay = { type: 'replay' }
const can = [select('can'), drop('drain'), drop('metal')]

test('preparation scores only once and a wrong bin resets the streak', () => {
  const rinsed = play(initial(), ...can.slice(0, 2))
  assert.equal(rinsed.score, 50)
  const wrong = step(rinsed, drop('drain'))
  assert.equal(wrong.effect, 'wrong')
  assert.equal(wrong.state.combo, 0)
  assert.equal(wrong.state.score, 50)
  assert.equal(wrong.state.selected, 'can')
  assert.equal(play(wrong.state, drop('metal')).score, 150)
})

test('replay restores level checkpoint and cannot farm score', () => {
  assert.equal(play(initial(), next).level, 0)
  const bottle = play(initial(), ...can, next)
  const partial = play(bottle, select('cap'), drop('plastic'), select('label'), drop('plastic'))
  assert.equal(partial.score, 450)
  assert.deepEqual(play(partial, replay), { ...bottle, best: 450 })
})

test('loose bottle parts may be sorted after PET', () => {
  const bottle = play(initial(1), select('bottle'), drop('drain'))
  assert.equal(bottle.washed, 0)
  const ready = play(bottle, select('cap'), select('bottle'), drop('drain'), drop('drain'))
  assert.equal(suggested(ready), null)
  const loose = play(ready, select('label'), select('bottle'), drop('pet'))
  assert.equal(loose.complete, false)
  const end = play(loose, select('cap'), drop('plastic'), select('label'), drop('plastic'))
  assert.equal(end.complete, true)
  assert.deepEqual(play(end, drop('plastic')), end)
})

test('bento blocks food until open and rinse until cleared, then restarts with best', () => {
  const blocked = play(initial(2), select('rice'), select('tray'), drop('drain'))
  assert.deepEqual(blocked.loose, [])
  assert.equal(blocked.washed, 0)
  const end = play(
    blocked,
    select('lid'),
    drop('plastic'),
    select('rice'),
    drop('burnable'),
    select('tray'),
    drop('drain'),
    drop('plastic'),
  )
  assert.equal(end.complete, true)
  assert.equal(end.score, 450)
  assert.deepEqual(play(end, replay), initial(0, 450))
})

test('save round trip at each stage and recovery from unavailable storage', () => {
  let data = 'bad'
  const store = {
    getItem: () => data,
    setItem: (_, json) => {
      data = json
    },
  }
  assert.deepEqual(load(store), initial())
  for (const s of [initial(), play(initial(), ...can), play(initial(), ...can, next, select('cap'))]) {
    save(s, store)
    assert.deepEqual(load(store), s)
  }
  save(initial(levels.length), store)
  assert.deepEqual(load(store), initial())
  const denied = () => {
    throw new Error('denied')
  }
  save(initial(), { setItem: denied })
  assert.deepEqual(load({ getItem: denied }), initial())
})
