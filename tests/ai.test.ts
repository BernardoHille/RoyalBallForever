import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/sim/match'
import { coach } from '../src/sim/tactics'
import { DT } from '../src/sim/model'

test('three difficulty settings complete real fixtures without invalid or stalled play', () => {
  const totals = [0, 0]
  for (const level of [0, 1, 2] as const) {
    const m = new Match(level, false, true, 400)
    m.coach = coach
    let free = 0
    for (let i = 0; i < 650 / DT && m.phase !== 'end'; i++) {
      m.step()
      assert.ok(Number.isFinite(m.b.x + m.b.y + m.b.z))
      if (m.phase === 'play' && m.b.owner < 0) free += DT
      else free = 0
      assert.ok(free < 10)
    }
    assert.equal(m.phase, 'end')
    assert.notEqual(m.score[0], m.score[1])
    for (const t of [0, 1]) {
      assert.ok(m.tally[t].passes > 12)
      assert.ok(m.tally[t].complete > 10)
      totals[t] += m.score[t]
    }
  }
  assert.ok(totals.every((x) => x > 0))
})
test('off-ball movement spreads the midfield and positions keeper on goal side', () => {
  const m = new Match()
  m.coach = coach
  m.phase = 'play'
  m.b.y = m.players[6].y = 9
  for (let i = 0; i < 40; i++) m.step()
  assert.ok(m.players[3].y < -6 && m.players[5].y > 6)
  assert.ok(m.players[7].y > 0 && m.players[7].x > 27)
})
