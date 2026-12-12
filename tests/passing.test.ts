import assert from 'node:assert/strict'
import test from 'node:test'
import { Match } from '../src/sim/match'
import { coach } from '../src/sim/tactics'
import { idle } from '../src/sim/model'
import { dist } from '../src/math'

for (const kind of ['pass', 'through', 'lob'] as const) {
  test(kind + ' reaches the intended unmarked runner across ranges and angles', () => {
    for (const range of [9, 14, 19, 25])
      for (const moving of [false, true])
        for (let i = 0; i < 24; i++) {
          const m = new Match()
          m.phase = 'play'
          // Keep the rest of the roster well away from this isolated passing lane.
          for (const p of m.players) {
            p.x = -19 - p.team * 4
            p.y = 4 * p.role - 12
          }
          const o = m.owner!,
            r = m.players[5]
          o.x = -0.62
          o.y = 0
          const angle = (i - 12) * 0.07
          r.x = Math.cos(angle) * range
          r.y = Math.sin(angle) * range
          r.vx = moving ? 6 : 0
          r.vy = moving ? -3 : 0
          const x = r.x
          m.kick(o, kind, r, 0, r)
          let apex = 0
          for (let j = 0; j < 160 && !m.owner && m.phase === 'play'; j++) {
            m.step()
            apex = Math.max(apex, m.b.z)
          }
          assert.equal(m.b.owner, 5, JSON.stringify({ kind, range, moving, angle }))
          if (kind === 'through') assert.ok(r.x > x + 2)
          if (kind === 'lob') assert.ok(apex > 1)
        }
  })
}

test('a short ball leads a marked receiver away from the defender and toward the passer', () => {
  const m = new Match()
  m.phase = 'play'
  const p = m.players[5],
    marker = m.players[10]
  Object.assign(p, { x: 9, y: 8, vx: 4 })
  Object.assign(marker, { x: 11, y: 8 })
  m.kick(m.owner!, 'pass', p, 0, p)
  const meet = m.b.meet!
  assert.ok(dist(marker, meet) > dist(marker, p))
  assert.ok(dist(m.b, meet) < dist(m.b, p))
  for (let i = 0; i < 50 && !m.owner; i++) m.step()
  assert.equal(m.owner, p)
})
test('sprinting into a short pass sends the passer upfield until possession changes', () => {
  const m = new Match()
  m.phase = 'play'
  m.coach = coach
  const runner = m.owner!
  m.step({ ...idle, pass: true, sprint: 1, y: -1 })
  assert.ok(runner.overlap)
  for (let i = 0; i < 45; i++) m.step()
  assert.equal(m.possession, 0)
  assert.ok(runner.x > 3)
  m.receive(m.players[8])
  assert.equal(runner.overlap, undefined)
})
