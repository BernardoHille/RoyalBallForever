export type Pen = CanvasRenderingContext2D
export const surface = (w: number, h: number) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  g.imageSmoothingEnabled = false
  return g
}
export function rect(g: Pen, color: string, x: number, y: number, w: number, h: number) {
  g.fillStyle = color
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}
export function line(g: Pen, color: string, x: number, y: number, x2: number, y2: number, w = 1) {
  const n = Math.ceil(Math.max(1, Math.abs(x2 - x), Math.abs(y2 - y)))
  g.fillStyle = color
  for (let i = 0; i <= n; i++) {
    g.fillRect(Math.round(x + ((x2 - x) * i) / n), Math.round(y + ((y2 - y) * i) / n), w, w)
  }
}
export function oval(g: Pen, color: string, x: number, y: number, rx: number, ry: number) {
  g.fillStyle = color
  rx = Math.round(rx)
  ry = Math.max(1, Math.round(ry))
  for (let i = -ry; i <= ry; i++) {
    const half = Math.round(rx * Math.sqrt(1 - (i * i) / (ry + 0.28) ** 2))
    g.fillRect(Math.round(x) - half, Math.round(y) + i, half * 2 + 1, 1)
  }
}
export function haze(g: Pen, x: number, y: number, r: number, color: string) {
  const gradient = g.createRadialGradient(x, y, 0, x, y, r)
  gradient.addColorStop(0, color)
  gradient.addColorStop(1, color.slice(0, 7) + '00')
  g.fillStyle = gradient
  g.fillRect(x - r, y - r, 2 * r, 2 * r)
}
