import { clubs, levels } from '../clubs'
import { crest } from '../art/marks'
import { actor, football } from '../art/actors'
import { player } from '../sim/model'
import type { Match } from '../sim/match'
import { icon, brand } from './icons'
import type { Settings } from './settings'

export const labels = {
  home: ['Play Match', 'Team Selection', 'Training', 'Settings', 'Controls'],
  teams: ['Your club', 'Opponent', 'Difficulty', 'Kick off'],
  practice: ['Finishing', 'Scrimmage'],
  settings: ['Difficulty', 'Music', 'Sound effects', 'Camera', 'Impact shake', 'Fullscreen'],
  controls: ['Back'],
  pause: ['Resume', 'Restart', 'Settings', 'Controls', 'Main Menu'],
  result: ['Rematch', 'Team Selection', 'Main Menu'],
  playing: [],
}
export type Screen = keyof typeof labels
const rows = [
  ['Movement', 'WASD / Arrows', 'Left stick'],
  ['Sprint', 'Shift', 'R2'],
  ['Short pass', 'J', '✕'],
  ['Through ball', 'K', '△'],
  ['Lob / cross', 'I', '□'],
  ['Charge shot', 'Hold L', 'Hold ○'],
  ['Body feint', 'R', 'R1'],
  ['Rainbow flick', 'U', 'Right stick'],
  ['Goal replay', 'C', '△'],
  ['Switch player', 'Q', 'L1'],
  ['Slide tackle', 'E', '□'],
  ['Pressure', 'Space', 'L2'],
  ['Pause', 'Esc / P', 'Options'],
  ['Reset practice', 'T', 'Share'],
]
const controls =
  () => `<section class="controls">${rows.map(([a, b, c]) => `<div><span>${a}</span><kbd>${b}</kbd><b>${c}</b></div>`).join('')}</section>
<p class="tip">Aim passes with movement. Shoot with ↑ or ↓ to pick a corner. Release before red for a lower shot.</p>`
function arrows(value: string) {
  return `<span class="adjust"><i data-d="-1">${icon('left')}</i>${value}<i data-d="1">${icon('right')}</i></span>`
}
function side(id: number, i: number) {
  const c = clubs[id]
  return `<button data-i="${i}" class="side" style="--club:${c.kit[0]};--low:${c.kit[2]}">
 <span class="tag">${i ? 'CPU  /  AWAY' : 'P1  /  HOME'}</span>
 <span class="bigcrest">${crest(id)}</span>
 <canvas width="110" height="52" id="side${i}"></canvas>
 <span class="clubname">${arrows(c.name)}</span>
 <span class="district">${c.district}  ·  ${c.motto}</span>
 </button>`
}
function teams(s: Settings) {
  return `<section class="sides">${side(s.home, 0)}<strong class="vs">VS</strong>${side(s.away, 1)}</section>
 <div class="matchopts"><button data-i="2" class="level">${arrows(levels[s.level])}</button>
 <button data-i="3" class="primary">Kick off ${icon('arrow')}</button></div>`
}
function stat(label: string, a: number | string, b: number | string) {
  return `<div class="stat"><strong>${a}</strong>${label}<strong>${b}</strong></div>`
}
function results(m: Match, s: Settings) {
  const [a, b] = m.tally
  const poss = Math.round((100 * a.poss) / (a.poss + b.poss || 1))
  return `<section class="stats">${m.phase === 'end' && !m.drill ? '<div class="fulltime">' + (m.half === 3 ? 'Golden goal' : 'Full time') + '</div>' : ''}
 <div class="scoreline">${crest(s.home)}${clubs[s.home].code} <b>${m.score[0]} ${m.drill ? '/' : '–'} ${m.drill ? 5 : m.score[1]}</b> ${clubs[s.away].code}${crest(s.away)}</div>
 ${
   m.drill
     ? `<div class="perfect">${m.score[0] === 5 ? 'Perfect five!' : m.score[0] >= 3 ? 'Clinical finish' : 'Pick a corner and release'}</div>`
     : stat('Shots', a.shots, b.shots) +
       stat('Saves', a.saves, b.saves) +
       stat('Passes completed', a.complete, b.complete) +
       stat('Tackles', a.tackles, b.tackles) +
       stat('Possession', poss + '%', 100 - poss + '%')
 }
 </section>`
}
function item(label: string, index: number, ico = '', tail = '') {
  return `<button class="item" data-i="${index}">${ico ? icon(ico) : ''}<span>${label}</span>${tail || icon('arrow')}</button>`
}
export function navHints(pad: boolean, screen: Screen, muted: boolean) {
  const back = screen !== 'home' && screen !== 'result'
  return `<div class="hints"><div>
 <span><kbd>${pad ? 'D-pad' : '↑ ↓'}</kbd> Navigate</span>
 <span><kbd>${pad ? '✕' : 'Enter'}</kbd> Select</span>
 ${back ? `<button data-action="back"><kbd>${pad ? '○' : 'Esc'}</kbd> Back</button>` : ''}
 </div><div>
 <button data-action="mute" aria-label="Toggle audio">${icon(muted ? 'muted' : 'sound')} ${muted ? 'Muted' : 'Audio'}</button>
 <button data-action="full">${icon('fullscreen')} Fullscreen</button></div></div>`
}
export function menu(screen: Screen, s: Settings, pad: boolean, m?: Match, canReplay = false) {
  const footer =
    navHints(pad, screen, s.muted) +
    (canReplay && (screen === 'pause' || screen === 'result')
      ? `<button class="watch" data-action="replay"><kbd>${pad ? '△' : 'C'}</kbd> Replay last goal</button>`
      : '')
  if (screen === 'home') {
    const symbols = ['play', 'teams', 'training', 'settings', 'controls']
    return `<div class="splash"></div><div class="motes">${Array.from({ length: 27 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:-${i * 0.71}s;animation-duration:${4 + (i % 5)}s"></i>`).join('')}</div>
 <div class="home enter">${brand}<div class="choices">${labels.home.map((l, i) => item(l, i, symbols[i])).join('')}</div></div>${footer}`
  }
  const header = {
    teams: 'Team selection',
    practice: 'Training',
    settings: 'Settings',
    controls: 'Controls',
    pause: 'Paused',
    playing: '',
    result: m?.drill ? 'Finishing' : m?.score[0]! > m?.score[1]! ? 'Victory' : 'Defeat',
  }[screen]
  let body = ''
  if (screen === 'teams') body = teams(s)
  if (screen === 'settings') {
    const meter = (v: number) => `<span class="meter"><i style="width:${v}%"></i></span>${v}%`
    const options = [
      levels[s.level],
      meter(s.music),
      meter(s.sound),
      s.wide ? 'Wide' : 'Broadcast',
      s.shake ? 'On' : 'Off',
      document.fullscreenElement ? 'Exit' : 'Enter',
    ]
    body = `<section class="options">${labels.settings.map((l, i) => item(l, i, '', arrows(options[i]))).join('')}</section>`
  }
  if (screen === 'controls') body = controls()
  if (screen === 'practice')
    body = `<div class="drills">${item('Finishing', 0, 'training')}<p>Five shots against the keeper. Pick your corner and time the release.</p>${item('Scrimmage', 1, 'teams')}<p>Play 7v7 without a clock. Reset to midfield whenever you like.</p></div>`
  if ((screen === 'pause' || screen === 'result') && m) {
    body = `<div class="post">${results(m, s)}<div class="choices">${labels[screen].map((l, i) => item(l, i)).join('')}</div></div>`
  }
  return `<div class="veil ${m ? 'pitchbg' : ''}"></div><div class="section page-${screen} enter">
 <div class="heading"><h1>${header}</h1>${brand}</div>${body}</div>${footer}`
}

export function teamArt(s: Settings, t: number) {
  for (const i of [0, 1]) {
    const canvas = document.querySelector<HTMLCanvasElement>('#side' + i)
    if (!canvas) continue
    const g = canvas.getContext('2d')!
    g.imageSmoothingEnabled = false
    g.clearRect(0, 0, 110, 52)
    const p = player(i ? 13 : 6)
    p.dir = { x: i ? -1 : 1, y: 0 }
    const x = i ? 40 : 70
    g.fillStyle = '#130f36aa'
    g.fillRect(x - 16, 43, 32, 3)
    actor(g, p, x, 44, i ? s.away : s.home, t, 1.25)
    football(g, x + (i ? -15 : 15), 40, 0)
  }
}
