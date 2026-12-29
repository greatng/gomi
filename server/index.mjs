import { multiplayerEnabled } from '../src/features.ts'
import { createServer } from 'node:http'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { performance } from 'node:perf_hooks'
import { WebSocket, WebSocketServer } from 'ws'
import { parseCommand } from './protocol.mjs'
import { createRooms } from './rooms.mjs'
import { createLeaderboard } from './leaderboard.mjs'
import { staticFiles } from './static.mjs'

const defaultDist = fileURLToPath(new URL('../dist/', import.meta.url))
const maxMessageBytes = 2048

function sameOrigin(request) {
  const origin = request.headers.origin
  if (!origin) return true
  try {
    const url = new URL(origin)
    return ['http:', 'https:'].includes(url.protocol) && url.host === request.headers.host
  } catch {
    return false
  }
}

export function createRoomServer({ dist = defaultDist, multiplayer = multiplayerEnabled, tickMs = 1_000, reconnectMs, maxRooms, leaderboard = createLeaderboard() } = {}) {
  const serve = staticFiles(dist)
  const server = createServer((request, response) => {
    if (request.url !== '/api/leaderboard/daily') return serve(request, response)
    if (!sameOrigin(request)) {
      response.writeHead(403)
      return response.end()
    }
    void leaderboard(request, response)
  })
  const sockets = new WebSocketServer({ noServer: true, maxPayload: maxMessageBytes, perMessageDeflate: false })
  const send = (socket, message) => {
    if (socket.readyState !== WebSocket.OPEN) return
    if (socket.bufferedAmount > 256 * 1024) socket.terminate()
    else socket.send(JSON.stringify(message))
  }
  const rooms = createRooms({ send, reconnectMs, maxRooms })
  server.on('upgrade', (request, socket, head) => {
    if (!multiplayer || request.url !== '/rooms' || !sameOrigin(request) || sockets.clients.size >= 512) {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n')
      return
    }
    sockets.handleUpgrade(request, socket, head, (client) => sockets.emit('connection', client))
  })

  const alive = new WeakSet()
  sockets.on('connection', (socket) => {
    let bucket = 30
    let updatedAt = performance.now()
    alive.add(socket)
    socket.on('pong', () => alive.add(socket))
    socket.on('error', () => socket.terminate())
    socket.on('close', () => rooms.detach(socket))
    socket.on('message', (data, binary) => {
      const now = performance.now()
      bucket = Math.min(30, bucket + (now - updatedAt) * .015)
      updatedAt = now
      if (bucket < 1) {
        socket.close(1008, 'Too many commands')
        return
      }
      bucket--
      const command = !binary && parseCommand(data.toString())
      if (command) rooms.receive(socket, command)
      else send(socket, { type: 'error', message: 'Invalid room command.' })
    })
  })

  const heartbeat = setInterval(() => {
    for (const socket of sockets.clients) {
      if (!alive.delete(socket)) socket.terminate()
      else socket.ping()
    }
  }, 15_000)
  let lastTick = performance.now()
  const timer = setInterval(() => {
    const elapsed = performance.now() - lastTick
    const seconds = Math.floor(elapsed / tickMs)
    if (!seconds) return
    lastTick += seconds * tickMs
    rooms.tick(seconds)
  }, tickMs)
  heartbeat.unref()
  timer.unref()

  return {
    server,
    tick: rooms.tick,
    async close() {
      clearInterval(heartbeat)
      clearInterval(timer)
      for (const socket of sockets.clients) socket.terminate()
      await new Promise((resolve) => sockets.close(resolve))
      if (server.listening) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
    },
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const host = process.env.HOST ?? '127.0.0.1'
  const port = Number(process.env.PORT ?? 4173)
  const app = createRoomServer()
  app.server.listen(port, host, () => {
    const address = app.server.address()
    const endpoint = new URL('http://localhost')
    endpoint.hostname = host.includes(':') ? '[' + host + ']' : host
    endpoint.port = String(address.port)
    console.log('Gomi server listening at ' + endpoint.href)
  })
  process.once('SIGINT', () => { void app.close() })
  process.once('SIGTERM', () => { void app.close() })
}
