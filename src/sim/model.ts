import type { Point } from '../math'

export const DT = 1 / 60,
  X = 34,
  Y = 20,
  GOAL = 4,
  BAR = 2.7,
  HALF = 150
export type Team = 0 | 1
export type Level = 0 | 1 | 2
export type Phase = 'intro' | 'restart' | 'play' | 'goal' | 'interval' | 'end'
export type Restart = 'Kickoff' | 'Corner' | 'Goal kick' | 'Kick-in' | 'Free kick'
export type Kick = 'pass' | 'through' | 'lob' | 'shot'
export type Motion = 'run' | 'kick' | 'slide' | 'skill' | 'dive' | 'stun' | 'cheer'
export const roles = ['GK', 'CB', 'CB', 'LW', 'CM', 'RW', 'ST'] as const
export const other = (t: Team): Team => (t === 0 ? 1 : 0)
export interface Command extends Point {
  sprint: number
  pass: boolean
  through: boolean
  lob: boolean
  shoot: boolean
  release: boolean
  pressure: boolean
  switch: boolean
  tackle: boolean
  skill: boolean
}
export const idle: Command = {
  x: 0,
  y: 0,
  sprint: 0,
  pass: false,
  through: false,
  lob: false,
  shoot: false,
  release: false,
  pressure: false,
  switch: false,
  tackle: false,
  skill: false,
}
export interface Body extends Point {
  vx: number
  vy: number
}
export type Player = Body & {
  id: number
  team: Team
  role: number
  dir: Point
  stamina: number
  stride: number
  motion: Motion
  anim: number
  cool: number
  ban: number
  held: number
  target: Point
  pace: number
  think: number
  decision: number
  plan: Kick | null
  aim: Point
  power: number
  react: number
  burst: number
  steer: number
}
export const player = (id: number): Player => ({
  id,
  team: id < 7 ? 0 : 1,
  role: id % 7,
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  dir: { x: id < 7 ? 1 : -1, y: 0 },
  stamina: 1,
  stride: 0,
  motion: 'run',
  anim: 0,
  cool: 0,
  ban: 0,
  held: 0,
  target: { x: 0, y: 0 },
  pace: 0,
  think: 0,
  decision: 0,
  plan: null,
  aim: { x: 0, y: 0 },
  power: 0,
  react: 0,
  burst: 0,
  steer: 0,
})
export interface Ball extends Body {
  z: number
  vz: number
  spin: number
  owner: number
  last: number
  receiver: number
  kind: Kick | null
  flight: number
  roll: number
}
export const ball = (): Ball => ({
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  z: 0,
  vz: 0,
  spin: 0,
  owner: -1,
  last: 6,
  receiver: -1,
  kind: null,
  flight: 0,
  roll: 0,
})
export type EventType =
  | Kick
  | 'touch'
  | 'skill'
  | 'tackle'
  | 'save'
  | 'post'
  | 'whistle'
  | 'goal'
  | 'bounce'
  | 'step'
  | 'block'
  | 'net'
  | 'final'
export type GameEvent = Point & { type: EventType; team: Team; value: number }
export const stats = () => ({
  shots: 0,
  passes: 0,
  complete: 0,
  saves: 0,
  tackles: 0,
  poss: 0,
  fouls: 0,
  corners: 0,
})
