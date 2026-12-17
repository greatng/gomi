import { sound } from './audio'
import { makeBento } from './bento'
import { makeBottle } from './bottle'
import { drawCalendar } from './calendar'
import { makeCan } from './can'
import { hint, levels, step, type Action, type Destination, type Piece } from './game'
import { wireInput } from './input'
import type { Model } from './model'
import { load, save } from './save'
import { createScene } from './scene'
import { createUI } from './ui'
import './style.css'

const root = document.querySelector('main')!
const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
const ui = createUI(root)
let state = load()
let model: Model
let busy = false

const scene = createScene(canvas, () => {
  if (!model) return
  for (const piece of levels[state.level].pieces) {
    ui.position(piece, scene.point(model.anchors[piece]()))
  }
})

function loadLevel() {
  const { item } = levels[state.level]
  const models = { can: makeCan, bottle: makeBottle, bento: makeBento }
  model = models[item](scene.render)
  for (const piece of state.loose) model.detach?.(piece, 1)
  for (const piece of state.sorted) model.sort(piece)
  if (item === 'bottle' && state.washed > 0) model.drain?.(true, 1)
  ui.update(state)
  scene.setModel(model)
  drawCalendar(item)
}

async function dispatch(action: Action) {
  if (busy) return false
  const previous = state
  const wasKeyboard =
    root.matches(':focus-within') && Boolean(document.activeElement?.matches(':focus-visible'))
  const { state: updated, effect, message } = step(state, action)
  state = updated
  save(state)

  switch (effect) {
    case 'start':
      loadLevel()
      if (wasKeyboard) ui.focusFirst()
      break
    case 'detach':
      if (action.type === 'select') {
        busy = true
        sound(action.piece === 'cap' ? 'click' : 'peel')
        await scene.animate(300, (p) => model.detach?.(action.piece, p))
        busy = false
      }
      break
    case 'pour':
    case 'rinse': {
      busy = true
      sound('water')
      await scene.animate(660, (p) => {
        model.drain?.(effect === 'pour', p)
        const outlet = model.anchors.outlet
        if (outlet) ui.flow(effect, scene.point(outlet()), p)
      })
      busy = false
      break
    }
    case 'sort':
      if (action.type === 'drop' && previous.selected) {
        ui.flyTo(previous.selected, action.target)
        model.sort(previous.selected)
        scene.render()
        sound(state.complete ? 'done' : 'drop')
      }
      break
    case 'wrong':
      if (action.type === 'drop') ui.shake(action.target)
      break
  }

  ui.update(state)
  ui.tell(
    message,
    effect === 'wrong' ? 'wrong' : ['sort', 'pour', 'rinse'].includes(effect) ? 'good' : 'normal',
  )
  if (wasKeyboard && effect === 'sort') {
    if (state.complete) (ui.next.hidden ? ui.replay : ui.next).focus()
    else ui.focusFirst()
  }
  return effect !== 'wrong'
}

wireInput(root, {
  select(piece) {
    void dispatch({ type: 'select', piece })
  },
  drop(target) {
    void dispatch({ type: 'drop', target })
  },
  async drag(piece: Piece, target: Destination) {
    if ((await dispatch({ type: 'select', piece })) && state.selected === piece) {
      await dispatch({ type: 'drop', target })
    }
  },
  missed() {
    ui.tell('Drop the piece over a destination.')
  },
  blocked() {
    return busy
  },
})
ui.next.addEventListener('click', () => {
  void dispatch({ type: 'next' })
})
ui.replay.addEventListener('click', () => {
  void dispatch({ type: 'replay' })
})

loadLevel()
ui.tell(hint(state))
