import { clubs, numbers } from '../clubs'
import { crest } from '../art/marks'
import { roles, HALF, type Command } from '../sim/model'
import type { Match } from '../sim/match'
import { icon } from './icons'

export function time(seconds: number) {
  const two = (n: number) => String(Math.floor(n)).padStart(2, '0')
  return two(seconds / 60) + ':' + two(seconds % 60)
}
function guideText(m: Match, pad: boolean, c: Command) {
  if (m.phase === 'goal' && (!m.drill || m.outcome === 'Goal')) return pad ? '△   Replay' : 'C   Replay'
  if (m.charge > 0.89) return 'Too much power!'
  if (m.owner && m.owner.id === m.human && m.protectedKeeper(m.owner))
    return pad ? '✕  Pass    □  Clear' : 'J  Pass    I  Clear'
  if (c.shoot && m.charge) return pad ? '↑ ↓  Aim    Release ○' : '↑ ↓  Aim    Release L'
  if (m.drill) return pad ? '↑ ↓  Aim     Hold ○  Shoot' : '↑ ↓  Aim     Hold L  Shoot'
  if (m.phase === 'restart' && m.serving === 0 && m.restart === 'Corner')
    return pad ? '□  Cross     ✕  Short' : 'I  Cross     J  Short'
  if (m.half === 1 && m.elapsed < 12) {
    if (m.possession === 1)
      return pad ? 'L2  Press    □  Slide    L1  Switch' : 'Space  Press    E  Slide    Q  Switch'
    return pad ? '✕  Pass    Hold ○  Shoot    R2  Sprint' : 'J  Pass    Hold L  Shoot    Shift  Sprint'
  }
  if (m.training) return pad ? 'Share  Reset' : 'T  Reset'
  return ''
}

export class HUD {
  last = ''
  constructor(
    public root: HTMLElement,
    public ids: number[],
  ) {
    const [a, b] = ids
    root.innerHTML = `<div class="hud">
 <div class="bug"><div style="border-color:${clubs[a].kit[0]}">${crest(a)} ${clubs[a].code}</div>
 <b id="score"></b><div style="border-color:${clubs[b].kit[0]}">${clubs[b].code} ${crest(b)}</div>
 <span id="clock"></span></div>
 <button id="pause" data-action="pause" aria-label="Pause">${icon('pause')}</button>
 <div class="lower" style="--club:${clubs[a].kit[0]}">${crest(a)}<div><strong id="name"></strong><div class="bar"><i id="gas"></i></div></div><span id="role"></span></div>
 <canvas id="map" width="204" height="120"></canvas>
 <div id="guide"></div><div id="call"></div></div>`
  }
  get(id: string) {
    return this.root.querySelector<HTMLElement>('#' + id)!
  }
  draw(m: Match, pad: boolean, c: Command) {
    const p = m.players[m.active],
      a = clubs[this.ids[0]]
    const score = m.drill ? m.score[0] + ' / 5' : m.score.join(' – ')
    const clock = m.training
      ? m.drill
        ? 'SHOT ' + Math.min(5, m.attempts + (m.phase === 'goal' ? 0 : 1))
        : 'TRAINING'
      : m.half === 3
        ? 'GOLDEN GOAL'
        : m.half + 'H  ' + time(Math.ceil(Math.max(0, HALF - m.elapsed)))
    const name = numbers[p.role] + '  ' + a.players[p.role]
    for (const [k, v] of [
      ['score', score],
      ['clock', clock],
      ['name', name],
      ['role', roles[p.role]],
    ]) {
      const node = this.get(k)
      if (node.textContent !== v) node.textContent = v
    }
    const gas = this.get('gas')
    gas.style.width = (m.charge || p.stamina) * 100 + '%'
    gas.style.background =
      m.charge > 0.89 ? '#ff384f' : m.charge ? '#ffcc26' : p.stamina < 0.2 ? '#fc526e' : '#72ffc4'
    const map = this.get('map') as HTMLCanvasElement
    map.hidden = m.drill
    if (!m.drill) {
      const g = map.getContext('2d')!
      g.clearRect(0, 0, 204, 120)
      g.strokeStyle = '#d6fff9ab'
      g.lineWidth = 1.4
      g.strokeRect(3, 3, 198, 114)
      g.strokeRect(3, 33, 31, 54)
      g.strokeRect(170, 33, 31, 54)
      g.beginPath()
      g.arc(102, 60, 16, 0, Math.PI * 2)
      g.moveTo(102, 3)
      g.lineTo(102, 117)
      g.stroke()
      for (const q of m.players) {
        const x = 102 + q.x * 2.85,
          y = 60 + q.y * 2.8
        g.fillStyle = clubs[this.ids[q.team]].kit[0]
        g.strokeStyle = q === p ? 'white' : '#161532'
        g.lineWidth = q === p ? 2 : 1
        g.beginPath()
        g.arc(x, y, q === p ? 5 : 4, 0, Math.PI * 2)
        g.fill()
        g.stroke()
      }
      g.fillStyle = 'white'
      g.fillRect(99 + m.b.x * 2.85, 57 + m.b.y * 2.8, 6, 6)
      map.style.opacity = m.b.y > 16 && Math.abs(m.b.x) < 7 ? '.54' : '.87'
    }
    const guide = this.get('guide')
    const hint = guideText(m, pad, c)
    if (guide.textContent !== hint) guide.textContent = hint
    const call = this.get('call')
    const key = [m.phase, m.half, m.restart, m.serving, pad].join('/')
    if (key === this.last) return
    this.last = key
    const [home, away] = this.ids
    const versus = `<div class="versus">${crest(home)}${clubs[home].name}<b>${m.phase === 'intro' ? 'VS' : score}</b>${clubs[away].name}${crest(away)}</div>`
    const skip = `<small>${pad ? '✕' : 'Enter'}   Continue</small>`
    const direction = m.dir(0) > 0 ? 'Attack right  →' : '←  Attack left'
    call.className = m.phase
    if (m.phase === 'intro')
      call.innerHTML = `<div class="introcard"><em>Vila Luz   /   São Paulo</em>${versus}${skip}</div>`
    else if (m.phase === 'restart')
      call.innerHTML = `<div class="restartlabel">${m.drill ? 'Finishing' : m.restart} <span>${m.drill ? 'Aim ↑ ↓' : m.serving ? 'CPU  /  ' + direction : direction}</span></div>`
    else if (m.phase === 'goal') {
      const id = this.ids[m.scored],
        who = m.players[m.scorer]
      const goal = !m.drill || m.outcome === 'Goal'
      call.innerHTML = `<div class="goalcard"><strong>${goal ? 'GOAL!' : m.outcome}</strong>
  <span>${goal ? crest(id) + clubs[id].name + '  /  ' + (who.team === m.scored ? clubs[id].players[who.role] : 'Own goal') : m.attempts === 5 ? 'Full time' : 'Next shot'}</span></div>`
    } else if (m.phase === 'interval')
      call.innerHTML = `<div class="introcard"><em>${m.half === 2 ? 'Golden goal   /   Next goal wins' : 'Half-time   /   Change ends'}</em>${versus}${skip}</div>`
    else call.innerHTML = ''
  }
}
