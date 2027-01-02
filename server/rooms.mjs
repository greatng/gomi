import { randomBytes, randomInt, randomUUID } from 'node:crypto'
import { reduceShift, startShift } from '../src/game/shift.ts'
import { feverCombo } from '../src/game/arcade-clock.ts'

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const isTerminal = (shift) => shift.status === 'won' || shift.status === 'lost'
const freshSeed = () => randomBytes(4).readUInt32LE()

function clockStarts(shift) {
  return reduceShift(shift, { type: 'focus', slot: 0 }).shift
}

export function createRooms({ send, reconnectMs = 45_000, maxRooms = 128, now = Date.now }) {
  const rooms = new Map()
  const members = new Map()

  function error(socket, message) {
    send(socket, { type: 'error', message })
  }

  function newCode() {
    let code
    do {
      code = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join('')
    } while (rooms.has(code))
    return code
  }

  function shiftFor(room, player) {
    if (room.mode === 'coop') return room.shared ? { ...room.shared, active: player.slot } : null
    return player.shift
  }

  function broadcast(room, event) {
    const players = room.players.map((player) => {
      const shift = shiftFor(room, player)
      return {
        id: player.id,
        name: player.name,
        slot: player.slot,
        ready: player.ready,
        connected: Boolean(player.socket),
        score: shift?.score ?? 0,
        done: shift?.done ?? 0,
        status: shift?.status ?? 'ready',
        ...(room.mode === 'battle' ? { incoming: player.attacks } : {}),
      }
    })
    for (const player of room.players) {
      if (!player.socket) continue
      send(player.socket, {
        type: 'state',
        code: room.code,
        mode: room.mode,
        phase: room.phase,
        players,
        you: player.id,
        shift: shiftFor(room, player),
        winners: room.winners,
        event: event instanceof Map ? event.get(player.id) : event,
      })
    }
  }

  function attach(room, player, socket) {
    const oldSocket = player.socket
    if (oldSocket) {
      members.delete(oldSocket)
      oldSocket.close(4001, 'Session resumed elsewhere')
    }
    player.socket = socket
    player.departedAt = null
    members.set(socket, { room, player })
    send(socket, { type: 'welcome', code: room.code, token: player.token, playerId: player.id })
    broadcast(room)
  }

  function join(room, name, socket) {
    const slot = Array.from({ length: room.limit }, (_, index) => index)
      .find((index) => room.players.every((player) => player.slot !== index))
    const player = {
      id: randomUUID(), token: randomBytes(24).toString('base64url'), slot, name,
      socket: null, ready: false, departedAt: null, shift: null, attacks: 0,
    }
    room.players.push(player)
    room.players.sort((a, b) => a.slot - b.slot)
    attach(room, player, socket)
  }

  function accept(socket, command) {
    if (members.has(socket)) return error(socket, 'Leave your current room first.')
    if (command.type === 'create') {
      if (rooms.size >= maxRooms) return error(socket, 'The room service is full. Try again shortly.')
      const room = {
        code: newCode(), mode: command.mode, limit: command.mode === 'battle' ? 4 : 2,
        phase: 'lobby', players: [], shared: null, winners: [],
      }
      rooms.set(room.code, room)
      join(room, command.name, socket)
      return
    }
    const room = rooms.get(command.code)
    if (!room) return error(socket, 'Room unavailable.')
    if (command.type === 'resume') {
      const player = room.players.find((entry) => entry.token === command.token)
      if (!player || (player.departedAt !== null && now() - player.departedAt >= reconnectMs)) {
        return error(socket, 'Room session expired.')
      }
      attach(room, player, socket)
    } else if (room.phase !== 'lobby' || room.players.length >= room.limit) {
      error(socket, 'Room is full or has already started.')
    } else {
      join(room, command.name, socket)
    }
  }

  function maybeStart(room) {
    if (room.players.length < 2 || room.players.some((player) => !player.socket || !player.ready)) return
    const seed = freshSeed()
    room.phase = 'playing'
    if (room.mode === 'coop') {
      room.shared = clockStarts(startShift(seed))
    } else {
      for (const player of room.players) player.shift = clockStarts(startShift(seed))
    }
  }

  function conclude(room, forfeited = false) {
    if (room.phase !== 'playing') return
    if (room.mode === 'coop') {
      if (!forfeited && !isTerminal(room.shared)) return
      room.winners = !forfeited && room.shared.status === 'won' ? room.players.map((player) => player.id) : []
    } else {
      if (!forfeited && room.players.some((player) => !isTerminal(player.shift))) return
      const eligible = room.players.filter((player) => !forfeited || player.socket)
      const rank = (a, b) => b.shift.score - a.shift.score || b.shift.done - a.shift.done
      eligible.sort(rank)
      room.winners = eligible.filter((player) => rank(eligible[0], player) === 0).map((player) => player.id)
    }
    room.phase = 'results'
  }

  function flushAttacks(player) {
    while (player.attacks > 0) {
      const delivered = reduceShift(player.shift, { type: 'deliver' }).shift
      if (delivered === player.shift) break
      player.shift = delivered
      player.attacks--
    }
    if (player.shift.cursor === player.shift.total || isTerminal(player.shift)) player.attacks = 0
  }

  function updateBattle(room, player, previousCombo) {
    if (room.mode !== 'battle') return
    flushAttacks(player)
    if (player.shift.combo <= previousCombo || player.shift.combo % feverCombo !== 0) return
    const index = room.players.indexOf(player)
    const opponents = [...room.players.slice(index + 1), ...room.players.slice(0, index)]
    const opponent = opponents.find((entry) => !isTerminal(entry.shift) && entry.shift.cursor < entry.shift.total)
    if (!opponent) return
    opponent.attacks = Math.min(6, opponent.attacks + 1)
    flushAttacks(opponent)
  }

  function play(room, player, command) {
    if (room.mode === 'coop') {
      if (command.type === 'focus' && command.slot !== player.slot) {
        return { effect: 'blocked', message: 'You control your own workbench.', playerId: player.id }
      }
      const bench = room.shared.benches[player.slot]
      if (command.type === 'pick' && bench && !bench.state.complete) {
        return { effect: 'blocked', message: 'Finish your workbench before taking another item.', playerId: player.id }
      }
      const ownBench = reduceShift(room.shared, { type: 'focus', slot: player.slot }).shift
      const { shift, ...event } = reduceShift(ownBench, command)
      room.shared = shift
      return { ...event, playerId: player.id }
    }
    const previousCombo = player.shift.combo
    const { shift, ...event } = reduceShift(player.shift, command)
    player.shift = shift
    updateBattle(room, player, previousCombo)
    return { ...event, playerId: player.id }
  }

  function detach(socket, intentional = false) {
    const membership = members.get(socket)
    if (!membership) return
    members.delete(socket)
    const { room, player } = membership
    player.socket = null
    player.departedAt = now()
    player.ready = false
    if (intentional) {
      room.players = room.players.filter((entry) => entry !== player)
      conclude(room, room.mode === 'coop' || room.players.length < 2)
    }
    if (!room.players.length) rooms.delete(room.code)
    else broadcast(room)
  }

  function receive(socket, command) {
    if (['create', 'join', 'resume'].includes(command.type)) return accept(socket, command)
    const membership = members.get(socket)
    if (!membership) return error(socket, 'Join or create a room first.')
    const { room, player } = membership
    if (command.type === 'leave') return detach(socket, true)
    if (command.type === 'ready') {
      if (room.phase !== 'lobby') return error(socket, 'The lobby is closed.')
      player.ready = command.ready
      maybeStart(room)
      broadcast(room)
      return
    }
    if (command.type === 'rematch') {
      if (room.phase !== 'results') return error(socket, 'Finish the current match first.')
      room.phase = 'lobby'
      room.shared = null
      room.winners = []
      for (const entry of room.players) {
        entry.ready = false
        entry.shift = null
        entry.attacks = 0
      }
      broadcast(room)
      return
    }
    if (room.phase !== 'playing') return error(socket, 'Start the match first.')
    const event = play(room, player, command)
    conclude(room)
    broadcast(room, event)
  }

  function tick(seconds = 1) {
    for (const room of rooms.values()) {
      const expired = room.players.filter((player) => player.departedAt !== null && now() - player.departedAt >= reconnectMs)
      if (expired.length) {
        room.players = room.players.filter((player) => !expired.includes(player))
        conclude(room, room.mode === 'coop' || room.players.length < 2)
      }
      if (!room.players.length) {
        rooms.delete(room.code)
        continue
      }
      if (room.phase === 'playing') {
        if (room.mode === 'coop') {
          const { shift, ...event } = reduceShift(room.shared, { type: 'tick', seconds })
          room.shared = shift
          conclude(room)
          broadcast(room, event)
        } else {
          const events = new Map()
          const previousCombos = room.players.map((player) => player.shift.combo)
          for (const player of room.players) {
            const { shift, ...event } = reduceShift(player.shift, { type: 'tick', seconds })
            player.shift = shift
            events.set(player.id, { ...event, playerId: player.id })
          }
          room.players.forEach((player, index) => updateBattle(room, player, previousCombos[index]))
          conclude(room)
          broadcast(room, events)
        }
      } else if (expired.length) {
        broadcast(room)
      }
    }
  }

  return { receive, detach, tick }
}
