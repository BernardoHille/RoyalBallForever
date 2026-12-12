import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/sim/match'
import { X, GOAL, Y, HALF, idle, BAR } from '../src/sim/model'
import { frame, travel } from '../src/sim/physics'
import { dist } from '../src/math'

function live() {
  const m = new Match()
  m.phase = 'play'
  return m
}
test('teams of seven, direction and turnover at interval', () => {
  const m = live()
  assert.equal(m.players.length, 14)
  m.elapsed = HALF
  m.step()
  assert.equal(m.phase, 'interval')
  m.resume()
  assert.equal(m.dir(0), -1)
  assert.equal(m.owner?.team, 1)
})
test('goal requires whole ball to cross inside posts, recorded once', () => {
  const m = live()
  Object.assign(m.b, { owner: -1, x: X + 0.09, vx: 8 })
  assert.equal(m.boundary(), false)
  m.step()
  assert.equal(m.phase, 'goal')
  for (let i = 0; i < 250; i++) m.step()
  assert.deepEqual(m.score, [1, 0])
  assert.equal(m.serving, 1)
})
test('post and crossbar rebound at pace', () => {
  for (const high of [false, true]) {
    const { b } = live()
    Object.assign(b, { x: X - 0.2, y: high ? 0 : GOAL, z: high ? BAR - 0.13 : 0, vx: 35 })
    assert.ok(frame(b))
    assert.ok(b.vx < 0)
  }
})
test('restart depends on location and last contact', () => {
  for (const [x, y, last, kind] of [
    [35, 6, 0, 'Goal kick'],
    [35, 6, 9, 'Corner'],
    [-35, 0, 2, 'Corner'],
    [0, Y + 1, 12, 'Kick-in'],
  ] as const) {
    const m = live()
    Object.assign(m.b, { x, y, last, z: 4 })
    m.boundary()
    assert.equal(m.restart, kind)
    assert.equal(m.serving, last >= 7 ? 0 : 1)
  }
})
test('through pass leads its receiver and hands over control', () => {
  const m = live()
  m.players[3].x = 11
  m.step({ ...idle, through: true, x: 1, y: -0.8 })
  assert.equal(m.b.receiver, 3)
  assert.equal(m.active, 3)
  assert.ok(m.b.vx > 0 && m.b.vy < 0)
  assert.equal(m.owner, undefined)
})
test('cross climbs, bounces and stops under friction', () => {
  const m = live()
  m.kick(m.owner!, 'lob', { x: 22, y: 5 })
  let high = 0,
    bounces = 0
  for (let i = 0; i < 600; i++) {
    if (travel(m.b)) bounces++
    high = Math.max(high, m.b.z)
  }
  assert.ok(high > 2 && bounces > 1)
  assert.equal(m.b.vx, 0)
})
test('running straight into an opponent loses the ball', () => {
  const m = live()
  m.players[13].x = m.players[13].target.x = 6
  m.players[13].y = m.players[13].target.y = 0
  for (let i = 0; i < 46; i++) m.step({ ...idle, x: 1, sprint: 1 })
  assert.equal(m.owner?.team, 1)
})
test('open lane allows a full sprint into a charged shot', () => {
  const m = live()
  m.players[13].y = m.players[11].y = 10
  for (let i = 0; i < 60; i++) m.step({ ...idle, x: 1, sprint: 1, shoot: i > 29 })
  assert.ok(m.owner!.x > 6 && dist(m.owner!, m.b) > 0.45)
  m.step({ ...idle, release: true })
  const tap = live()
  tap.step({ ...idle, release: true })
  assert.ok(m.b.vx > tap.b.vx + 6)
})
test('level finish enters sudden death and ends after the winner', () => {
  const m = live()
  m.half = 2
  m.elapsed = HALF
  m.step()
  m.resume()
  assert.equal(m.half, 3)
  m.b.x = -35
  m.boundary()
  m.resume()
  assert.equal(m.phase, 'end')
  assert.deepEqual(m.score, [0, 1])
})

test('keeper protection expires outside the area and auto-release prevents stalling', () => {
  const m = live()
  const g = m.players[0]
  m.receive(g)
  Object.assign(m.b, { x: g.x + 0.6, y: g.y })
  assert.ok(m.protectedKeeper(g))
  g.x = 0
  assert.ok(!m.protectedKeeper(g))
  g.x = -32
  for (let i = 0; i < 174; i++) m.step()
  assert.equal(m.b.kind, 'lob')
  assert.equal(m.tally[0].passes, 1)
})
test('a distribution command entered during a diving save is buffered', () => {
  const m = live()
  const g = m.players[0]
  m.receive(g)
  Object.assign(m.b, { x: g.x + 0.6, y: g.y })
  m.animate(g, 'dive', 0.4)
  m.step({ ...idle, pass: true })
  assert.equal(m.owner, g)
  for (let i = 0; i < 28; i++) m.step()
  assert.equal(m.b.kind, 'pass')
})
test('a late restart input survives the whistle', () => {
  const m = live()
  m.setup('Kickoff', 0, 0, 0)
  m.wait = 0.49
  m.step({ ...idle, pass: true })
  for (let i = 0; i < 25; i++) m.step()
  assert.equal(m.tally[0].passes, 1)
})
test('holding shoot through maximum charge produces only one kick and extra elevation', () => {
  const m = live()
  for (let i = 0; i < 55; i++) m.step({ ...idle, shoot: true })
  assert.equal(m.tally[0].shots, 1)
  assert.equal(m.charge, 0)
  assert.ok(m.b.z > 1)
  m.step({ ...idle, release: true })
  assert.equal(m.pending, null)
})
test('shot curve mirrors between ends', () => {
  const m = live(),
    n = live()
  n.half = 2
  n.setup('Kickoff', 0, 0, 0)
  m.kick(m.owner!, 'shot', { x: 34, y: 3 }, 0.88)
  n.kick(n.owner!, 'shot', { x: -34, y: 3 }, 0.88)
  for (let i = 0; i < 26; i++) {
    travel(m.b)
    travel(n.b)
  }
  assert.equal(m.b.x, -n.b.x)
  assert.equal(m.b.y, n.b.y)
})

