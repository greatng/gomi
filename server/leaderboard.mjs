import { sameOrigin } from './origin.mjs'
import { parseCommand } from './protocol.mjs'
import { reduceShift, startShift } from '../src/game/shift.ts'

const idPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
const maxBody = 192 * 1024

export function replayDaily(date, commands) {
  if (!Array.isArray(commands) || !commands.length || commands.length > 2048) return
  let shift = startShift(Number(date.replaceAll('-', '')))
  for (const input of commands) {
    if (shift.status === 'won' || shift.status === 'lost') return
    const parsed = input?.type === 'tick' && input.seconds === 1
      ? { type: 'tick', seconds: 1 }
      : parseCommand(JSON.stringify(input))
    if (!parsed || !['tick', 'pick', 'focus', 'move'].includes(parsed.type)) return
    if (parsed.type === 'move' && parsed.action.type === 'select' && input.action.tool !== undefined) {
      if (!['scissors', 'press'].includes(input.action.tool)) return
      parsed.action.tool = input.action.tool
    }
    shift = reduceShift(shift, parsed).shift
  }
  if (shift.status === 'won' || shift.status === 'lost') return { score: shift.score, sorted: shift.done }
}

async function readBody(request) {
  const chunks = []
  let bytes = 0
  for await (const chunk of request) {
    bytes += chunk.length
    if (bytes > maxBody) throw new Error('Submission too large')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

export function createLeaderboard({
  url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY,
  request = fetch,
  now = () => new Date(),
} = {}) {
  return async (req, res) => {
    const reply = (code, data) => {
      res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(data))
    }
    if (!sameOrigin(req)) return reply(403, { error: 'Open Gomi to use the leaderboard.' })
    if (!url || !key) return reply(503, { error: 'The online leaderboard is unavailable.' })
    const date = now().toISOString().slice(0, 10)
    const headers = { apikey: key }
    // Legacy service-role keys also require the bearer header.
    if (key.startsWith('eyJ')) headers.Authorization = 'Bearer ' + key
    try {
      const table = new URL('/rest/v1/gomi_daily_scores', url)
      if (req.method === 'GET') {
        table.search = new URLSearchParams({
          challenge_date: 'eq.' + date,
          select: 'display_name,score,sorted',
          order: 'score.desc,sorted.desc,submitted_at.asc,player_id.asc',
          limit: '20',
        })
        const response = await request(table, { headers, signal: AbortSignal.timeout(5000) })
        if (!response.ok) throw new Error('Database read failed')
        return reply(200, { date, entries: await response.json() })
      }
      if (req.method !== 'POST') return reply(405, { error: 'Unsupported method.' })
      if (req.headers['content-type']?.split(';')[0] !== 'application/json')
        return reply(415, { error: 'Expected JSON.' })
      let body
      try { body = await readBody(req) } catch { return reply(400, { error: 'Invalid submission.' }) }
      if (body?.date !== date) return reply(409, { error: 'This Daily challenge has ended.' })
      const name = typeof body.name === 'string' ? body.name.trim() : ''
      if (!name || name.length > 24 || /[\p{Cc}\p{Cf}]/u.test(name) || typeof body.player !== 'string' || !idPattern.test(body.player))
        return reply(400, { error: 'Choose a public nickname of 1–24 characters.' })
      const result = replayDaily(date, body.commands)
      if (!result) return reply(422, { error: 'A completed Daily replay is required.' })
      table.searchParams.set('on_conflict', 'challenge_date,player_id')
      const response = await request(table, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=representation' },
        body: JSON.stringify({ challenge_date: date, player_id: body.player, display_name: name, ...result }),
        signal: AbortSignal.timeout(5000),
      })
      if (!response.ok) throw new Error('Database write failed')
      return reply(200, { alreadyPosted: (await response.json()).length === 0 })
    } catch {
      return reply(503, { error: 'Could not reach the leaderboard. Try again shortly.' })
    }
  }
}
