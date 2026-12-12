import { clamp, dist, length, mix, random, unit, type Point } from '../math'
import {
  ball,
  player,
  stats,
  idle,
  other,
  DT,
  GOAL,
  X,
  Y,
  BAR,
  HALF,
  type Team,
  type Level,
  type Player,
  type Command,
  type Phase,
  type Restart,
  type Kick,
  type Motion,
  type GameEvent,
} from './model'
import { travel, frame, net } from './physics'

const kickoff = [
  [-32, 0],
  [-20, -8],
  [-20, 8],
  [-8, -15],
  [-9, 0],
  [-8, 15],
  [-6, 0],
]

export class Match {
  rng: () => number
  players = Array.from({ length: 14 }, (_, id) => player(id))
  teams = [this.players.slice(0, 7), this.players.slice(7)]
  b = ball()
  score = [0, 0]
  tally = [stats(), stats()]
  events: GameEvent[] = []
  drill = false
  attempts = 0
  outcome = ''
  phase: Phase = 'intro'
  wait = 0
  age = 0
  elapsed = 0
  half = 1
  active = 6
  manual = 0
  charge = 0
  pending: Kick | null = null
  buffer = 0
  pendingPower = 0
  pendingAim: Point = { x: 0, y: 0 }
  fired = false
  shotAim = 0
  aimTime = 0
  possession: Team = 0
  serving: Team = 0
  sinceRestart = 0
  restart: Restart = 'Kickoff'
  scorer = 6
  scored: Team = 0
  coach: (game: Match) => void = () => {}
  constructor(
    public level: Level = 1,
    public training = false,
    public demo = false,
    seed = 1267,
  ) {
    this.rng = random(seed)
    this.setup('Kickoff', 0, 0, 0)
    this.phase = 'intro'
    this.wait = 2.55
  }
  dir(team: Team) {
    return (team === 0 ? 1 : -1) * (this.half === 2 ? -1 : 1)
  }
  get human() {
    return this.demo ? -1 : this.active
  }
  protectedKeeper(p: Player) {
    return !p.role && p.x * this.dir(p.team) < -23 && Math.abs(p.y) < 10 && p.held < 3
  }
  get owner() {
    return this.players[this.b.owner] as Player | undefined
  }
  emit(type: GameEvent['type'], at: Point = this.b, value = 1, team = this.possession) {
    this.events.push({ type, x: at.x, y: at.y, value, team })
  }
  animate(p: Player, motion: Motion, time: number) {
    p.motion = motion
    p.anim = time
  }
  select(p: Player) {
    if (this.active !== p.id) {
      this.charge = 0
      this.aimTime = 0
    }
    this.active = p.id
  }
  nearest(team: Team, at: Point, exclude = -1, includeGK = false) {
    let best = this.teams[team][6],
      min = Infinity
    for (const p of this.teams[team]) {
      if (p.id === exclude || (!p.role && !includeGK)) continue
      const d = dist(p, at) + (p.ban > 0 ? 2 : 0)
      if (d < min) {
        best = p
        min = d
      }
    }
    return best
  }
  setup(kind: Restart, team: Team, x: number, y: number) {
    this.phase = 'restart'
    this.serving = this.possession = team
    this.sinceRestart = 0
    this.restart = kind
    this.wait = kind === 'Kickoff' ? 1.05 : 0.85
    this.b = { ...ball(), x, y }
    this.manual = this.charge = this.buffer = this.aimTime = 0
    this.pending = null
    const d = this.dir(team)
    for (const p of this.players) {
      const s = this.dir(p.team)
      const [fx, fy] = kickoff[p.role]
      if (kind === 'Kickoff') {
        p.x = fx * s
        p.y = fy * s
        if (p.team === team && (p.role === 3 || p.role === 5)) {
          p.x = -2.7 * s
          p.y *= 0.78
        }
        if (p.team !== team) {
          if (p.role === 6) {
            p.x = -8 * s
            p.y = 3.8 * s
          }
          if (p.role === 4) {
            p.x = -12 * s
            p.y = -3.6 * s
          }
        }
      } else if (!p.role) {
        p.x = -32 * s
        p.y = clamp(y * 0.09, -2, 2)
      } else {
        const attack = p.team === team
        const near = kind === 'Corner'
        const base = near
          ? (attack ? [0, 5, 9, 21, 19, 25, 28] : [0, -28, -27, -20, -24, -21, -6])[p.role]
          : fx + (attack ? 11 : 4) + x * s * 0.54
        p.x = s * clamp(base, -30, 30)
        p.y = fy * s * (near ? 0.51 : 0.91) + y * 0.16
        if (dist(p, this.b) < 5) p.x = clamp(x - 6 * d, -31, 31)
      }
      p.vx = p.vy = p.held = p.anim = p.ban = p.cool = p.think = p.decision = p.react = p.pace = 0
      p.motion = 'run'
      p.overlap = undefined
      p.target = { x: p.x, y: p.y }
      p.dir = { x: s, y: 0 }
    }
    const taker =
      this.teams[team][
        kind === 'Kickoff'
          ? 6
          : kind === 'Goal kick'
            ? 0
            : kind === 'Corner'
              ? y * d > 0
                ? 5
                : 3
              : this.nearest(team, this.b).role
      ]
    taker.dir = kind === 'Kickoff' || kind === 'Goal kick' ? { x: d, y: 0 } : unit(-x, -y)
    taker.x = x - 0.62 * taker.dir.x
    taker.y = y - 0.62 * taker.dir.y
    this.b.owner = this.b.last = taker.id
    this.select(team === 0 ? taker : this.nearest(0, this.b))
    if (kind === 'Corner') this.tally[team].corners++
  }
  spot() {
    this.drill = true
    this.outcome = ''
    const [x, y] = [
      [21, 0],
      [20, -7],
      [20, 7],
      [16, 0],
      [23, -4],
    ][this.attempts % 5]
    this.setup('Free kick', 0, x, y)
    this.wait = 0.65
    for (const p of this.players) {
      if (p.id === 6 || p.id === 7) continue
      p.x = -27 + p.team * 5
      p.y = 4 * p.role - 12
      p.target = { x: p.x, y: p.y }
    }
    this.b.owner = this.b.last = this.active = 6
    const p = this.players[6]
    p.dir = unit(X - x, -y)
    p.x = x - p.dir.x * 0.62
    p.y = y - p.dir.y * 0.62
    this.players[7].x = 31.7
    this.players[7].y = y * 0.13
  }
  finishAttempt(outcome: string) {
    this.attempts++
    this.outcome = outcome
    this.phase = 'goal'
    this.wait = 1.85
    if (outcome !== 'Goal') this.emit('whistle')
  }
  resume() {
    if (this.phase === 'intro') {
      this.phase = 'restart'
      this.wait = 0.78
    } else if (this.phase === 'interval') {
      this.half++
      this.elapsed = 0
      for (const p of this.players) p.stamina = Math.min(1, p.stamina + 0.5)
      this.setup('Kickoff', this.half === 2 ? 1 : 0, 0, 0)
    } else if (this.phase === 'goal') {
      if (this.drill) {
        if (this.attempts >= 5) {
          this.phase = 'end'
          this.emit('final')
        } else this.spot()
        return
      }
      if (this.half === 3) {
        this.phase = 'end'
        this.emit('final')
      } else this.setup('Kickoff', this.training ? 0 : other(this.scored), 0, 0)
    }
  }
  receive(p: Player) {
    const b = this.b
    if (b.kind && b.kind !== 'shot' && p.id !== b.last && this.players[b.last].team === p.team)
      this.tally[p.team].complete++
    if (p.team !== this.possession) {
      this.manual = 0
      for (const runner of this.teams[this.possession]) runner.overlap = undefined
    }
    p.overlap = undefined
    this.possession = p.team
    b.owner = b.last = p.id
    b.receiver = -1
    b.kind = null
    b.spin = 0
    b.vx = mix(p.vx, b.vx, 0.17)
    b.vy = mix(p.vy, b.vy, 0.17)
    b.z = b.vz = 0
    p.held = p.think = p.decision = 0
    if (!p.role) p.dir = { x: this.dir(p.team), y: 0 }
    if (!p.team) {
      this.select(p)
      this.manual = 0
    } else this.charge = 0
    this.emit('touch', p, 0.5)
  }
  receiver(p: Player, dir: Point, kind: Kick) {
    let target: Player | undefined,
      best = -Infinity
    const d = this.dir(p.team)
    for (const q of this.teams[p.team]) {
      if (p === q || (!q.role && dir.x * d > -0.6)) continue
      const r = dist(p, q) || 0.1
      const dot = ((q.x - p.x) * dir.x + (q.y - p.y) * dir.y) / r
      const space = Math.min(6, dist(this.nearest(other(p.team), q), q))
      let clearance = 4
      // Prefer a free passing lane within the requested direction, including
      // opponents running across the ball's likely path.
      for (const defender of this.teams[other(p.team)]) {
        const x = q.x - p.x,
          y = q.y - p.y
        const t = clamp(((defender.x - p.x) * x + (defender.y - p.y) * y) / (r * r), 0.07, 0.94)
        const predict = Math.min(0.36, (r * t) / 23)
        const gap = length(
          p.x + x * t - defender.x - defender.vx * predict,
          p.y + y * t - defender.y - defender.vy * predict,
        )
        clearance = Math.min(clearance, gap)
      }
      const score =
        dot * 5 +
        (kind === 'lob' ? 0 : Math.min(2.6, clearance) * 0.94) +
        (dot < -0.4 ? -1.6 : 0) -
        Math.abs(r - (kind === 'pass' ? 9 : 19)) * 0.085 +
        space * 0.123 +
        (kind === 'through' ? d * (q.x - p.x) * 0.035 : 0)
      if (score > best) {
        best = score
        target = q
      }
    }
    return target
  }
  kick(p: Player, kind: Kick, aim: Point, power = 0, target?: Player) {
    const b = this.b
    if (p !== this.owner) return
    const d = this.dir(p.team)
    const shot = kind === 'shot',
      lob = kind === 'lob'
    let tx = aim.x,
      ty = aim.y
    const r = dist(b, aim)
    if (target && !shot) {
      const through = kind === 'through'
      const lead = through ? clamp(r * 0.26 + 1.8, 2, 6.3) : lob ? 1.1 : 0.25
      const dt = clamp(r / 23, 0.2, 1.25) * (through ? 0.17 : lob ? 0.43 : 0.75)
      tx = clamp(target.x + target.vx * dt + d * lead, -X + 1, X - 1)
      ty = clamp(target.y + target.vy * dt, -Y + 1, Y - 1)
      if (kind === 'pass') {
        // A marked runner checks back to meet a short ball on the safe foot.
        const marker = this.nearest(other(p.team), { x: tx, y: ty })
        const gap = dist(marker, { x: tx, y: ty })
        const check = clamp((6.5 - gap) / 4.5, 0, 1) * clamp((r - 2.5) / 4, 0, 1)
        const away = unit(target.x - marker.x, target.y - marker.y)
        const back = unit(b.x - target.x, b.y - target.y)
        tx = clamp(mix(tx, target.x + away.x * 1.5 + back.x * 1.75, check), -X + 1, X - 1)
        ty = clamp(mix(ty, target.y + away.y * 1.5 + back.y * 1.75, check), -Y + 1, Y - 1)
      }
    }
    const delta = unit(tx - b.x, ty - b.y)
    const range = length(tx - b.x, ty - b.y)
    const speed = shot
      ? 20 + power * 16
      : lob
        ? clamp(6 + range * 0.61, 8, 35)
        : kind === 'through'
          ? clamp(11.5 + range * 0.49, 11, 31)
          : clamp(14.2 + range * 0.65, 12, 34)
    b.meet = target ? { x: tx, y: ty } : undefined
    b.owner = -1
    b.receiver = target?.id ?? -1
    b.flight = 0
    b.last = p.id
    b.kind = kind
    b.vx = delta.x * speed
    b.vy = delta.y * speed
    b.vz = lob
      ? // Solve range under horizontal drag for the time of first bounce.
        clamp((-7 * Math.log(Math.max(0.4, 1 - (0.18 * range) / speed))) / 0.18, 5.3, 13)
      : shot
        ? 1.4 + power * 5.2 + 2.7 * clamp((power - 0.89) / 0.11, 0, 1) ** 2
        : kind === 'through'
          ? 0.75
          : 0
    b.spin = shot ? clamp(delta.y * 0.23 * d, -0.14, 0.14) : 0
    b.z = shot || lob ? 0.05 : 0
    p.dir = delta
    p.ban = 0.27
    p.held = 0
    p.think = 0
    if (kind === 'pass' && target && p.pace > 0.7 && p.role >= 3 && p.x * d < 23 && p.stamina > 0.16) {
      // Sprint + pass sends the passer through the unoccupied channel for a return.
      const marker = this.nearest(other(p.team), p)
      const y = clamp(p.y + (marker.y > p.y ? -4 : 4), -15.5, 15.5)
      p.overlap = { until: this.age + 1.92, y }
    }
    this.animate(p, 'kick', shot ? 0.32 : 0.24)
    if (shot) this.tally[p.team].shots++
    else this.tally[p.team].passes++
    if (target && !p.team && target.role) {
      this.select(target)
      this.manual = 0
    }
    for (const keeper of [this.players[0], this.players[7]]) keeper.react = 0.13 + this.rng() * 0.12
    this.emit(kind, b, speed / 32)
  }
  tackle(p: Player, dir: Point) {
    if (p.cool > 0 || p.anim > 0 || !p.role) return
    this.animate(p, 'slide', 0.42)
    p.dir = dir
    p.vx = dir.x * 10.7
    p.vy = dir.y * 10.7
    p.cool = 1.18
    this.emit('tackle', p)
  }
  skill(p: Player, dir: Point) {
    if (p.cool > 0 || p.anim > 0 || p !== this.owner || !p.role) return
    const q = this.nearest(other(p.team), p)
    const side = (q.x - p.x) * dir.y - (q.y - p.y) * dir.x >= 0 ? 1 : -1
    p.dir = unit(dir.x - dir.y * side * 0.96, dir.y + dir.x * side * 0.96)
    p.vx = p.dir.x * 10.4
    p.vy = p.dir.y * 10.4
    p.cool = 1.35
    p.stamina = Math.max(0, p.stamina - 0.09)
    this.animate(p, 'skill', 0.31)
    this.emit('skill', p)
  }
  meetPass(p: Player, steer: Point = { x: 0, y: 0 }) {
    const b = this.b
    if (b.receiver !== p.id || !b.meet || b.owner !== -1) return false
    const dx = b.meet.x - b.x,
      dy = b.meet.y - b.y
    if (dx * b.vx + dy * b.vy < 0) return false
    // A through runner attacks space. A cross receiver positions under the drop.
    const assist = p.id === this.human ? 2.1 : 1
    p.target = {
      x: p.x + (b.meet.x - p.x) * assist + steer.x * 1.24,
      y: p.y + (b.meet.y - p.y) * assist + steer.y * 1.24,
    }
    p.pace = 1
    return true
  }
  flick(p: Player, dir: Point) {
    if (p.cool > 0 || p.anim > 0 || !p.role || p !== this.owner || p.stamina < 0.12) return
    const b = this.b
    p.dir = dir
    p.cool = 1.65
    p.stamina -= 0.12
    this.animate(p, 'skill', 0.26)
    const marker = this.nearest(other(p.team), p)
    const side = (marker.x - p.x) * dir.y - (marker.y - p.y) * dir.x >= 0 ? 1 : -1
    const step = unit(dir.x - dir.y * side * 0.74, dir.y + dir.x * side * 0.74)
    p.vx = step.x * 9.6
    p.vy = step.y * 9.6
    // A loose, recoverable rainbow. The player has to run onto it.
    p.ban = 0.46
    b.owner = -1
    b.receiver = p.id
    b.last = p.id
    b.meet = undefined
    b.kind = null
    b.flight = 0
    b.vx = dir.x * 8.7
    b.vy = dir.y * 8.7
    b.vz = 7.55
    b.z = 0.29
    this.emit('skill', p, 1.3)
  }
  switchDefender(c: Command) {
    const current = this.players[this.active]
    const at = { x: this.b.x + this.b.vx * 0.18, y: this.b.y + this.b.vy * 0.18 }
    let best = this.nearest(0, at, this.active)
    if (length(c.x, c.y) > 0.28) {
      // Steer a switch toward a covering teammate without selecting a distant winger.
      let cost = Infinity
      const aim = unit(c.x, c.y)
      for (const p of this.teams[0]) {
        if (!p.role || p === current) continue
        const dir = unit(p.x - current.x, p.y - current.y)
        const dot = dir.x * aim.x + dir.y * aim.y
        const score = dist(p, at) - dot * 4.5 + (p.ban > 0 ? 2 : 0)
        if (score < cost) {
          best = p
          cost = score
        }
      }
    }
    this.select(best)
    this.manual = 1.45
  }
  input(c: Command) {
    if (!this.drill && c.switch && this.b.owner !== this.active) {
      this.switchDefender(c)
    }
    const p = this.players[this.active]
    const owns = p === this.owner
    const moving = length(c.x, c.y) > 0.12
    const dir = moving ? unit(c.x, c.y) : p.dir
    // Square is a tackle out of possession and a cross on a teammate's delivery.
    const defending = this.possession === 1
    const slide = c.tackle && !owns && (!c.lob || defending)
    if (!this.drill && slide) this.tackle(p, moving ? dir : unit(this.b.x - p.x, this.b.y - p.y))
    if (!this.drill && c.flick && owns) this.flick(p, dir)
    else if (!this.drill && c.skill && owns) this.skill(p, dir)
    p.target = { x: p.x + c.x * 4, y: p.y + c.y * 4 }
    if (this.drill) {
      p.target = { x: p.x, y: p.y }
    }
    p.pace = c.sprint
    if (this.b.receiver === p.id && !owns && !this.owner && this.b.kind === 'pass') {
      const b = this.b,
        speed = length(b.vx, b.vy)
      const lead = clamp(((p.x - b.x) * b.vx + (p.y - b.y) * b.vy) / (speed ** 2 || 1), 0, 0.85)
      const crossX = b.x + b.vx * lead - p.x,
        crossY = b.y + b.vy * lead - p.y
      const assist = clamp(1.4 - lead, 0, 1)
      p.target = {
        x: p.x + crossX * 1.55 * assist + c.x * (1.55 - assist),
        y: p.y + crossY * 1.55 * assist + c.y * (1.55 - assist),
      }
    } else if (c.pressure && !owns && this.possession !== 0) {
      p.target = { x: this.b.x + this.b.vx * 0.45, y: this.b.y + this.b.vy * 0.45 }
      p.pace = 1
    } else if (!owns && !moving && !this.owner && (this.b.receiver === p.id || dist(p, this.b) < 3)) {
      const lead = clamp(dist(p, this.b) / 22, 0, 0.33)
      p.target = { x: this.b.x + this.b.vx * lead, y: this.b.y + this.b.vy * lead }
    }
    this.meetPass(p, c)
    if (
      this.b.receiver === p.id &&
      !this.b.kind &&
      this.b.owner < 0 &&
      this.b.flight < 1 &&
      p.motion !== 'skill'
    ) {
      const b = this.b
      p.target = { x: b.x + b.vx * 0.4 + c.x, y: b.y + b.vy * 0.4 + c.y }
    }
    this.aimTime -= DT
    if ((c.shoot || c.release) && Math.abs(c.y) > 0.24) {
      this.shotAim = Math.sign(c.y)
      this.aimTime = 0.11
    }
    if (c.shoot && !this.fired && (owns || dist(this.b, p) < 4))
      this.charge = clamp(this.charge + DT / 0.76, 0, 1)
    const action: Kick | null =
      (c.release && !this.fired) || this.charge === 1
        ? 'shot'
        : c.pass
          ? 'pass'
          : c.through
            ? 'through'
            : c.lob && !slide
              ? 'lob'
              : null
    if (this.charge === 1) this.fired = true
    if (!c.shoot) this.fired = false
    if (!c.shoot && !c.release) this.charge = 0
    if (action && (!this.drill || action === 'shot')) {
      this.pending = action
      this.buffer = p.motion === 'dive' ? 0.55 : 0.21
      this.pendingPower = this.charge
      this.pendingAim =
        action === 'shot'
          ? { x: this.dir(0), y: this.aimTime > 0 ? this.shotAim : 0 }
          : moving
            ? dir
            : { x: this.dir(0), y: 0 }
      this.charge = 0
    }
    if (owns && !p.role && p.held > 2.8 && this.protectedKeeper(p)) {
      const safe = this.receiver(p, { x: this.dir(0), y: 0 }, 'lob')
      if (safe) this.kick(p, 'lob', safe, 0, safe)
      this.charge = 0
      return
    }
    if (this.buffer > 0 && this.pending && owns && p.motion !== 'skill' && p.motion !== 'dive') {
      const kind = this.pending
      if (kind === 'shot') {
        const power = Math.max(0.12, this.pendingPower)
        const y = this.pendingAim.y ? this.pendingAim.y * (2.3 + power * 1.03) : clamp(-p.y * 0.2, -2.6, 2.6)
        this.kick(p, kind, { x: X * this.dir(0), y }, power)
      } else {
        const target = this.receiver(p, this.pendingAim, kind)
        if (target) this.kick(p, kind, target, 0, target)
      }
      this.pending = null
    }
    this.buffer -= DT
  }
  move(p: Player) {
    p.anim = Math.max(0, p.anim - DT)
    p.cool -= DT
    p.ban -= DT
    p.react -= DT
    if (!p.anim) p.motion = 'run'
    const owns = p === this.owner
    if (owns) p.held += DT
    if (p.motion === 'slide' || p.motion === 'dive' || p.motion === 'stun') {
      const drag = p.motion === 'stun' ? 0.78 : 0.955
      p.vx *= drag
      p.vy *= drag
    } else if (p.motion !== 'skill') {
      const dx = p.target.x - p.x,
        dy = p.target.y - p.y
      const dir = unit(dx, dy)
      const speed = length(dx, dy)
      const sprint = p.pace * clamp(p.stamina * 6, 0, 1)
      const mag = Math.min(1, speed / (this.human === p.id ? 4 : 1.4))
      const pace = (5.95 + 2.55 * sprint) * (owns ? 0.93 : 1) * mag * (p.motion === 'kick' ? 0.61 : 1)
      const accel = pace < 1 ? 0.29 : 0.21
      p.vx = mix(p.vx, dir.x * pace, accel)
      p.vy = mix(p.vy, dir.y * pace, accel)
      if (p.motion === 'run' && speed > 0.15) p.dir = dir
      p.stamina = clamp(p.stamina + DT * (pace > 6.1 ? -0.063 * sprint : 0.042), 0, 1)
    }
    const prev = p.stride
    p.stride += length(p.vx, p.vy) * DT * 0.47
    if (p.id === this.human && Math.floor(prev * 2) !== Math.floor(p.stride * 2)) this.emit('step', p, 0.25)
    p.x = clamp(p.x + p.vx * DT, -X + 0.12, X - 0.12)
    p.y = clamp(p.y + p.vy * DT, -Y + 0.12, Y - 0.12)
  }
  collisions() {
    for (const p of this.players) {
      for (let i = p.id + 1; i < 14; i++) {
        const q = this.players[i]
        const r = dist(p, q)
        if (r >= 1.04 || !r) continue
        const dx = (p.x - q.x) / r,
          dy = (p.y - q.y) / r
        const push = (1.04 - r) * 0.46
        p.x += dx * push
        p.y += dy * push
        q.x -= dx * push
        q.y -= dy * push
      }
    }
  }
  challenge() {
    const o = this.owner,
      b = this.b
    if (!o || this.protectedKeeper(o) || o.motion === 'skill') return
    for (const p of this.teams[other(o.team)]) {
      const sliding = p.motion === 'slide'
      if (p.ban > 0 || p.motion === 'stun' || dist(o, p) > 2.45) continue
      if (sliding && dist(p, o) < 1.12 && dist(p, b) > 1.57 && p.anim > 0.13) {
        this.tally[p.team].fouls++
        this.emit('whistle', o)
        this.setup('Free kick', o.team, o.x, o.y)
        return
      }
      if (o.held < 0.22 || dist(p, b) > (sliding ? 1.37 : p.role ? 0.66 : 1.27)) continue
      this.tally[p.team].tackles++
      this.animate(o, 'stun', sliding ? 0.36 : 0.17)
      o.ban = 0.34
      this.emit('block', p)
      if (sliding) {
        b.vx = p.dir.x * 8
        b.vy = p.dir.y * 8
        b.vz = 2
        b.owner = -1
        b.last = p.id
        b.flight = 0
        p.ban = 0.22
        this.possession = p.team
      } else this.receive(p)
      return
    }
  }
  dribble(p: Player) {
    const b = this.b
    const speed = length(p.vx, p.vy)
    const step = 0.59 + speed * 0.04 + Math.sin(p.stride * 6.28) * 0.14
    const dx = p.x + p.dir.x * step - b.x,
      dy = p.y + p.dir.y * step - b.y
    if (dist(b, p) > 2.15) {
      b.owner = -1
      p.ban = 0.15
      return
    }
    b.vx = mix(b.vx, p.vx + dx * 12, 0.32)
    b.vy = mix(b.vy, p.vy + dy * 12, 0.32)
    b.z = b.vz = 0
  }
  collect() {
    const b = this.b
    let nearest: Player | undefined,
      min = Infinity
    const speed = length(b.vx, b.vy)
    for (const p of this.players) {
      if (p.ban > 0 || p.motion === 'stun' || p.motion === 'slide') continue
      const keeper = !p.role && p.x * this.dir(p.team) < -22 && Math.abs(p.y) < 11
      const dive = keeper && p.motion === 'dive'
      const r = dist(p, b)
      const reach = keeper ? (dive ? 1.65 : 1.04) : p.id === b.receiver ? 1.48 : speed > 18 ? 0.62 : 0.91
      if (
        b.flight < 0.075 &&
        b.kind &&
        p.id !== b.receiver &&
        r > 0.42 &&
        (b.x - p.x) * b.vx + (b.y - p.y) * b.vy > 0
      )
        continue
      if (r > reach || r >= min || b.z > (keeper ? (dive ? 2.48 : 1.88) : 1.24)) continue
      nearest = p
      min = r
    }
    if (!nearest) return
    const p = nearest,
      opp = p.team !== this.players[b.last].team
    const save = !p.role && opp && b.kind === 'shot'
    if (save) {
      this.tally[p.team].saves++
      this.emit('save', p)
    }
    if ((opp && p.role && speed > 17) || (save && speed > 21 && this.rng() < 0.55)) {
      b.vx = this.dir(p.team) * speed * (0.16 + 0.21 * this.rng())
      b.vy = (b.y > p.y ? 1 : -1) * speed * (0.25 + 0.32 * this.rng())
      // A fully stretched keeper can tip a fast shot around the post.
      if (save && !this.drill && p.motion === 'dive' && Math.abs(b.y) > 1.25 && this.rng() < 0.47) {
        const clearance = GOAL + 0.95 - Math.abs(b.y)
        const depth = X - Math.abs(b.x)
        b.vy = Math.sign(b.y) * speed * 0.56
        b.vx = -this.dir(p.team) * Math.abs(b.vy) * clamp(depth / clearance, 0.08, 0.62)
      }
      b.vz = 2 + this.rng() * 3
      b.last = p.id
      b.kind = null
      b.receiver = -1
      p.ban = 0.22
      this.emit('block', b)
      return
    }
    this.receive(p)
  }
  boundary() {
    const b = this.b,
      t = this.players[b.last].team
    if (
      this.drill &&
      (Math.abs(b.y) > Y || b.x < 10 || b.owner === 7 || (b.owner === -1 && (b.flight > 2 || b.last === 7)))
    ) {
      this.finishAttempt(b.last === 7 ? 'Saved' : 'Wide')
      return true
    }
    if (Math.abs(b.x) > X + 0.13) {
      const attacking: Team = b.x * this.dir(0) > 0 ? 0 : 1
      const side = Math.sign(b.x)
      if (Math.abs(b.y) < GOAL - 0.12 && b.z + 0.21 < BAR) {
        this.score[attacking]++
        this.scored = attacking
        this.scorer = b.last
        this.phase = 'goal'
        this.wait = 3.25
        b.owner = -1
        for (const p of this.teams[attacking]) this.animate(p, 'cheer', 3.5)
        this.emit('goal', b, 1, attacking)
        if (this.drill) this.finishAttempt('Goal')
      } else if (this.drill) this.finishAttempt('Wide')
      else if (t === attacking) this.setup('Goal kick', other(t), side * (X - 4), 0)
      else this.setup('Corner', other(t), side * (X - 0.3), Math.sign(b.y || 1) * (Y - 0.3))
      return true
    }
    if (Math.abs(b.y) > Y + 0.13) {
      this.setup('Kick-in', other(t), clamp(b.x, -X + 1, X - 1), Math.sign(b.y) * (Y - 0.25))
      return true
    }
    return false
  }
  finishPeriod() {
    this.phase = this.half === 1 || this.score[0] === this.score[1] ? 'interval' : 'end'
    this.wait = 4.8
    this.emit('final')
  }
  step(c: Command = idle) {
    this.events.length = 0
    this.age += DT
    this.wait -= DT
    const b = this.b
    if (this.phase === 'end') return
    if (this.phase === 'goal') {
      if (this.drill && this.outcome !== 'Goal') {
        if (this.wait <= 0) this.resume()
        return
      }
      travel(b, DT * (this.wait > 2.1 ? 0.33 : 1))
      if (net(b)) this.emit('net')
      if (this.wait <= 0) this.resume()
      return
    }
    if (this.phase === 'intro' || this.phase === 'interval') {
      if (this.wait <= 0) this.resume()
      return
    }
    if (!c.shoot && !c.release) this.fired = false
    if (this.phase === 'restart' && !this.training && this.half < 3 && this.elapsed >= HALF) {
      this.finishPeriod()
      return
    }
    if (this.phase === 'restart') {
      const ready =
        c.pass || c.through || c.lob || c.shoot || c.release || c.skill || c.flick || length(c.x, c.y) > 0.12
      const ours = !this.demo && this.serving === 0
      if (this.wait > 0 && (!ours || this.wait > 0.32 || (!this.pending && !ready))) {
        if (ours && !this.drill && this.wait <= 0.6 && ready && (c.pass || c.lob || c.through || c.release)) {
          this.pending = c.pass ? 'pass' : c.lob ? 'lob' : c.through ? 'through' : 'shot'
          this.buffer = 0.15
          this.pendingPower = 0
          this.pendingAim = c.release
            ? { x: this.dir(0), y: Math.abs(c.y) > 0.24 ? Math.sign(c.y) : 0 }
            : length(c.x, c.y) > 0.12
              ? unit(c.x, c.y)
              : { x: this.dir(0), y: 0 }
        }
        return
      }
      if (ours && !ready && !this.pending && this.wait > -2.5 && !this.drill) return
      this.phase = 'play'
      this.emit('whistle')
    }
    this.sinceRestart += DT
    this.elapsed += DT
    // Allow a shot already in flight to finish before blowing for time.
    const lastKick = b.kind === 'shot' && b.owner < 0 && b.flight < 1.55 && this.elapsed < HALF + 1.55
    if (!this.training && this.half < 3 && this.elapsed >= HALF && !lastKick) {
      this.finishPeriod()
      return
    }
    this.manual -= DT
    this.tally[this.possession].poss += DT
    this.coach(this)
    if (!this.demo) this.input(c)
    for (const p of this.players) this.move(p)
    this.collisions()
    this.challenge()
    if (this.b !== b) return
    if (this.owner) this.dribble(this.owner)
    for (let i = 0; i < 2; i++) {
      const bounce = travel(b, DT / 2)
      if (bounce > 2) this.emit('bounce', b, bounce * 0.08)
      if (frame(b)) {
        this.emit('post')
        b.owner = -1
        b.receiver = -1
      }
      if (this.boundary()) return
      if (!this.owner) this.collect()
    }
  }
}
