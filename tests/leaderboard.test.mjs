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
