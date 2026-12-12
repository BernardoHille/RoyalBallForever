import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/sim/match'
import { coach } from '../src/sim/tactics'
import { idle } from '../src/sim/model'
import { stick } from '../src/input'

test('analog input is radial, bounded and ignores drift', () => {
  assert.deepEqual(stick(0.05, 0.1), { x: 0, y: 0 })
  const m = stick(0.48, 0.48)
  assert.ok(m.x > 0.3 && m.x < 0.6)
  assert.ok(Math.abs(Math.hypot(...Object.values(stick(1, 1))) - 1) < 0.0001)
})
test('five shots, simultaneous release preserves aim, drill ends', () => {
  const m = new Match(1, true)
  m.coach = coach
  m.spot()
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 50; j++) m.step()
    for (let j = 0; j < 36; j++) m.step({ ...idle, shoot: true, y: i % 2 ? -1 : 1 })
    m.step({ ...idle, release: true })
    if (!i) assert.ok(m.b.vy > 2)
    for (let k = 0; k < 240 && m.phase !== 'goal'; k++) m.step()
    assert.equal(m.attempts, i + 1)
    m.resume()
  }
  assert.equal(m.phase, 'end')
  assert.equal(m.tally[0].shots, 5)
  assert.ok(m.score[0] > 0)
})
