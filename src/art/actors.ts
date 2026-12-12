import { clubs, numbers, keeperKits } from '../clubs'
import { length } from '../math'
import type { Player, Motion } from '../sim/model'
import { surface, rect, oval, line, type Pen } from './pixel'
const ink = '#130e2c'
const skin = [
  ['#9e4737', '#e58450', '#ffc47e'],
  ['#642936', '#a34a35', '#e1834e'],
  ['#b0594d', '#fcaa77', '#ffe2a5'],
  ['#823537', '#c36343', '#f89c62'],
  ['#51243a', '#814034', '#b96547'],
]
const hair = [
  ['#211337', '#463662', '#79639e'],
  ['#391b39', '#732e38', '#b45339'],
  ['#261431', '#443251', '#635688'],
  ['#cc582d', '#ffac3b', '#fff2a0'],
  ['#271637', '#40305e', '#73518d'],
  ['#a6a0cb', '#e9dbf9', '#ffffff'],
  ['#1f1238', '#342354', '#69558a'],
]
// Each cut is a hand-drawn crown, fringe and sideburn mask on a 13 px grid.
const cuts = [
  ['    aaaa', '  aabbbbaaa', ' aabccbbbbba', ' abbbbaaabba', ' aaaaaaa  aa', ' aaa       a', ' aa'],
  ['    ab  ab', '   abcabbba', ' aabbbbbbbba', ' abbcbbbaaba', ' aabaaba  aa', ' aaa', ' aa', ' a'],
  ['   abbbbaaa', '  abcbbbbbaa', ' abbbbaaaaaa', ' abbaaaaaaaa', ' aaaa', ' aba', ' aa', ' a'],
  ['      bc cbb', '   abbcbbbb', '  abbbbbbaa', '   abaaaaa', '  aaa    a', '  aa'],
  [
    '   abb  abb',
    ' abbccbbbcba',
    'abbbbaabbbbaa',
    'abbabbbabbbba',
    'aaaaaaaaaaaaa',
    ' aaa aa   aa',
    ' aa',
    ' aa',
  ],
  ['       cb  c', '    accbccbb', '  abcbbbbba', ' abbbbaaaabb', ' aaa      a', ' aba', ' aa'],
  ['    ab  abb', '  abbcabbbbc', ' abbcbbbbbbba', 'abbbbaabaaab', 'aabbaaaa  aa', ' aaaa  a', ' aaa', '  a'],
]
const digits = ['75557', '26227', '71747', '71717', '55711', '74717', '74757', '71111', '75757', '75717']
function number(g: Pen, n: number, x: number, y: number, c: string) {
  const text = String(n)
  x -= text.length === 2 ? 3 : 1
  for (const char of text) {
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 3; i++) if (+digits[+char][j] & (4 >> i)) rect(g, c, x + i, y + j, 1, 1)
    x += 4
  }
}
const cache = new Map<string, HTMLCanvasElement>()
function sprite(
  club: number,
  role: number,
  team: number,
  pose: Motion,
  frame: number,
  view: number,
  moving: boolean,
  sprinting: boolean,
) {
  const key = [club, role, team, pose, frame, view, +moving, +sprinting].join('/')
  const old = cache.get(key)
  if (old) return old
  const g = surface(52, 48)
  g.translate(26, 40)
  const index = (role + club * 3) % 7
  const [base, light, shade, short, trim, mark, sock] = role ? clubs[club].kit : keeperKits[team]
  const [dark, mid, lit] = skin[(role * 3 + club + 2) % skin.length]
  const [root, brown, shine] = hair[index]
  const boot = ['#fcffff', '#ff6846', '#ffec72', '#9dfaff'][index % 4]
  const box = (x: number, y: number, w: number, h: number, color: string) => rect(g, color, x, y, w, h)
  const stroke = (x: number, y: number, tx: number, ty: number, w: number, color: string) =>
    line(g, color, x, y, tx, ty, w)
  const wave = Math.sin((frame * Math.PI) / 4)
  const run = pose === 'run' && moving
  const slide = pose === 'slide',
    dive = pose === 'dive',
    cheer = pose === 'cheer',
    kick = pose === 'kick',
    skill = pose === 'skill',
    stun = pose === 'stun'
  const front = view === 1,
    back = view === -1
  const bob = run ? -Math.round(Math.abs(wave) * 2) : cheer ? -Math.round(Math.abs(wave) * 4) : 0
  const lean = stun ? -4 : slide ? -5 : kick ? -2 : sprinting && run ? 3 : run ? 1 : 0
  const top = -20 + bob + (slide ? 9 : stun ? 4 : skill ? 2 : 0)
  const hip = top + 9

  function leg(side: number) {
    const stride = run ? wave * side : 0
    let kneeX = (run ? side : side * 2) + Math.round(stride * 4),
      kneeY = hip + 4
    let footX = (run ? side : side * 3) + Math.round(stride * (sprinting ? 9 : 6)),
      footY = bob - (stride < 0 ? Math.round(-stride * 4) : 0)
    if (slide) {
      kneeX = side > 0 ? 6 : 2
      kneeY = side > 0 ? -3 : -5
      footX = side > 0 ? 13 : 7
      footY = 0
    }
    if (kick && side > 0) {
      kneeX = 6
      kneeY = -9
      footX = 10
      footY = -6 - Math.round(Math.abs(wave) * 5)
    }
    if (skill) {
      footX = side * 5
      kneeX = side * 5
      kneeY = -5
    }
    if (dive) {
      footX = side * 3
      footY = 1
    }
    stroke(side * 2 - 2, hip - 1, kneeX - 2, kneeY - 2, 3, side < 0 ? dark : mid)
    stroke(kneeX - 2, kneeY - 1, footX - 2, footY - 4, 3, side < 0 ? shade : sock)
    box(kneeX - 2, kneeY - 1, 3, 1, mark)
    box(footX - 2, footY - 2, 5, 2, ink)
    box(footX - 1, footY - 2, 4, 1, boot)
    box(footX + 2, footY - 1, 2, 1, boot)
    stroke(side * 2 - 2, hip - 2, kneeX - 2, kneeY - 4, 4, short)
    box(side * 2 - 2, hip, 1, 2, trim)
  }
  function arm(side: number) {
    const ax = lean + side * 5
    const swing = run ? -wave * side * (sprinting ? 6 : 4) : 0
    let ex = ax + side + Math.round(swing * 0.68),
      ey = top + 4
    let hand = ex + Math.round(swing * 0.65),
      hy = top + (run ? 4 - Math.round(swing * 0.5) : 7)
    if (kick || skill || stun) {
      ex = ax + side * 3
      hand = ex + side * 3
      ey = top + 2
      hy = top + 1
    }
    if (cheer || dive) {
      ex = ax + side * 3
      hand = ex + side
      ey = top - 4
      hy = top - 9
    }
    if (dive) {
      hand = ax + side
      hy = top - 12
    }
    if (slide) {
      ex = ax + side * 2
      ey = top + 5
      hand = ex + side * 2
      hy = top + 8
    }
    stroke(ax - 1, top + 1, ex - 1, ey, 3, dark)
    stroke(ex - 1, ey, hand - 1, hy, 3, side < 0 ? mid : lit)
    box(hand - 1, hy, 3, 3, role ? mid : '#fafaff')
    box(hand - 1, hy, 2, 1, role ? lit : '#60ebff')
    stroke(
      ax - 1,
      top + 1,
      Math.round((ax + ex) * 0.5) - 1,
      Math.round((top + ey) * 0.5),
      3,
      side < 0 ? shade : base,
    )
    box(ax - 1, top, 3, 1, light)
    box(ax - 1, top + 3, 3, 1, mark)
  }
  leg(-1)
  arm(-1)
  leg(1)
  box(-4, hip - 2, 9, 3, short)
  box(-4, hip - 2, 8, 1, trim)
  for (let j = 0; j < 9; j++) {
    const x = Math.round(lean * (1 - j / 9))
    box(x - 4, top + j, 9, 1, base)
    box(x - 4, top + j, 2, 1, shade)
    if (j < 2) box(x - 3, top + j, 7, 1, light)
    if (j === 7) box(x, top + j, 4, 1, shade)
    if (!back && role) {
      if (club === 0 && j > 1 && j < 7) box(x - 3 + (j % 3), top + j, 2, 1, mark)
      if (club === 1 && j > 0) box(x + 4 - j, top + j, 2, 1, mark)
      if (club === 2) box(x - 1, top + j, 3, 1, short)
      if (club === 3 && j === 4) box(x - 3, top + j, 7, 2, mark)
    }
  }
  box(lean - 2, top, 5, 2, mark)
  box(lean - 1, top, 3, 1, dark)
  if (back) number(g, numbers[role], lean, top + 2, mark)
  else {
    box(lean + 2, top + 2, 2, 2, mark)
    box(lean + 2, top + 2, 1, 1, light)
  }
  arm(1)
  const hx = lean + (front || back ? 0 : 1),
    hy = top - 10
  box(hx - 4, hy + 2, 10, 7, mid)
  box(hx - 3, hy + 6, 8, 4, mid)
  box(hx - 3, hy + 9, 7, 1, dark)
  box(hx - 4, hy + 3, 3, 5, dark)
  box(hx - 5, hy + 5, 2, 3, mid)
  box(hx + 1, hy + 3, 5, 3, lit)
  if (back) {
    box(hx - 4, hy + 2, 10, 6, root)
    box(hx - 3, hy + 6, 8, 3, root)
    box(hx - 3, hy + 4, 3, 2, brown)
  } else {
    box(hx + 3, hy + 5, 2, 2, ink)
    box(hx + 2, hy + 4, 3, 1, root)
    if (front) {
      box(hx - 2, hy + 5, 2, 2, ink)
      box(hx - 3, hy + 4, 3, 1, root)
    }
    box(hx + 2, hy + 8, 2, 1, dark)
    box(hx + 4, hy + 7, 2, 1, lit)
    if (index === 1 || index === 2) {
      box(hx - 2, hy + 8, 2, 2, root)
      box(hx, hy + 9, 5, 1, root)
    }
  }
  cuts[index].forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c !== ' ') box(x + hx - 6, y + hy - 2, 1, 1, c === 'a' ? root : c === 'b' ? brown : shine)
    }),
  )
  if (index === 1) {
    box(hx - 7, hy, 3, 3, root)
    box(hx - 8, hy - 1, 3, 2, brown)
  }
  if (index === 5) box(hx - 5, hy + 2, 10, 1, mark)
  // Bake the continuous one-pixel silhouette once per pose.
  const out = surface(52, 48)
  // Inverse-map the diving pose onto the same grid as the field sprites.
  if (dive) {
    const src = g.getImageData(0, 0, 52, 48),
      dst = g.createImageData(52, 48)
    for (let y = 0; y < 48; y++)
      for (let x = 0; x < 52; x++) {
        const sx = Math.round(26 + (x - 26) * 0.34 + (y - 29) * 0.94)
        const sy = Math.round(23 - (x - 26) * 0.94 + (y - 29) * 0.34)
        if (sx < 0 || sy < 0 || sx >= 52 || sy >= 48) continue
        const from = 4 * (sx + sy * 52)
        dst.data.set(src.data.subarray(from, from + 4), 4 * (x + y * 52))
      }
    g.putImageData(dst, 0, 0)
  }
  const image = g.getImageData(0, 0, 52, 48)
  for (let y = 0; y < 48; y++)
    for (let x = 0; x < 52; x++)
      if (image.data[(y * 52 + x) * 4 + 3] > 96) {
        rect(out, ink, x - 1, y, 3, 1)
        rect(out, ink, x, y - 1, 1, 3)
      }
  out.drawImage(g.canvas, 0, 0)
  cache.set(key, out.canvas)
  return out.canvas
}
export function actor(g: Pen, p: Player, x: number, y: number, club: number, time: number, scale = 1) {
  const speed = length(p.vx, p.vy)
  const frame = Math.floor((p.motion === 'run' ? p.stride : time * 1.6) * 8) % 8
  const spin = p.motion === 'skill' ? Math.round(p.anim * 13) % 4 : -1
  const view =
    spin >= 0
      ? spin === 1
        ? -1
        : spin === 3
          ? 1
          : 0
      : p.motion === 'cheer'
        ? 1
        : Math.abs(p.dir.y) > 0.49
          ? Math.sign(p.dir.y)
          : 0
  const flip = spin >= 0 ? spin === 2 : p.motion === 'dive' ? p.dir.y < 0 : p.dir.x < 0 && view !== -1
  const image = sprite(club, p.role, p.team, p.motion, frame, view, speed > 0.5, speed > 6.2)
  g.save()
  g.translate(Math.round(x), Math.round(y))
  g.scale(flip ? -scale : scale, scale)
  if (p.motion === 'run' && speed <= 0.5 && Math.sin(time * 3 + p.id) > 0.62) g.translate(0, -1)
  g.drawImage(image, -26, -40)
  g.restore()
}
export function football(g: Pen, x: number, y: number, roll: number) {
  oval(g, ink, x, y, 5, 5)
  oval(g, '#a1a0cf', x, y, 4, 4)
  oval(g, '#fffee9', x, y - 1, 4, 3)
  rect(g, ink, x - 1 + Math.cos(roll) * 1.5, y - 1 + Math.sin(roll) * 1.5, 3, 2)
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + roll * 0.4
    rect(g, ink, x - 1 + Math.cos(a) * 3.8, y - 1 + Math.sin(a) * 3.8, 2, 2)
  }
  rect(g, '#ffffff', x - 2, y - 3, 2, 1)
}
