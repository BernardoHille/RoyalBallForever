import { clubs } from '../clubs'
import { clamp, length, mix, random } from '../math'
import type { Frame } from './replay'
import type { Match } from '../sim/match'
import { BAR, DT, GOAL, X, type GameEvent } from '../sim/model'
import { actor, football } from './actors'
import { line, rect, oval, haze, type Pen } from './pixel'
import { crowd, terraces, floodlights, OX, OY, px, py, stadium } from './stadium'

function goal(g: Pen, s: number, ripple: number, front: boolean) {
  const post = X * s,
    h = Math.round(BAR * 14)
  const y0 = py(-GOAL),
    y1 = py(GOAL)
  const back = (y: number) => px(post + s * 2.4, y) + s * ripple
  const a = px(post, -GOAL),
    b = px(post, GOAL)
  const c = back(-GOAL),
    d = back(GOAL)
  const white = '#fffcf2',
    blue = '#91bfd6'
  if (!front) {
    for (let y = y0; y < y1; y++) {
      const x = a + ((b - a) * (y - y0)) / (y1 - y0)
      rect(g, '#101d4f80', x, y, s * 40, 1)
    }
    for (let i = 0; i <= 8; i++) {
      const f = i / 8
      line(g, '#b3f7fec9', c, y0 - h * f, d, y1 - h * f)
      line(g, '#98badaad', a, y0 - h * f, c, y0 - h * f)
    }
    for (let i = 0; i <= 16; i++) {
      const f = i / 16
      line(g, '#dcfafd9b', mix(c, d, f), mix(y0, y1, f), mix(c, d, f), mix(y0, y1, f) - h)
      line(g, '#d3efff8c', mix(a, b, f), mix(y0, y1, f) - h, mix(c, d, f), mix(y0, y1, f) - h)
    }
    for (let i = 1; i <= 8; i++) line(g, '#dcfafd8f', mix(a, c, i / 8), y0 - h, mix(b, d, i / 8), y1 - h)
    line(g, blue, c, y0 - h, d, y1 - h, 2)
    line(g, blue, c, y0, c, y0 - h, 2)
    line(g, blue, d, y1, d, y1 - h, 2)
    line(g, blue, a, y0 - h, c, y0 - h, 2)
    line(g, white, a, y0, a, y0 - h, 3)
  } else {
    for (let i = 0; i <= 8; i++) {
      line(g, '#c1efffa1', b, y1 - (i * h) / 8, d, y1 - (i * h) / 8)
      line(g, '#cee9ff9d', mix(b, d, i / 8), y1, mix(b, d, i / 8), y1 - h)
    }
    line(g, blue, b, y1 - h, d, y1 - h, 2)
    line(g, '#212042', a - 1, y0 - h - 1, b - 1, y1 - h - 1, 5)
    line(g, white, a, y0 - h, b, y1 - h, 3)
    line(g, '#201b43', b - 1, y1 - 1, b - 1, y1 - h - 1, 5)
    line(g, white, b, y1, b, y1 - h, 3)
    line(g, blue, b + 1, y1, b + 1, y1 - h)
  }
}
type Particle = { x: number; y: number; vx: number; vy: number; life: number; color: string; size: number }
export class Arena {
  background = stadium()
  x = OX
  y = OY - 45
  zoom = 1
  shock = 0
  net = 0
  side = 1
  sparks: Particle[] = []
  trail: { x: number; y: number }[] = []
  rng = random(18)
  reduced = false
  width = 1
  constructor(
    public g: Pen,
    public teams: number[],
  ) {
    this.g.imageSmoothingEnabled = false
  }
  effect(e: GameEvent) {
    const type = e.type
    const party = type === 'goal'
    const heavy = party || type === 'shot' || type === 'post' || type === 'save'
    if (heavy) this.shock = this.reduced ? 0 : party ? 5 : 3
    if (party || type === 'net') {
      this.net = 1
      this.side = Math.sign(e.x)
    }
    const count = party
      ? 145
      : heavy
        ? 16
        : type === 'tackle' || type === 'skill'
          ? 10
          : type === 'step'
            ? 2
            : type === 'pass' || type === 'block'
              ? 7
              : 0
    for (let i = 0; i < count; i++) {
      const x = px(e.x, e.y),
        y = py(e.y)
      const r = this.rng()
      this.sparks.push({
        x: x + (party ? (r - 0.5) * 500 : 0),
        y: y - (party ? 120 + this.rng() * 140 : 3),
        vx: (this.rng() - 0.5) * (party ? 145 : 88),
        vy: -this.rng() * (party ? 70 : 62),
        life: party ? 2 + this.rng() : 0.17 + this.rng() * 0.22,
        color: party
          ? ['#ffee5f', '#fc457c', '#54fbff', '#fdfaff'][i % 4]
          : heavy || type === 'pass'
            ? i % 2
              ? '#fff7ac'
              : '#ffffff'
            : i % 2
              ? '#98e997'
              : '#35d69b',
        size: party ? 3 : 1 + Math.round(this.rng()),
      })
    }
  }
  update(m: Match) {
    const b = m.b,
      p = m.players[m.active]
    const intro = m.phase === 'intro',
      celebrate = m.phase === 'goal'
    const owner = m.demo ? m.owner : p
    const weight = owner && !celebrate ? 0.2 : 0
    const speed = length(b.vx, b.vy)
    const look = m.phase === 'play' ? clamp(b.vx * 0.23, -4.2, 4.2) : 0
    const targetX = mix(b.x, owner?.x || 0, weight) + look
    const targetY = mix(b.y, owner?.y || 0, weight)
    const targetZoom = intro
      ? 0.626
      : celebrate
        ? 1.23
        : (1 - clamp((speed - 10) * 0.004, 0, 0.085)) * this.width
    const snap = m.age < 0.05
    const ease = snap ? 1 : 0.065
    this.zoom = mix(this.zoom, targetZoom, snap ? 1 : 0.038)
    if (targetZoom === 1 && Math.abs(1 - this.zoom) < 0.009) this.zoom = 1
    const bound = 710 - 384 / this.zoom
    this.x = mix(this.x, intro ? OX : clamp(px(targetX, targetY), OX - bound, OX + bound), ease)
    this.y = mix(this.y, intro ? OY - 55 : OY - 46 + targetY * 5.15, ease)
    this.y = Math.max(this.y, 216 / this.zoom + 2)
    this.shock *= 0.85
    this.net *= 0.934
    for (const a of this.sparks) {
      a.x += a.vx * DT
      a.y += a.vy * DT
      a.vy += DT * 310
      a.life -= DT
    }
    this.sparks = this.sparks.filter((a) => a.life > 0)
    if (speed > 18 && b.owner < 0 && m.phase === 'play') {
      this.trail.unshift({ x: px(b.x, b.y), y: py(b.y) - 5 - b.z * 13 })
      if (this.trail.length > 6) this.trail.pop()
    } else this.trail.length = 0
  }
  draw(m: Frame) {
    const g = this.g,
      t = m.age,
      b = m.b
    const a = this.teams.map((id) => clubs[id].kit[0])
    const party = m.phase === 'goal' && (!m.drill || m.outcome === 'Goal')
    g.save()
    const dx = Math.round((this.rng() - 0.5) * this.shock),
      dy = Math.round((this.rng() - 0.5) * this.shock)
    g.translate(384 + dx, 216 + dy)
    g.scale(this.zoom, this.zoom)
    g.translate(-Math.round(this.x), -Math.round(this.y))
    g.drawImage(this.background, 0, 0)
    crowd(g, t, party, a, this.x - 400 / this.zoom, this.x + 400 / this.zoom)
    if (this.y + 216 / this.zoom > py(20) + 35)
      terraces(g, t, party, a, this.x - 400 / this.zoom, this.x + 400 / this.zoom)
    for (const s of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const x = px(s * X, sy * 20),
          y = py(sy * 20)
        rect(g, '#efeef7', x, y - 19, 2, 20)
        for (let i = 0; i < 12; i++)
          rect(g, '#ffcf22', x + i * s, y - 19 + Math.sin(t * 6 + i * 0.4), 1, 8 - i * 0.5)
      }
      goal(g, s, s === this.side ? this.net * (7 + Math.sin(t * 43) * 5) : 0, false)
    }
    const sorted = m.players.slice().sort((a, b) => a.y - b.y)
    for (const p of sorted) {
      const x = px(p.x, p.y),
        y = py(p.y)
      const slide = p.motion === 'slide' || p.motion === 'dive'
      const drift = Math.sin(x * 0.009) * 5
      oval(g, '#0b214a47', x + drift, y + 2, slide ? 15 : 11, 4)
      oval(g, '#13195723', x + drift * 2, y + 5, 8, 3)
      oval(g, '#0818398a', x, y, slide ? 13 : 8, 3)
      if (p === m.owner) {
        oval(g, '#e5fff63d', x, y, 12, 5)
        for (let i = 0; i < 60; i++) {
          const angle = (i * Math.PI) / 30
          rect(g, '#ffffdebf', x + Math.cos(angle) * 12, y + Math.sin(angle) * 5, 2, 1)
        }
      }
    }
    if (b.owner === -1 && b.meet && b.kind === 'lob' && b.z > 0.7 && m.human >= 0) {
      const x = px(b.meet.x, b.meet.y),
        y = py(b.meet.y)
      for (let i = 0; i < 16; i++) {
        const angle = (i * Math.PI) / 8 + t * 1.85
        rect(g, '#fffec5c4', x + Math.cos(angle) * 10, y + Math.sin(angle) * 5, 2, 1)
      }
      line(g, '#fff9af', x - 3, y - 2, x + 3, y + 2)
      line(g, '#fff9af', x - 3, y + 2, x + 3, y - 2)
    }
    const bx = px(b.x, b.y),
      by = py(b.y)
    oval(g, '#17244299', bx, by, 5, 2)
    for (const p of sorted) {
      const x = px(p.x, p.y),
        y = py(p.y)
      if (x < this.x - 440 / this.zoom || x > this.x + 440 / this.zoom) continue
      actor(g, p, x, y, this.teams[p.team], t)
      if (p.id === m.human && !party && m.phase !== 'intro') {
        const top = y - 45 + Math.sin(t * 6) * 1.2
        for (let i = 0; i < 8; i++) rect(g, '#14132c', x - 7 + i, top + i, 15 - 2 * i, 1)
        for (let i = 0; i < 5; i++) rect(g, '#ffea36', x - 4 + i, top + i + 1, 9 - 2 * i, 1)
        if (m.charge > 0) {
          rect(g, '#12122c', x - 14, top - 7, 28, 5)
          rect(g, m.charge > 0.87 ? '#ff3950' : '#ffdf22', x - 13, top - 6, m.charge * 26, 3)
        }
      }
    }
    for (let i = 1; i < this.trail.length; i++) {
      const u = this.trail[i - 1],
        v = this.trail[i]
      line(g, '#fffab566', u.x, u.y, v.x, v.y, Math.max(1, 5 - i))
    }
    if (b.z > 1) haze(g, bx, by - b.z * 13, 11, '#ffeca96c')
    football(g, bx, by - 5 - b.z * 13, b.roll)
    for (const s of [-1, 1]) goal(g, s, s === this.side ? this.net * (7 + Math.sin(t * 43) * 5) : 0, true)
    for (const p of this.sparks) rect(g, p.color, p.x, p.y, p.size, p.size + 1)
    floodlights(g, t)
    g.restore()
  }
}
