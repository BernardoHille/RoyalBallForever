import type { Match } from '../sim/match'
import { DT, type GameEvent } from '../sim/model'
import { mix, clamp } from '../math'
import { px, py, OX } from './stadium'
import type { Arena } from './arena'

export type Frame = Pick<
  Match,
  'b' | 'age' | 'players' | 'phase' | 'human' | 'owner' | 'charge' | 'drill' | 'outcome'
>
type Moment = Frame & { events: GameEvent[] }
const MAX = 210
export class Replay {
  private ring: Moment[] = []
  clip: Moment[] = []
  private camera?: number[]
  private cursor = 0
  private frame = -1
  get playing() {
    return this.camera !== undefined
  }
  record(m: Match) {
    const goal = m.events.some((e) => e.type === 'goal')
    if (m.phase === 'restart' || m.phase === 'interval') {
      this.ring.length = 0
      return
    }
    if (m.phase !== 'play' && !goal) return
    // The renderer needs only value state. The actual match and its RNG never rewind.
    const players = m.players.map((p) => ({ ...p, dir: { ...p.dir } }))
    this.ring.push({
      players,
      b: { ...m.b },
      age: m.age,
      phase: m.phase,
      owner: players[m.b.owner],
      human: -1,
      charge: 0,
      outcome: m.outcome,
      drill: m.drill,
      events: [...m.events],
    })
    if (this.ring.length > MAX) this.ring.shift()
    if (goal) {
      this.clip = this.ring
      this.ring = []
    }
  }
  start(a: Arena) {
    if (!this.clip.length || this.playing) return false
    this.camera = [a.x, a.y, a.zoom, a.net, a.side]
    this.cursor = 0
    this.frame = -1
    a.trail = []
    a.sparks = []
    a.shock = a.net = 0
    return true
  }
  stop(a: Arena) {
    if (!this.camera) return
    ;[a.x, a.y, a.zoom, a.net, a.side] = this.camera
    this.camera = undefined
    a.trail = []
    a.sparks = []
    a.shock = 0
  }
  draw(a: Arena, dt: number, audio: (e: GameEvent) => void) {
    const last = this.clip.length - 1
    const i = Math.min(last, Math.floor(this.cursor)),
      f = this.clip[i]
    const focus = this.clip[Math.min(last, i + 10)].b
    const approach = clamp(1 - (last - i) / 60, 0, 1)
    const zoom = 1.16 + approach * 0.31
    const bound = 740 - 384 / zoom
    const x = clamp(px(focus.x, focus.y), OX - bound, OX + bound)
    a.x = mix(a.x, x, this.frame < 0 ? 1 : 0.19)
    a.y = mix(a.y, py(focus.y) - 25, this.frame < 0 ? 1 : 0.15)
    a.zoom = zoom
    for (let j = this.frame + 1; j <= i; j++)
      for (const e of this.clip[j].events) {
        if (e.type !== 'step' && e.type !== 'goal') audio(e)
        if (e.type === 'goal') {
          a.net = 1
          a.side = Math.sign(e.x)
        }
      }
    a.net *= 0.95
    this.frame = i
    a.draw(f)
    this.cursor += (dt / DT) * mix(0.86, 0.42, approach)
    return this.cursor < last + 16
  }
}
