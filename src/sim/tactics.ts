import { clamp, dist, length, mix, unit, type Point } from '../math'
import type { Match } from './match'
import { DT, X, Y, other, type Player, type Level, type Team } from './model'

const attack = [0, -12, -12, 10, 0, 10, 18]
const defend = [0, -18, -18, -6, -10, -6, 6]
const lanes = [0, -7, 7, -14, 0, 14, 0]
const delay = [0.34, 0.235, 0.155]
const error = [2.35, 1.48, 0.87]

function lane(m: Match, p: Player, target: Point) {
  let space = 12
  const dx = target.x - p.x,
    dy = target.y - p.y
  for (const q of m.teams[other(p.team)]) {
    const t = clamp(((q.x - p.x) * dx + (q.y - p.y) * dy) / (dx * dx + dy * dy || 1), 0.05, 1)
    space = Math.min(space, length(p.x + t * dx - q.x, p.y + t * dy - q.y))
  }
  return space
}

// Rank passing lanes using forward progress, interception risk and space on arrival.
function outlet(m: Match, p: Player, level: Level) {
  const sign = m.dir(p.team)
  let best = -Infinity,
    to = m.teams[p.team][4],
    clearance = 0
  for (const q of m.teams[p.team]) {
    if (q === p || !q.role) continue
    const r = dist(p, q)
    const forward = (q.x - p.x) * sign
    const space = Math.min(7, dist(m.nearest(other(p.team), q), q))
    const clear = lane(m, p, q)
    const value =
      forward * 0.39 +
      space * 0.75 -
      Math.abs(11 - r) * 0.49 -
      Math.abs(q.y) * 0.13 +
      Math.min(3, clear) * 1.5 -
      (clear < 1.25 ? 5 : 0) +
      m.rng() * error[level] * 2.5
    if (value > best) {
      best = value
      to = q
      clearance = clear
    }
  }
  return { to, clearance, progress: (to.x - p.x) * sign }
}
function carry(m: Match, p: Player, level: Level) {
  const sign = m.dir(p.team)
  if (m.restart === 'Corner' && m.serving === p.team && m.sinceRestart < 0.64) {
    p.target = { x: p.x, y: p.y }
    if (p.held > 0.24) {
      const striker = m.teams[p.team][6]
      m.kick(p, 'lob', striker, 0, striker)
    }
    return
  }
  const goal = { x: X * sign, y: 0 }
  const q = m.nearest(other(p.team), p, -1, true)
  const gap = dist(p, q)
  const range = dist(goal, p)
  const under = gap < 2.68
  p.target = { x: goal.x, y: p.y * 0.37 }
  p.pace = 0.9
  if (gap < 6 && (q.x - p.x) * sign > 0) {
    const offset = (q.y - p.y > 0 ? -1 : 1) * 5
    p.target = { x: p.x + sign * 6, y: clamp(p.y + offset - p.y * 0.16, -17, 17) }
  }
  if (!p.role) {
    p.pace = 0
    p.target = { x: p.x, y: p.y }
  }
  p.decision -= DT
  if (p.motion !== 'run' || p.decision > 0 || p.held < delay[level] + 0.26) return
  p.decision = delay[level] * (0.9 + m.rng())
  const far = X - p.x * sign
  const shoot =
    p.role &&
    range < 18 &&
    Math.abs(p.y) < far + 0.8 &&
    (range < 10.6 || under || m.rng() < 0.18 + level * 0.08)
  if (shoot) {
    const keeper = m.teams[other(p.team)][0]
    const side = (m.rng() < 0.76 ? 1 : -1) * (keeper.y > 0 ? -1 : 1)
    const aim = side * (2.55 + (m.rng() * 2 - 1) * error[level])
    m.kick(p, 'shot', { x: goal.x, y: aim }, 0.42 + m.rng() * 0.56)
    return
  }
  if (under && p.role && p.cool <= 0 && gap > 1.65 && m.rng() < 0.25 + level * 0.05) {
    m.skill(p, unit(sign, -p.y * 0.06))
    return
  }
  const { to, progress, clearance } = outlet(m, p, level)
  const cross = far < 10 && Math.abs(p.y) > 7
  const opening = progress > 6 && clearance > 1.35
  if (!p.role || p.held > 3.6 || under || cross || far < 2 || (opening && p.held > 0.78 && m.rng() < 0.16)) {
    const lob = (cross || clearance < 1.32 || (!p.role && m.rng() < 0.26)) && dist(p, to) > 10
    const through = progress > 4 && to.x * sign < 20 && m.rng() < 0.32
    m.kick(p, lob ? 'lob' : through ? 'through' : 'pass', to, 0, to)
  }
}
function keeper(m: Match, p: Player, level: Level) {
  const b = m.b,
    sign = m.dir(p.team)
  const range = X + b.x * sign
  const threat = range < 15 && Math.abs(b.y) < 10
  const depth = clamp(range * 0.105, 1.15, 4.4)
  p.target = { x: sign * (-X + depth), y: clamp(b.y * (threat ? 0.39 : 0.17), -3.1, 3.1) }
  p.pace = threat ? 1 : 0.15
  if (!m.owner && b.vx * sign < -7 && p.react + delay[level] * 0.35 < 0.07) {
    const time = (p.x - b.x) / b.vx
    if (time > 0 && time < 0.65) {
      const aim = clamp(b.y + b.vy * time, -4.4, 4.4)
      p.target.y = aim
      if (time < 0.185 && p.cool <= 0 && Math.abs(aim - p.y) > 0.54) {
        p.dir = unit(sign * 0.16, aim - p.y)
        p.vy = clamp((aim - p.y) * 6, -10.6, 10.6)
        p.vx = sign * 1.4
        m.animate(p, 'dive', 0.49)
        p.cool = 0.87
      }
    }
  } else if (!m.owner && threat && range < 6 && Math.abs(b.y) < 6 && length(b.vx, b.vy) < 8)
    p.target = { x: b.x, y: b.y }
}
function shape(m: Match, p: Player, attacking: boolean) {
  const { role, team } = p,
    sign = m.dir(team),
    b = m.b
  const bx = b.x * sign
  let x = (attacking ? attack : defend)[role] + bx * (role < 3 ? 0.46 : 0.62)
  let y = lanes[role] * sign * (attacking ? 1 : 0.76) + b.y * 0.24
  if (attacking) {
    if (p.overlap && p.overlap.until > m.age) {
      p.target = { x: sign * Math.min(28, p.x * sign + 8), y: p.overlap.y }
      p.pace = 1
      return
    }
    if (m.owner && m.protectedKeeper(m.owner)) {
      p.target = { x: sign * [-32, -22, -22, -11, -14, -11, 3][role], y: lanes[role] * sign * 1.15 }
      p.pace = 0.65
      return
    }
    // Diagonal forward runs, near-side passing triangle, far winger cuts in.
    if (role === 6) {
      y = b.y * -0.26 + 4 * Math.sin(m.age * 0.84)
      if (bx > 14 && Math.abs(b.y) > 6) {
        // Attack the front post. Leave the back post to the far winger.
        x = 26 + 1.6 * Math.sin(m.age * 0.84)
        y = Math.sign(b.y) * 2.8
      }
    }
    if (role === 3 || role === 5) {
      if (bx > 14) {
        y *= b.y * y < 0 ? 0.39 : 0.72
        x += 5
      } else if (b.y * y > 0) x += 3
    }
    if (role === 4) {
      x = bx - 5
      y = b.y * 0.45 + (b.y > 0 ? -3 : 3)
    }
    const close = m.nearest(other(team), { x: x * sign, y })
    if (dist(close, { x: x * sign, y }) < 3.7) y += close.y > y ? -3 : 3
  } else if (role < 6) {
    // Pick a mark in the player's own zone and stay on its goal side.
    const mark = m.nearest(other(team), { x: x * sign, y }, b.owner)
    if (dist(mark, { x: x * sign, y }) < 11) {
      x = mix(x, mark.x * sign - 1.9, 0.61)
      y = mix(y, mark.y, 0.62)
    }
  }
  p.target = { x: clamp(x, -30, 29) * sign, y: clamp(y, -Y + 2, Y - 2) }
  p.pace = dist(p, p.target) > 7 ? (attacking ? 0.98 : 0.62) : 0
}
function intercept(m: Match, p: Player, level: Level) {
  const b = m.b,
    r = dist(p, b)
  const lead = clamp(r / (length(b.vx, b.vy) + 6), 0.04, m.owner ? 0.31 : 0.64)
  p.target = { x: clamp(b.x + b.vx * lead, -X, X), y: clamp(b.y + b.vy * lead, -Y, Y) }
  p.pace = 1
  if (
    m.owner &&
    m.owner.team !== p.team &&
    r < 2.6 &&
    r > 1.05 &&
    p.cool <= 0 &&
    m.rng() < [0.055, 0.087, 0.106][level]
  ) {
    m.tackle(p, unit(p.target.x - p.x, p.target.y - p.y))
  }
}
function side(m: Match, team: Team) {
  const level = team === 1 ? m.level : 1
  const b = m.b
  const attacking = m.possession === team
  const at = { x: b.x + b.vx * 0.32, y: b.y + b.vy * 0.32 }
  const first = m.nearest(team, at)
  const protectedBox = !attacking && m.owner && m.protectedKeeper(m.owner)
  const press = !attacking || !m.owner
  const runner = attacking && b.receiver >= 0 ? m.players[b.receiver] : first
  const cover = m.nearest(team, b, runner.id)
  if (!team && !m.demo && press && m.manual <= 0) {
    const current = m.players[m.active]
    if (!current.role || dist(current, b) > dist(runner, b) + 5) m.select(runner)
  }
  for (const p of m.teams[team]) {
    if (p.id === m.human) continue
    if (p === m.owner) {
      carry(m, p, level)
      continue
    }
    if (!p.role) {
      keeper(m, p, level)
      continue
    }
    if (m.meetPass(p)) continue
    p.think -= DT
    if (p.think > 0) continue
    p.think = delay[level] * (0.72 + m.rng() * 0.53)
    if (protectedBox) {
      shape(m, p, false)
      p.target.x = m.dir(team) * Math.min(21, p.target.x * m.dir(team))
    } else if (press && p === runner) intercept(m, p, level)
    else if (!attacking && p === cover && dist(p, b) < 10) {
      p.target = { x: b.x - m.dir(team) * 4, y: b.y * 0.7 }
      p.pace = 0.62
    } else shape(m, p, attacking)
  }
}

export function coach(m: Match) {
  if (m.drill) {
    keeper(m, m.players[7], m.level)
    return
  }
  side(m, 0)
  side(m, 1)
}
