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
