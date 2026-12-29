import assert from 'node:assert/strict'
import test from 'node:test'
import { once } from 'node:events'
import { createRoomServer } from '../server/index.mjs'
import { createLeaderboard, replayDaily } from '../server/leaderboard.mjs'

const date = '2026-12-24'
const commands = [
  { type: 'move', id: 0, action: { type: 'select', piece: 'can' } },
  { type: 'move', id: 0, action: { type: 'drop', target: 'drain' } },
  ...Array.from({ length: 3 }, () => ({ type: 'tick', seconds: 1 })),
  { type: 'move', id: 0, action: { type: 'drop', target: 'metal' } },
]
while (!replayDaily(date, commands) && commands.length < 190) commands.push({ type: 'tick', seconds: 1 })

test('Daily replay derives points and rejects resets or an unfinished log', () => {
  assert.deepEqual(replayDaily(date, commands), { score: 150, sorted: 1 })
  assert.equal(replayDaily(date, commands.slice(0, 4)), undefined)
  assert.equal(replayDaily(date, [{ type: 'restart', seed: 1 }, ...commands]), undefined)
  assert.equal(replayDaily(date, [{ type: 'tick', seconds: 900 }, ...commands]), undefined)
})

test('Daily leaderboard posts one first score and lists public fields', async (t) => {
  let saved
  const leaderboard = createLeaderboard({
    url: 'https://project.supabase.co',
    key: 'sb_secret_test',
    now: () => new Date(date + 'T15:00:00Z'),
    request: async (url, { method, headers, body }) => {
      assert.equal(url.pathname, '/rest/v1/gomi_daily_scores')
      assert.equal(headers.apikey, 'sb_secret_test')
      if (method === 'POST') {
        assert.equal(url.searchParams.get('on_conflict'), 'challenge_date,player_id')
        assert.match(headers.Prefer, /ignore-duplicates/)
        if (saved) return Response.json([])
        saved = JSON.parse(body)
        return Response.json([saved])
      }
      assert.equal(url.searchParams.get('challenge_date'), 'eq.' + date)
      assert.equal(url.searchParams.get('select'), 'display_name,score,sorted')
      assert.equal(url.searchParams.get('limit'), '20')
      const { display_name, score, sorted } = saved
      return Response.json([{ display_name, score, sorted }])
    },
  })
  const app = createRoomServer({ leaderboard })
  app.server.listen(0, '127.0.0.1')
  await once(app.server, 'listening')
  t.after(() => app.close())
  const endpoint = 'http://127.0.0.1:' + app.server.address().port + '/api/leaderboard/daily'
  const send = (body) => fetch(endpoint, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  const submission = { date, name: 'Sort Star', player: 'b019a700-e312-434e-9610-fe605991288a', commands }
  assert.equal((await send({ ...submission, date: '2026-12-23' })).status, 409)
  assert.equal((await send({ ...submission, commands: [] })).status, 422)
  assert.deepEqual(await (await send({ ...submission, score: 99999999 })).json(), { alreadyPosted: false })
  assert.deepEqual(await (await send({ ...submission, name: 'Another name' })).json(), { alreadyPosted: true })
  assert.deepEqual(await (await fetch(endpoint)).json(), {
    date, entries: [{ display_name: 'Sort Star', score: 150, sorted: 1 }],
  })
})

test('Vercel entrypoint forwards same-origin requests through the shared API', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, { headers }) => {
    assert.equal(url.origin, 'https://project.supabase.co')
    assert.equal(headers.Authorization, 'Bearer eyJ-test-service-role')
    return Response.json([])
  })
  const previousUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const previousRole = process.env.SUPABASE_SERVICE_ROLE_KEY
  const previousSecret = process.env.SUPABASE_SECRET_KEY
  const previousServerUrl = process.env.SUPABASE_URL
  delete process.env.SUPABASE_SECRET_KEY
  delete process.env.SUPABASE_URL
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://project.supabase.co'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'eyJ-test-service-role'
  t.after(() => {
    for (const [name, value] of [
      ['NEXT_PUBLIC_SUPABASE_URL', previousUrl], ['SUPABASE_SERVICE_ROLE_KEY', previousRole],
      ['SUPABASE_SECRET_KEY', previousSecret], ['SUPABASE_URL', previousServerUrl],
    ]) {
      if (value === undefined) delete process.env[name]
      else process.env[name] = value
    }
  })
  const { default: handle } = await import('../api/leaderboard/daily.js')
  async function get(origin) {
    const received = {}
    await handle({ method: 'GET', headers: { host: 'game.example', origin } }, {
      writeHead(code) { received.status = code },
      end(body) { received.body = JSON.parse(body) },
    })
    return received
  }
  assert.equal((await get('https://outside.example')).status, 403)
  const result = await get('https://game.example')
  assert.equal(result.status, 200)
  assert.deepEqual(result.body.entries, [])
})
