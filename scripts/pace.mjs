import { begin, stages, campaignRules } from '../src/campaign/journey.ts'
import { levels, suggested } from '../src/game/sorting.ts'
import { requiredTool } from '../src/game/tools.ts'

function play(stage, delay, owned = []) {
  let s = begin(stage, 1234, owned),
    carry = 0
  const dispatch = (cmd) => (s = campaignRules(s, cmd).shift)
  for (let n = 0; n < 500; n++) {
    if (['won', 'lost'].includes(s.status))
      return s.status === 'lost'
        ? s.lost
          ? 'belt'
          : s.done === s.total
            ? 'combo' + s.peak
            : 'time'
        : s.elapsed
    const b = s.benches[s.active],
      st = b.state
    if (s.sink) {
      dispatch({ type: 'tick', seconds: 1 })
      continue
    }
    const old = s
    if (st.complete) dispatch({ type: 'pick', id: s.queue[0].id })
    else {
      const piece = levels[st.level].pieces.find((p) => !st.sorted.includes(p))
      const tool = requiredTool(st, piece),
        target = suggested(st)
      dispatch({
        type: 'move',
        id: b.id,
        action: tool || !target ? { type: 'select', piece, tool } : { type: 'drop', target },
      })
    }
    carry += s === old ? 1 : delay
    if (carry >= 1 && s.status === 'running') {
      dispatch({ type: 'tick', seconds: Math.floor(carry) })
      carry %= 1
    }
  }
  throw Error(stage.name)
}
console.log('stage | par/limit | 0.55s 0.95s 1.5s | 0.95s equipped')
for (const stage of stages)
  console.log(
    stage.number,
    stage.par + '/' + stage.limit,
    ...[0.55, 0.95, 1.5].map((d) => play(stage, d)),
    play(stage, 0.95, ['faucet', 'belt', 'press', 'scissors', 'bench']),
  )