test('a rainbow can clear a marker, then be collected in stride', () => {
  const m = live()
  m.players[13].x = m.players[13].target.x = 3.8
  m.players[13].y = m.players[13].target.y = 0
  m.step({ ...idle, flick: true, x: 1, sprint: 1 })
  assert.equal(m.b.owner, -1)
  for (let i = 0; i < 30; i++) m.step({ ...idle, x: 1, sprint: 1 })
  assert.ok(m.b.z > 1.5)
  for (let i = 0; i < 30; i++) m.step({ ...idle, x: 1, sprint: 1 })
  assert.equal(m.b.owner, 6)
  assert.ok(m.players[6].x > 5.5)
  assert.ok(m.players[6].cool > 0)
})

test('a diving keeper tips a wide strike behind for a corner', () => {
  const m = live()
  const keeper = m.players[7]
  keeper.x = 32
  keeper.y = 2.2
  keeper.target = { x: 32, y: 2.2 }
  m.animate(keeper, 'dive', 0.42)
  m.rng = () => 0.1
  Object.assign(m.b, { kind: 'shot', x: 31, y: 2.5, owner: -1, vx: 30, last: 6 })
  m.collect()
  assert.equal(m.b.last, 7)
  assert.equal(m.tally[1].saves, 1)
  for (let i = 0; i < 90 && m.phase === 'play'; i++) m.step()
  assert.equal(m.restart, 'Corner')
  assert.equal(m.serving, 0)
  assert.equal(m.tally[0].corners, 1)
})
test('a strike already airborne at full time can win the game', () => {
  const m = live()
  m.half = 2
  m.elapsed = HALF - 0.001
  Object.assign(m.b, { kind: 'shot', last: 6, owner: -1, x: -33.45, vx: -25, z: 0.4 })
  m.step()
  assert.equal(m.phase, 'play')
  for (let i = 0; i < 10; i++) m.step()
  assert.equal(m.phase, 'goal')
  m.resume()
  m.step()
  assert.equal(m.phase, 'end')
  assert.deepEqual(m.score, [1, 0])
})
test('centreline shots never collide with an imaginary third post', () => {
  for (const side of [-1, 1]) {
    const m = live()
    Object.assign(m.b, { owner: -1, x: side * (X - 0.2), y: 0, z: 0.24, vx: side * 29 })
    assert.equal(frame(m.b), false)
    m.step()
    assert.equal(m.phase, 'goal')
  }
})
test('directional switching selects cover on the chosen side and respects manual control', () => {
  for (const y of [-1, 1]) {
    const m = live()
    const enemy = m.players[13]
    m.receive(enemy)
    m.b.x = -18
    m.b.y = 0
    m.players[6].x = -18
    m.players[4].x = 6
    m.input({ ...idle, switch: true, y })
    assert.equal(m.active, y > 0 ? 2 : 1)
    assert.ok(m.manual > 1)
  }
})
test('controller Square buffers a cross before a reception and slides on defense', () => {
  const m = live()
  const p = m.players[6]
  m.b.owner = -1
  m.b.receiver = 6
  m.b.kind = 'pass'
  m.b.last = 4
  const square = { ...idle, lob: true, tackle: true, y: -1 }
  m.step(square)
  assert.equal(p.motion, 'run')
  assert.equal(m.owner, p)
  // The stick returns to neutral before the pass is executed.
  m.step()
  assert.equal(m.b.kind, 'lob')
  assert.equal(m.b.receiver, 3)
  const n = live()
  n.receive(n.players[13])
  n.input(square)
  assert.equal(n.players[6].motion, 'slide')
  assert.equal(n.pending, null)
})
test('a queued first-time shot remembers the corner for its entire buffer', () => {
  const m = live()
  m.b.owner = -1
  m.input({ ...idle, release: true, y: 1 })
  for (let i = 0; i < 9; i++) m.input(idle)
  m.receive(m.players[6])
  m.input(idle)
  assert.equal(m.b.kind, 'shot')
  assert.ok(m.b.vy > 1)
})
