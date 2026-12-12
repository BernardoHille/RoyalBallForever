export type Point = { x: number; y: number }
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const length = (x: number, y: number) => Math.sqrt(x * x + y * y)
export const dist = (a: Point, b: Point) => length(a.x - b.x, a.y - b.y)
export function unit(x: number, y: number): Point {
  const d = length(x, y) || 1
  return { x: x / d, y: y / d }
}
export function random(seed: number) {
  let state = seed | 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}
