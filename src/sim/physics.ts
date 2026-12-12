import { clamp, length } from '../math'
import { BAR, DT, GOAL, X, type Ball } from './model'

// z measures clearance above the grass. Impact checks use the ball centre.
export function travel(b: Ball, dt = DT) {
  const speed = length(b.vx, b.vy)
  const air = b.z > 0 || b.vz > 0
  const drag = air ? 0.18 : 0.29
  const factor = Math.max(0, 1 - dt * (drag + (air ? 0 : 1.7 / (speed || 1))))
  const turn = b.spin * dt
  const vx = b.vx
  b.vx = (vx - b.vy * turn) * factor
  b.vy = (b.vy + vx * turn) * factor
  b.spin *= 1 - 2.2 * dt
  b.x += b.vx * dt
  b.y += b.vy * dt
  b.roll += speed * dt * 2.4
  b.flight += dt
  if (air) {
    b.z += b.vz * dt - 7 * dt * dt
    b.vz -= 14 * dt
    if (b.z <= 0) {
      b.z = 0
      const impact = -b.vz
      b.vz = impact > 2.3 ? impact * 0.44 : 0
      b.vx *= 0.91
      b.vy *= 0.91
      return impact
    }
  }
  return 0
}

// Successive 1/120 s substeps keep the ball from tunnelling through the frame.
export function frame(b: Ball) {
  const side = Math.sign(b.x)
  const dx = b.x - side * X
  if (Math.abs(dx) > 0.28) return false
  const post = b.y < 0 ? -GOAL : GOAL
  const bar = b.z + 0.13 > BAR - 0.29 && Math.abs(b.y) < GOAL
  const dy = bar ? b.z + 0.13 - BAR : b.y - post
  if (!bar && b.z > BAR) return false
  const radius = 0.245
  const d = length(dx, dy)
  if (d >= radius || !d) return false
  const nx = dx / d,
    ny = dy / d
  const v = nx * b.vx + ny * (bar ? b.vz : b.vy)
  if (v >= 0) return false
  b.x += nx * (radius - d)
  b.vx -= 1.83 * v * nx
  if (bar) {
    b.vz -= 1.83 * v * ny
    b.z += ny * (radius - d)
  } else {
    b.vy -= 1.83 * v * ny
    b.y += ny * (radius - d)
  }
  b.spin = clamp(ny * 1.3, -1, 1)
  return true
}
export function net(b: Ball) {
  const back = Math.abs(b.x) > X + 1.85
  if (back) {
    b.x = Math.sign(b.x) * (X + 1.85)
    b.vx *= -0.19
  }
  if (Math.abs(b.y) > GOAL) {
    b.y = Math.sign(b.y) * GOAL
    b.vy *= -0.26
  }
  if (b.z > BAR - 0.2) {
    b.z = BAR - 0.2
    b.vz *= -0.3
  }
  return back
}
