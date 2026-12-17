import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { request } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { WebSocket } from 'ws'
import { createRoomServer } from '../server/index.mjs'

async function fixture(t, options = {}) {
  const root = await mkdtemp(path.join(tmpdir(), 'gomi-room-'))
  await writeFile(path.join(root, 'index.html'), '<p>Gomi</p>')
  const app = createRoomServer({ dist: root, multiplayer: true, tickMs: 20_000, ...options })
  app.server.listen(0, '127.0.0.1')
  await once(app.server, 'listening')
  t.after(async () => {
    await app.close()
    await rm(root, { recursive: true, force: true })
  })
  const port = app.server.address().port
  return { ...app, root, port, http: `http://127.0.0.1:${port}`, ws: `ws://127.0.0.1:${port}/rooms` }
}

async function connect(url) {
  const socket = new WebSocket(url)
  const messages = []
  const waiting = new Set()
  socket.on('message', (raw) => {
    messages.push(JSON.parse(raw.toString()))
    for (const check of waiting) check()
  })
  await once(socket, 'open')
  return {
    socket,
    send(message) { socket.send(JSON.stringify(message)) },
    read(predicate) {
      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          waiting.delete(check)
          reject(new Error('Expected room message did not arrive. Recent messages: ' + JSON.stringify(messages.slice(-2))))
        }, 1500)
        function check() {
          const index = messages.findIndex(predicate)
          if (index < 0) return
          const data = messages[index]
          messages.splice(0, index + 1)
          waiting.delete(check)
          clearTimeout(timeout)
          resolve(data)
        }
        waiting.add(check)
        check()
      })
    },
  }
}

const is = (type) => (message) => message.type === type
const state = (predicate) => (message) => message.type === 'state' && predicate(message)
const select = (id, piece) => ({ type: 'move', id, action: { type: 'select', piece } })
const drop = (id, target) => ({ type: 'move', id, action: { type: 'drop', target } })

async function makeRoom(app, mode, size) {
  const host = await connect(app.ws)
  host.send({ type: 'create', mode, name: 'Host' })
  const credentials = [await host.read(is('welcome'))]
  const { code } = credentials[0]
  const clients = [host]
  for (let index = 1; index < size; index++) {
    const guest = await connect(app.ws)
    guest.send({ type: 'join', code, name: 'Guest ' + index })
    credentials.push(await guest.read(is('welcome')))
    clients.push(guest)
  }
  for (const client of clients) client.send({ type: 'ready', ready: true })
  const opened = await Promise.all(clients.map((client) => client.read(state((s) => s.phase === 'playing'))))
  return { host, clients, opened, code, credentials }
}

test('solo server serves the game but refuses same-origin room connections', async (t) => {
  const app = await fixture(t, { multiplayer: false })
  assert.equal((await fetch(app.http)).status, 200)
  const socket = new WebSocket(app.ws, { origin: app.http })
  const [error] = await once(socket, 'error')
  assert.match(error.message, /403/)
})

test('serves files without directory traversal, external symlinks or cross-origin upgrades', async (t) => {
  const app = await fixture(t)
  const root = await fetch(app.http)
  assert.equal(root.status, 200)
  assert.equal(await root.text(), '<p>Gomi</p>')
  assert.equal((await fetch(app.http, { method: 'HEAD' })).headers.get('content-length'), '11')
  await symlink('/etc/passwd', path.join(app.root, 'escape.txt'))
  assert.equal((await fetch(app.http + '/escape.txt')).status, 404)
  const traversal = await new Promise((resolve, reject) => {
    request({ hostname: '127.0.0.1', port: app.port, path: '/%2e%2e/etc/passwd' }, resolve).on('error', reject).end()
  })
  assert.equal(traversal.statusCode, 400)
  traversal.resume()
  const foreign = new WebSocket(app.ws, { origin: 'https://unrelated.example' })
  const [error] = await once(foreign, 'error')
  assert.match(error.message, /403/)
})

test('versus validates commands, uses one seed, scores independently and permits reconnection', async (t) => {
  const app = await fixture(t)
  const { clients: [host, guest], opened, code, credentials } = await makeRoom(app, 'versus', 2)
  assert.match(code, /^[A-Z2-9]{6}$/)
  assert.equal(opened[0].shift.seed, opened[1].shift.seed)
  assert.equal(opened[0].shift.status, 'running')
  host.send({ type: 'tick', seconds: 100 })
  assert.match((await host.read(is('error'))).message, /Invalid/)
  host.send(select(0, 'can'))
  const selected = await host.read(state((s) => s.event?.effect === 'select'))
  assert.equal(selected.event.playerId, credentials[0].playerId)
  host.send(drop(0, 'drain'))
  await host.read(state((s) => s.event?.effect === 'rinse-start'))
  app.tick(3)
  const rinse = await host.read(state((s) => s.event?.effect === 'rinse'))
  assert.equal(rinse.shift.score, 50)
  const rival = await guest.read(state((s) => s.shift.elapsed === 3))
  assert.equal(rival.shift.score, 0)
  guest.socket.close()
  await host.read(state((s) => s.players.some((player) => !player.connected)))
  const reconnect = await connect(app.ws)
  reconnect.send({ type: 'resume', code, token: credentials[1].token })
  assert.equal((await reconnect.read(is('welcome'))).playerId, credentials[1].playerId)
  assert.equal((await reconnect.read(state((s) => s.players.every((player) => player.connected)))).shift.elapsed, 3)

  app.tick(180)
  const ended = await host.read(state((s) => s.phase === 'results'))
  assert.deepEqual(ended.winners, [credentials[0].playerId])
  host.send({ type: 'rematch' })
  const lobby = await reconnect.read(state((s) => s.phase === 'lobby'))
  assert.equal(lobby.shift, null)
  assert.ok(lobby.players.every((player) => !player.ready))
})

