import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/sim/match'
import { Replay } from '../src/art/replay'
import type { Arena } from '../src/art/arena'
import { DT } from '../src/sim/model'

test('replay is bounded, independent and restores camera', () => {
  const tape = new Replay(),
    m = new Match()
  m.phase = 'play'
  for (let i = 0; i < 500; i++) {
    m.step()
    tape.record(m)
  }
  m.b.x = 34.15
  m.b.owner = -1
  m.b.vx = 28
  m.step()
  tape.record(m)
  assert.equal(m.phase, 'goal')
  assert.ok(tape.clip.length <= 210)
  assert.ok(tape.clip.length > 150)
  const last = tape.clip.at(-1)!
  assert.notEqual(last.players[6], m.players[6])
  assert.notEqual(last.b, m.b)
  m.resume()
  const state = JSON.stringify(m)
  let count = 0
  const camera = {
    x: 101,
    y: 102,
    zoom: 1,
    net: 0.2,
    side: 1,
    draw() {
      count++
    },
  } as unknown as Arena
  assert.ok(tape.start(camera))
  for (let i = 0; i < 600 && tape.draw(camera, DT, () => {}); i++) {}
  assert.ok(count > 210 && count < 600)
  tape.stop(camera)
  assert.deepEqual([camera.x, camera.y, camera.zoom], [101, 102, 1])
  assert.equal(JSON.stringify(m), state)
  assert.deepEqual(m.score, [1, 0])
})
