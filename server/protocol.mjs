import { total } from '../src/game/shift.ts'

const modes = new Set(['versus', 'coop', 'battle'])
const pieces = new Set(['can', 'cap', 'label', 'bottle', 'lid', 'rice', 'tray','carton','news','box','jar','jarLid','issho','stopper','foil', 'cup', 'wrapper', 'crumbs', 'seal', 'pot'])
const destinations = new Set(['metal', 'pet', 'plastic', 'drain', 'burnable','cartons','papers','cardboard','glass','returnable','lids'])
const roomCode = /^[A-Z2-9]{6}$/
const tokenFormat = /^[A-Za-z0-9_-]{32}$/
const object = (data) => Boolean(data && typeof data === 'object' && !Array.isArray(data))
const itemId = (id) => Number.isSafeInteger(id) && id >= 0 && id < total
const benchSlot = (slot) => slot === 0 || slot === 1

function playerName(value) {
  if (typeof value !== 'string') return
  const name = value.trim()
  if (name.length >= 1 && name.length <= 24 && !/[\p{Cc}\p{Cf}]/u.test(name)) return name
}

export function parseCommand(data) {
  let message
  try {
    message = JSON.parse(data)
  } catch {
    return
  }
  if (!object(message)) return
  const { type, mode, ready, id, slot, action, token } = message
  const code = typeof message.code === 'string' ? message.code.trim().toUpperCase() : ''
  switch (type) {
    case 'create': {
      const name = playerName(message.name)
      if (modes.has(mode) && name) return { type, mode, name }
      return
    }
    case 'join': {
      const name = playerName(message.name)
      if (roomCode.test(code) && name) return { type, code, name }
      return
    }
    case 'resume':
      if (roomCode.test(code) && typeof token === 'string' && tokenFormat.test(token)) return { type, code, token }
      return
    case 'ready':
      if (typeof ready === 'boolean') return { type, ready }
      return
    case 'pick':
      if (itemId(id)) return { type, id }
      return
    case 'focus':
      if (benchSlot(slot)) return { type, slot }
      return
    case 'move':
      if (!itemId(id) || !object(action)) return
      if (action.type === 'select' && pieces.has(action.piece)) return { type, id, action: { type: 'select', piece: action.piece } }
      if (action.type === 'drop' && destinations.has(action.target)) return { type, id, action: { type: 'drop', target: action.target } }
      return
    case 'leave':
    case 'rematch':
      return { type }
  }
}