test('co-op fixes each player to their workbench and shares score and sink', async (t) => {
  const app = await fixture(t)
  const { clients: [host, guest], opened, credentials } = await makeRoom(app, 'coop', 2)
  assert.equal(opened[0].shift.active, 0)
  assert.equal(opened[1].shift.active, 1)
  host.send({ type: 'pick', id: 1 })
  await host.read(state((s) => s.event?.effect === 'blocked'))
  guest.send({ type: 'pick', id: 1 })
  const loaded = await guest.read(state((s) => s.shift.benches[1]?.id === 1))
  assert.equal(loaded.shift.benches[0].id, 0)
  guest.send({ type: 'focus', slot: 0 })
  assert.match((await guest.read(state((s) => s.event?.effect === 'blocked'))).event.message, /own workbench/)
  guest.send(select(0, 'can'))
  await guest.read(state((s) => s.event?.effect === 'blocked'))
  host.send(select(0, 'can'))
  await host.read(state((s) => s.event?.effect === 'select'))
  host.send(drop(0, 'drain'))
  await host.read(state((s) => s.event?.effect === 'rinse-start'))
  app.tick(3)
  const washed = await guest.read(state((s) => s.event?.effect === 'rinse'))
  assert.equal(washed.shift.active, 1)
  assert.equal(washed.event.bench, 0)
  assert.equal(washed.shift.score, 50)
  guest.send(select(1, 'cap'))
  await guest.read(state((s) => s.event?.effect === 'detach'))
  guest.send(drop(1, 'plastic'))
  const sorted = await host.read(state((s) => s.event?.effect === 'sort'))
  assert.equal(sorted.event.playerId, credentials[1].playerId)
  assert.equal(sorted.shift.score, 150)
})

test('four-player battle delivers an extra item to the next opponent at a six-move combo', async (t) => {
  const app = await fixture(t)
  const { clients: [host, rival], opened } = await makeRoom(app, 'battle', 4)
  assert.equal(opened[0].players.length, 4)
  const send = async (command, effect) => {
    host.send(command)
    return host.read(state((s) => s.event?.effect === effect))
  }
  await send(select(0, 'can'), 'select')
  await send(drop(0, 'drain'), 'rinse-start')
  app.tick(3)
  await host.read(state((s) => s.event?.effect === 'rinse'))
  await send(drop(0, 'metal'), 'sort')
  await send({ type: 'pick', id: 1 }, 'start')
  await send(select(1, 'cap'), 'detach')
  await send(drop(1, 'plastic'), 'sort')
  await send(select(1, 'label'), 'detach')
  await send(drop(1, 'plastic'), 'sort')
  await send(select(1, 'bottle'), 'select')
  await send(drop(1, 'drain'), 'pour')
  await send(drop(1, 'drain'), 'rinse-start')
  app.tick(5)
  const combo = await host.read(state((s) => s.event?.effect === 'rinse' && s.shift.combo === 6))
  assert.equal(combo.shift.cursor, 4)
  const attacked = await rival.read(state((s) => s.shift.cursor === 5))
  assert.equal(attacked.shift.queue.length, 4)
  assert.equal(attacked.shift.score, 0)
})

test('expired seats forfeit the match and are released before rematch', async (t) => {
  const app = await fixture(t, { reconnectMs: 0 })
  const { clients: [host, guest], code, credentials } = await makeRoom(app, 'versus', 2)
  guest.socket.close()
  await host.read(state((s) => s.players.some((player) => !player.connected)))
  app.tick()
  const ended = await host.read(state((s) => s.phase === 'results'))
  assert.equal(ended.players.length, 1)
  assert.deepEqual(ended.winners, [credentials[0].playerId])
  const next = await connect(app.ws)
  next.send({ type: 'resume', code, token: credentials[1].token })
  assert.match((await next.read(is('error'))).message, /expired/)
  host.send({ type: 'rematch' })
  await host.read(state((s) => s.phase === 'lobby'))
  next.send({ type: 'join', code, name: 'New guest' })
  const joined = await next.read(state((s) => s.players.length === 2))
  assert.equal(joined.players[1].slot, 1)
})
