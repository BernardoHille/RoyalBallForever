import { random } from '../math'
import { X, Y } from '../sim/model'
import { haze, line, oval, rect, surface, type Pen } from './pixel'

export const OX = 900,
  OY = 405,
  W = OX * 2,
  H = 800
export const px = (x: number, y: number) => Math.round(OX + x * 16.6 * (1 + y * 0.0058))
export const py = (y: number) => Math.round(OY + y * 8.3 + y * y * 0.023)
const top = py(-Y),
  bottom = py(Y)
const panels = ['ROYALBALL', 'NOITE  ★  7', 'VOLT', 'JOGA BONITO', 'ROYALBALL', 'RUA 07', 'ONDA', 'VOLT']
const neon = ['#ffda27', '#fa3883', '#6af3ff', '#ffffff', '#ffe236', '#a38dff', '#31f8ba', '#fa3883']
const lamps = [242, 544, 892, 1256, 1555]

function city(g: Pen) {
  const rng = random(2399)
  const grad = g.createLinearGradient(0, 0, 0, top)
  grad.addColorStop(0, '#100c2c')
  grad.addColorStop(0.5, '#392270')
  grad.addColorStop(0.84, '#f4518b')
  grad.addColorStop(1, '#ff9959')
  g.fillStyle = grad
  g.fillRect(0, 0, W, top)
  for (let i = 0; i < 350; i++) rect(g, '#ffe2ce83', rng() * W, rng() * 150, 1, 1)
  for (let i = 0; i < 60; i++) {
    const x = rng() * W,
      y = 35 + rng() * 130
    for (let k = 0; k < 8; k++) rect(g, '#ee509824', x + k * 6, y - rng() * 5, rng() * 60, 2 + rng() * 6)
  }
  oval(g, '#ffead6', 1114, 87, 19, 19)
  haze(g, 1114, 87, 69, '#ffa47d88')
  for (let layer = 0; layer < 3; layer++) {
    const color = ['#502e77', '#281952', '#19163e'][layer]
    for (let x = 0; x < W;) {
      const w = Math.floor(10 + rng() * 27) + layer * 4
      const y = Math.round(166 + layer * 14 - rng() * (92 - layer * 24) - 20 * Math.cos(x * 0.009))
      rect(g, color, x, y, w, top - y)
      rect(g, '#120e3199', x + w * 0.68, y, w * 0.32, top - y)
      rect(g, '#fb74be89', x, y, w, 1)
      rect(g, color, x + 3, y - 5, w * 0.5, 5)
      if (rng() > 0.62) {
        line(g, color, x + 7, y, x + 7, y - 23, 2)
        rect(g, '#ff5379', x + 7, y - 23, 2, 2)
      }
      for (let i = x + 3; i < x + w - 3; i += 6)
        for (let j = y + 4; j < top - 40; j += 6) {
          const c = ['#fcad72', '#fb729e', '#98ddff', '#7c6dc8', '#4a5198'][Math.floor(rng() * 5)]
          if (rng() > 0.5) rect(g, c, i, j, 3, 2)
        }
      if (layer === 2 && rng() > 0.55) {
        const c = rng() > 0.5 ? '#eb459b' : '#4af6ff'
        rect(g, c, x + 1, y + 2, 2, 18)
        haze(g, x + 3, y + 8, 22, c + '88')
      }
      x += w + Math.floor(rng() * 5)
    }
  }
  for (let j = 0; j < 5; j++)
    for (let x = 0; x < W; x += 2) {
      const y = top - 112 + j * 6 + Math.abs(Math.sin(x * 0.006)) * 19
      rect(g, '#1d163abc', x, y, 2, 1)
    }
  for (const x of lamps) {
    for (const dx of [-6, 6]) rect(g, '#191635', x + dx, top - 101, 4, 66)
    for (let i = 0; i < 8; i++) {
      const y = top - 99 + i * 8
      line(g, '#544584', x - 5, y, x + 6, y + 9, 2)
      line(g, '#211734', x + 6, y, x - 5, y + 9, 2)
    }
  }
}
function boards(g: Pen, y: number) {
  rect(g, '#121237', 0, y - 7, W, 33)
  rect(g, '#615da6', 0, y - 7, W, 3)
  rect(g, '#ff4a9c', 0, y - 3, W, 1)
  for (let j = 0; j < 17; j++) {
    const x = j * 114 - 12,
      i = j % panels.length,
      c = neon[i]
    rect(g, i % 3 === 0 ? c : '#1d1144', x, y, 112, 17)
    rect(g, '#5a408f', x, y + 17, 112, 2)
    g.save()
    g.translate(x + 56, y + 14)
    g.transform(1, 0, -0.16, 1, 0, 0)
    g.fillStyle = i % 3 === 0 ? '#191137' : c
    g.textAlign = 'center'
    g.font = 'italic 900 14px "Barlow Condensed",sans-serif'
    g.fillText(panels[i], 0, 0)
    g.restore()
    for (let n = 0; n < 3; n++) {
      const color = i % 3 === 0 ? '#1c163f' : c
      line(g, color, x + 4 + 4 * n, y + 12, x + 8 + 4 * n, y + 4, 2)
      line(g, color, x + 93 + 4 * n, y + 12, x + 97 + 4 * n, y + 4, 2)
    }
    for (let m = 1; m < 17; m += 2) rect(g, '#18123f23', x, y + m, 112, 1)
  }
  rect(g, '#5df7ff', 0, y + 20, W, 2)
}
function stands(g: Pen) {
  const rng = random(887)
  rect(g, '#151337', 0, top - 76, W, 64)
  for (let i = 0; i < 4; i++) {
    const y = top - 74 + i * 11
    rect(g, '#423466', 0, y, W, 3)
    for (let x = 0; x < W; x += 8) {
      const c = ['#8755ae', '#2a4f91', '#ad3f81', '#5f6397', '#4a407a'][Math.floor(rng() * 5)]
      rect(g, c, x, y - 4, 6, 5)
      rect(g, '#151636', x + 1, y - 8, 4, 4)
      if (rng() > 0.47) rect(g, '#fb976c', x + 3, y - 6, 2, 2)
    }
  }
  for (let i = 0; i < 14; i++) {
    const x = 24 + i * 140
    rect(g, '#211737', x, top - 74, 17, 40)
    for (let k = 0; k < 10; k++) rect(g, '#8881b6', x, top - 74 + k * 4, 17, 1)
    rect(g, '#fff154', x, top - 75, 17, 2)
  }
  for (const x of lamps) {
    const y = top - 108
    rect(g, '#2c2356', x - 34, y - 3, 70, 19)
    rect(g, '#adeaff', x - 33, y - 2, 67, 1)
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 9; i++) {
        rect(g, '#8aecfc', x - 30 + i * 7, y + j * 7, 6, 6)
        rect(g, '#ffffff', x - 29 + i * 7, y + j * 7, 5, 5)
      }
    haze(g, x, y + 6, 65, '#6cfaffb0')
    haze(g, x, y + 6, 34, '#eeffffbc')
  }
  boards(g, top - 31)
  boards(g, bottom + 19)
}
function surround(g: Pen) {
  const rng = random(2)
  rect(g, '#201740', 0, top - 10, W, H - top + 10)
  for (let i = 0; i < 14500; i++) {
    const x = rng() * W,
      y = top + rng() * 480
    rect(g, rng() < 0.5 ? '#5656ac55' : '#100a2a60', x, y, 1 + rng() * 4, 1)
  }
  for (let y = top - 8; y < bottom + 17; y++) {
    const dx = ((y - top) / 330) * 132
    rect(g, '#3a3081', 354 - dx, y, 1092 + dx * 2, 1)
    rect(g, '#e33497', 354 - dx, y, 4, 1)
    rect(g, '#47d9fc', 1442 + dx, y, 4, 1)
    if (y % 3 === 0) rect(g, '#4388ff42', 354 - dx, y, 1092 + dx * 2, 1)
  }
  for (const side of [-1, 1]) {
    g.save()
    g.translate(OX + side * 551, top - 7)
    g.transform(side, 0, 0.39 * side, 1, 0, 0)
    rect(g, '#161534', 0, 0, 160, 351)
    for (let k = 0; k < 9; k++) {
      const u = 36 + k * 11
      for (let j = 0; j < 39; j++) {
        const v = j * 9 + Math.round(rng() * 2)
        const c = ['#574780', '#2d4976', '#a1457a', '#34799f', '#9353a0'][Math.floor(rng() * 5)]
        rect(g, c, u - 4, v - 4, 8, 8)
        rect(g, '#100f29', u - 3, v - 5, 6, 6)
        rect(g, '#d67c62', u - 3, v - 3, 3, 4)
        if (rng() > 0.68) rect(g, '#e3a77a', u - 6, v - 2, 2, 2)
      }
    }
    rect(g, '#4c2a76', 3, 0, 26, 351)
    rect(g, '#ff3283', 1, 0, 2, 350)
    rect(g, '#7a8cef', 28, 0, 2, 350)
    for (let j = 0; j < 351; j += 3) rect(g, '#342252', 4, j, 23, 1)
    for (let i = 0; i < 360; i++) {
      rect(g, i % 2 ? '#ff539466' : '#5aa6ff77', 3 + rng() * 23, rng() * 347, 1, 2)
    }
    for (let i = 0; i < 4; i++) {
      const v = i * 87 + 6
      for (let j = 0; j < 4; j++)
        line(g, i % 2 ? '#37ebf4' : '#fa568d', 4, v + 3 + j * 4, 24, v - 3 + j * 4, 2)
      g.save()
      g.translate(side > 0 ? 9 : 21, v + 18)
      g.scale(side, 1)
      g.rotate(Math.PI / 2)
      g.font = '16px Anton'
      g.fillStyle = '#171332'
      g.fillText(i % 2 ? 'RUA 07' : 'REINA', 2, 1)
      g.fillStyle = i % 2 ? '#f1eaff' : '#ffb329'
      g.fillText(i % 2 ? 'RUA 07' : 'REINA', 0, 0)
      g.restore()
      rect(g, '#0e0e28', 0, v + 78, 43, 4)
    }
    g.restore()
  }
}
function turf(g: Pen) {
  const rng = random(1207)
  // Ground pixels are sampled in pitch space to keep the mow pattern in perspective.
  const pixels = g.getImageData(0, top, W, bottom - top + 1)
  for (let j = 0; j <= bottom - top; j++) {
    const y = (-8.3 + Math.sqrt(8.3 ** 2 + 0.092 * (j + top - OY))) / 0.046
    const width = 16.6 * (1 + y * 0.0058)
    for (let i = -Math.floor(X * width); i <= X * width; i++) {
      const x = i / width
      const strip = Math.floor((x + X) / 4.25) % 2
      const mottled = Math.sin(x * 2 + y) * 1.8 + Math.cos(y * 3 - x) * 1.2
      const grain = (rng() - 0.5) * 8 + (rng() > 0.97 ? 14 : 0)
      const falloff = Math.abs(y / 20) ** 4 * 25 + Math.abs(x / 34) ** 3 * 14
      const light = 10 * Math.cos((i + 30) * 0.018) + strip * 12 + grain + mottled - falloff
      const n = (j * W + OX + i) * 4
      pixels.data[n] = 16 + light * 0.27
      pixels.data[n + 1] = 139 + light
      pixels.data[n + 2] = 110 + light * 0.38 + falloff * 0.68
      pixels.data[n + 3] = 255
    }
  }
  g.putImageData(pixels, 0, top)
  for (let i = 0; i < 12000; i++) {
    const x = rng() * 67.8 - 33.9,
      y = rng() * 39.8 - 19.9
    const xx = px(x, y),
      yy = py(y)
    rect(g, rng() < 0.5 ? '#a5f89329' : '#023f5744', xx, yy, 1 + rng() * 2, 1)
    if (rng() > 0.84) rect(g, '#78fcbb2b', xx + 2, yy - 1, 1, 1)
  }
  for (const x of [-28, -9, 9, 28]) haze(g, px(x, -17), top + 20, 162, '#5fffc423')
  for (const x of [-31, 31]) haze(g, px(x, 13), bottom - 32, 188, '#46cdff2a')
  const paint = '#c6ffe3be'
  const stroke = (x: number, y: number, tx: number, ty: number) =>
    line(g, paint, px(x, y) - 1, py(y) - 1, px(tx, ty) - 1, py(ty) - 1, 2)
  function arc(x: number, y: number, r: number, a = 0, b = 2 * Math.PI) {
    const n = 120
    for (let i = 0; i <= n; i++) {
      const u = a + ((b - a) * i) / n
      rect(g, paint, px(x + r * Math.cos(u), y + r * Math.sin(u)) - 1, py(y + r * Math.sin(u)) - 1, 2, 2)
    }
  }
  for (const s of [-1, 1]) {
    stroke(-X, s * Y, X, s * Y)
    stroke(s * X, -Y, s * X, Y)
    for (const [w, h] of [
      [11, 10],
      [4.3, 6],
    ]) {
      stroke((X - w) * s, -h, (X - w) * s, h)
      for (const t of [-1, 1]) stroke(X * s, h * t, (X - w) * s, h * t)
    }
    arc(26 * s, 0, 5, s < 0 ? -0.927 : Math.PI - 0.927, s < 0 ? 0.927 : Math.PI + 0.927)
    oval(g, paint, px(26 * s, 0), OY, 3, 2)
    for (const t of [-1, 1])
      arc(X * s, Y * t, 1.25, Math.atan2(-t, -s) - Math.PI / 4, Math.atan2(-t, -s) + Math.PI / 4)
    g.save()
    g.translate(px(16 * s, 15.7), py(15.7))
    g.scale(1, 0.63)
    g.transform(1, 0, -0.22, 1, 0, 0)
    g.fillStyle = '#a1ffc332'
    g.textAlign = 'center'
    g.font = '35px Anton,sans-serif'
    g.fillText('ROYALBALL', 0, 0)
    g.restore()
  }
  // Tonal crown stencilled into the centre spot.
  g.save()
  g.translate(OX, OY)
  g.fillStyle = '#beffb23b'
  g.beginPath()
  g.moveTo(-69, -17)
  g.lineTo(-29, -4)
  g.lineTo(0, -29)
  g.lineTo(29, -4)
  g.lineTo(69, -17)
  g.lineTo(48, 16)
  g.lineTo(-48, 16)
  g.fill()
  rect(g, '#beffb23b', -47, 19, 94, 5)
  g.restore()
  stroke(0, -Y, 0, Y)
  for (let i = 0; i < 720; i++) {
    const a = (i * Math.PI) / 360,
      x = 6 * Math.cos(a),
      y = 6 * Math.sin(a)
    rect(g, paint, px(x, y) - 1, py(y) - 1, 2, 2)
  }
  oval(g, '#edfbe2', OX, OY, 4, 2)
}
export function stadium() {
  const g = surface(W, H)
  city(g)
  surround(g)
  stands(g)
  turf(g)
  return g.canvas
}
export function crowd(g: Pen, t: number, party: boolean, colors: string[], left: number, right: number) {
  const y = top - 42
  const first = Math.floor(left / 8),
    last = Math.ceil(right / 8)
  for (let j = 0; j < 2; j++) {
    for (let i = first; i < last; i++) {
      const seed = i * 7 + j * 13
      const x = i * 8 + j * 4,
        dy = y - j * 12 + Math.round(Math.sin(t * 6 + seed) * (party ? 4 : 1))
      const c =
        seed % 4 === 0
          ? colors[i < 112 ? 0 : 1]
          : ['#684999', '#3065a1', '#cd5999', '#865497', '#9874c3'][seed % 5]
      rect(g, c, x, dy - 4, 7, 7)
      rect(g, '#1a1237', x + 1, dy - 10, 5, 6)
      rect(g, ['#eea272', '#97545f', '#e6875a'][seed % 3], x + 2, dy - 8, 4, 4)
      rect(g, '#211236', x + 2, dy - 8, 4, 1)
      if (seed % 4 === 0) rect(g, '#f4f0e0', x, dy - 3, 7, 1)
      if (seed % 3 === 0) rect(g, c, x, dy - 10, 7, 2)
      if (party || Math.sin(t * 2 + seed) > 0.7) {
        rect(g, c, x - 1, dy - 8, 2, 6)
        rect(g, c, x + 6, dy - 8, 2, 6)
        rect(g, '#f2a588', x - 1, dy - 10, 2, 2)
        rect(g, '#f2a588', x + 6, dy - 10, 2, 2)
      }
      if (Math.sin(seed * 136.35 + t * 3) > 0.9995) rect(g, '#ffffff', x, dy - 11, 3, 3)
    }
  }
  for (let i = 1; i < 16; i++) {
    const x = i * 114 + 36
    if (x < left - 40 || x > right + 40) continue
    const base = top - 87 + Math.sin(i * 19.2) * 7
    rect(g, '#bcb7df', x, base, 2, 38)
    for (let j = 0; j < 28; j++) {
      const yy = base + Math.sin(j * 0.21 - t * 5 + i) * 2
      rect(g, colors[i < 8 ? 0 : 1], x + j, yy, 1, 15)
      rect(g, '#21193e', x + j, yy + 6, 1, 4)
      if (j % 8 > 3) rect(g, '#2419433f', x + j, yy, 1, 15)
    }
  }
}
// Foreground supporters are seen from behind. Keep their arms below the near touchline.
export function terraces(g: Pen, t: number, party: boolean, colors: string[], left: number, right: number) {
  const y = bottom + 63
  rect(g, '#100e2b', 0, y + 4, W, 190)
  for (let k = 0; k < 3; k++)
    for (let i = Math.floor(left / 15) - 2; i < right / 15 + 2; i++) {
      const seed = i * 13 + k * 17
      const x = i * 15 + k * 7,
        dy = y + k * 16 + Math.sin(seed * 1.18) * 3 + Math.sin(t * 4 + seed) * (party ? 5 : 1)
      const tint = colors[x < OX ? 0 : 1]
      const edge = seed % 3 === 1 ? '#67bef1' : seed % 3 === 2 ? '#e1619e' : '#8774cb'
      const shirt = seed % 6 === 1 ? tint : ['#342559', '#242052', '#513064', '#244475', '#222046'][seed % 5]
      if (party || seed % 5 === 0) {
        for (const sign of [-1, 1]) {
          const hand = x + sign * (8 + Math.sin(seed + t * 3) * 3)
          line(g, '#251937', x + sign * 5, dy + 2, hand, dy - 12, 3)
          rect(g, edge, hand, dy - 12, 3, 2)
        }
        if (seed % 2) {
          rect(g, '#1e143e', x - 10, dy - 14, 23, 5)
          rect(g, tint, x - 9, dy - 14, 21, 3)
          for (const sign of [-1, 1]) rect(g, tint, x + sign * 10, dy - 14, 2, 8)
        }
      }
      rect(g, edge, x - 6, dy, 14, 8)
      rect(g, shirt, x - 6, dy + 1, 14, 15)
      rect(g, '#19112e', x - 4, dy - 7, 10, 9)
      rect(g, '#19112e', x - 3, dy - 9, 8, 3)
      rect(g, edge, x - 3, dy - 9, 7, 1)
      if (seed % 5 === 2) rect(g, tint, x - 4, dy - 6, 10, 2)
      if (seed % 3 === 2) rect(g, '#d4c3ff', x, dy + 5, 2, 5)
      rect(g, '#1111316b', x - 6, dy - 8, 15, 24)
    }
}
export function floodlights(g: Pen, t: number) {
  for (const x of lamps) {
    const y = top - 101
    const gradient = g.createLinearGradient(x, y, x, top + 104)
    gradient.addColorStop(0, '#7ce6ff28')
    gradient.addColorStop(1, '#6af7ff00')
    g.fillStyle = gradient
    g.beginPath()
    g.moveTo(x - 26, y)
    g.lineTo(x + 26, y)
    g.lineTo(x + 151, top + 104)
    g.lineTo(x - 125, top + 104)
    g.fill()
    haze(g, x, y, 82 + Math.sin(t + x) * 5, '#a2fcff4a')
  }
}
