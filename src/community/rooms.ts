import type { Shift, Command, Transition } from '../game/shift'
import type { GameSession } from '../game/session'
import { prompt } from '../game/shift'

interface Player {
  id: string
  name: string
  ready: boolean
  connected: boolean
  slot: number
  score: number
  done: number
}
interface Room {
  type: 'state'
  code: string
  mode: 'coop' | 'versus' | 'battle'
  players: Player[]
  you: string
  phase: 'lobby' | 'playing' | 'results'
  winners: string[]
  shift: Shift | null
  event?: Omit<Transition, 'shift'> & { playerId?: string }
}
type Message =
  | Room
  | { type: 'welcome'; token: string; code: string }
  | { type: 'error'; message: string }
  | { type: 'event'; event: Room['event'] }

export function createRooms(
  start: (session: GameSession) => void,
  leave: () => void,
  notice: (text: string) => void,
) {
  const element = (id: string) => document.getElementById(id)!
  const field = (id: string) => element(id) as HTMLInputElement
  const lobby = element('lobby') as HTMLDialogElement
  const menu = element('menu') as HTMLDialogElement
  const note = element('room-note')
  const storageKey = 'gomi.worker'
  let socket: WebSocket | undefined
  let room: Room | undefined
  let auth: { code: string; token: string } | undefined
  let pending: ((success: boolean) => void) | undefined
  let snapshot: Shift
  const listeners = new Set<(event: Transition) => void>()
  function transmit(data: object) {
    if (socket?.readyState !== WebSocket.OPEN) return false
    socket.send(JSON.stringify(data))
    return true
  }
  const session: GameSession = {
    get snapshot() {
      return snapshot
    },
    dispatch: (command) => {
      transmit(command)
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    dispose() {
      listeners.clear()
      socket?.close()
    },
  }
  const active = () => room?.phase === 'playing'
  function open() {
    menu.close()
    if (!lobby.open) lobby.showModal()
  }
  function display(r: Room) {
    const me = r.players.find((p) => p.id === r.you)!
    element('setup').hidden = true
    element('room-title').textContent = r.mode.toUpperCase() + ' · ' + r.code
    element('workers').textContent = r.players
      .map(
        (p) =>
          (p.id === me.id ? 'You · ' : '') +
          p.name +
          ' — ' +
          (!p.connected
            ? 'offline'
            : r.phase === 'lobby'
              ? p.ready
                ? 'ready'
                : 'waiting'
              : p.score + ' pts'),
      )
      .join('\n')
    element('ready').hidden = r.phase === 'playing'
    element('invite').hidden = r.phase !== 'lobby'
    element('back-game').hidden = r.phase !== 'playing'
    element('ready').textContent = r.phase === 'results' ? 'Rematch' : me.ready ? 'Cancel ready' : 'Ready'
    note.textContent =
      r.phase === 'results'
        ? r.winners.length
          ? 'Winner · ' +
            r.players
              .filter((p) => r.winners.includes(p.id))
              .map((p) => p.name)
              .join(' & ')
          : 'Shift over'
        : r.mode === 'coop'
          ? 'Share one sink and score. You own bench ' + (me.slot ? 'B' : 'A') + '.'
          : r.mode === 'battle'
            ? 'Every six successes send the next player an early delivery.'
            : 'Same deliveries. Highest score wins.'
  }
  function receive(r: Room) {
    const playing = active()
    room = r
    display(r)
    if (!r.shift || r.phase !== 'playing') {
      pending?.(false)
      open()
      return
    }
    const prior = snapshot
    snapshot = r.shift
    if (!playing) {
      lobby.close()
      start(session)
      return
    }
    const own = r.event?.playerId === r.you
    const effect = own ? r.event!.effect : 'tick'
    const event: Transition = {
      shift: snapshot,
      effect,
      message: own ? r.event!.message : prompt(snapshot),
      target: r.event?.target,
    }
    if (prior?.sink && !snapshot.sink && !own) event.effect = 'rinse'
    listeners.forEach((fn) => fn(event))
    if (own && ['select', 'detach', 'sort', 'pour', 'rinse-start', 'blocked', 'wrong'].includes(effect))
      pending?.(effect !== 'blocked' && effect !== 'wrong')
  }
  function connect(data: object) {
    if (!/^https?:$/.test(location.protocol)) {
      note.textContent = 'Rooms need the hosted game. Start the room server with npm run rooms.'
      return
    }
    socket?.close()
    const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/rooms')
    socket = ws
    note.textContent = 'Connecting…'
    ws.onopen = () => ws.send(JSON.stringify(data))
    ws.onmessage = (e) => {
      if (ws !== socket) return
      const msg: Message = JSON.parse(e.data)
      if (msg.type === 'state') receive(msg)
      if (msg.type === 'welcome') {
        auth = { code: msg.code, token: msg.token }
        try {
          sessionStorage.setItem(storageKey, JSON.stringify(auth))
        } catch {}
      }
      if (msg.type === 'error') {
        pending?.(false)
        note.textContent = msg.message
        if (!lobby.open) notice(msg.message)
      }
      if (msg.type === 'event' && msg.event?.effect === 'overflow') notice(msg.event.message)
    }
    ws.onclose = () => {
      if (ws !== socket) return
      pending?.(false)
      open()
      note.textContent = 'Room connection closed. Check the room server.'
      if (auth) {
        element('back-game').hidden = false
        element('back-game').textContent = 'Reconnect'
      }
    }
  }
  function exit() {
    transmit({ type: 'leave' })
    socket?.close()
    socket = undefined
    room = undefined
    auth = undefined
    pending?.(false)
    try {
      sessionStorage.removeItem(storageKey)
    } catch {}
    lobby.close()
    element('room-title').textContent = 'Private room'
    element('setup').hidden = false
    element('workers').textContent = ''
    for (const id of ['ready', 'invite', 'back-game']) element(id).hidden = true
    note.textContent = ''
    leave()
  }
  element('friends').onclick = open
  element('host').onclick = () =>
    connect({ type: 'create', mode: field('kind').value, name: field('worker').value })
  element('join').onclick = () =>
    connect({ type: 'join', code: field('code').value, name: field('worker').value })
  element('ready').onclick = () =>
    transmit(
      room?.phase === 'results'
        ? { type: 'rematch' }
        : { type: 'ready', ready: !room?.players.find((p) => p.id === room?.you)?.ready },
    )
  element('leave').onclick = exit
  lobby.oncancel = (e) => {
    e.preventDefault()
    if (active()) lobby.close()
    else exit()
  }
  element('back-game').onclick = () => {
    if (auth && socket?.readyState !== WebSocket.OPEN) {
      room = undefined
      element('back-game').textContent = 'Return to match'
      connect({ type: 'resume', ...auth })
    } else lobby.close()
  }
  element('invite').onclick = async () => {
    if (!room) return
    const link = location.origin + location.pathname + '?room=' + room.code
    try {
      await navigator.clipboard.writeText(link)
      note.textContent = 'Invite copied.'
    } catch {
      window.prompt('Copy invite', link)
    }
  }
  function resume() {
    const code = new URLSearchParams(location.search).get('room')
    try {
      auth = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null') ?? undefined
    } catch {}
    if (auth && (!code || code === auth.code)) {
      open()
      connect({ type: 'resume', ...auth })
    } else if (code) {
      field('code').value = code
      open()
    }
  }
  return {
    session,
    open,
    resume,
    active,
    header: () =>
      room?.mode === 'coop'
        ? 'Bench ' + (snapshot.active ? 'B' : 'A')
        : 'Rival ' +
          Math.max(0, ...(room?.players.filter((p) => p.id !== room?.you).map((p) => p.score) ?? [])),
    async move(command: Command) {
      if (pending || !transmit(command)) return false
      return new Promise<boolean>((resolve) => {
        const timer = setTimeout(() => pending?.(false), 4000)
        pending = (success) => {
          clearTimeout(timer)
          pending = undefined
          resolve(success)
        }
      })
    },
  }
}
