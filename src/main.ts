import './ui/menu.css'
import './ui/hud.css'
import { Replay } from './art/replay'
import { Arena } from './art/arena'
import { Input, type Nav } from './input'
import { Match } from './sim/match'
import { DT, idle, type Level } from './sim/model'
import { coach } from './sim/tactics'
import { clamp } from './math'
import { labels, menu, teamArt, type Screen } from './ui/menu'
import { readSettings, saveSettings } from './ui/settings'
import { Sound } from './audio'
import { HUD } from './ui/hud'

const root = document.querySelector<HTMLElement>('#ui')!
const canvas = document.querySelector<HTMLCanvasElement>('#arena')!
const settings = readSettings()
let screen: Screen = 'home',
  cursor = 0,
  previous: Screen = 'home'
let match: Match | undefined, arena: Arena | undefined, hud: HUD | undefined
let replay = new Replay()
let lastPad = false
const sound = new Sound(settings)
const input = new Input(() => sound.unlock())
window.addEventListener('pointerdown', () => sound.unlock())
const pad = () => input.device === 'pad'
const ids = () => [settings.home, settings.away]

function highlight(index: number) {
  const len = labels[screen].length
  cursor = (index + len) % len
  for (const b of root.querySelectorAll<HTMLElement>('[data-i]')) {
    const selected = Number(b.dataset.i) === cursor
    b.classList.toggle('selected', selected)
    b.setAttribute('aria-current', String(selected))
  }
}
function render(fresh = false) {
  lastPad = pad()
  if (screen === 'playing') {
    hud = new HUD(root, ids())
    hud.draw(match!, pad(), idle)
    return
  }
  root.innerHTML = menu(screen, settings, pad(), match, !!replay.clip.length)
  if (!fresh) root.querySelector('.enter')?.classList.remove('enter')
  highlight(cursor)
  if (screen === 'teams') teamArt(settings, performance.now() / 1000)
}
function show(next: Screen, index = 0) {
  if (next === 'settings' || next === 'controls') previous = screen
  if (next === 'home' || next === 'teams') {
    match = undefined
    hud = undefined
    canvas.hidden = true
  }
  if (arena) replay.stop(arena)
  screen = next
  sound.mix(screen === 'playing')
  cursor = index
  input.clear()
  render(true)
}
function apply() {
  saveSettings(settings)
  sound.mix(screen === 'playing')
  if (match) match.level = settings.level
  if (arena) {
    arena.width = settings.wide ? 0.877 : 1
    arena.reduced = !settings.shake
  }
}
function start(training = false, drill = false) {
  replay = new Replay()
  match = new Match(settings.level, training, false, Date.now())
  match.coach = coach
  if (drill) match.spot()
  if (!arena) arena = new Arena(canvas.getContext('2d', { alpha: false })!, ids())
  arena.teams = ids()
  arena.sparks = []
  arena.trail = []
  arena.shock = arena.net = 0
  apply()
  canvas.hidden = false
  arena.update(match)
  arena.draw(match)
  show('playing')
}
function back() {
  if (screen === 'pause') show('playing')
  else if (screen === 'settings' || screen === 'controls') {
    const index = screen === 'settings' ? 3 : 4
    show(previous, previous === 'pause' ? index - 1 : index)
  } else if (screen === 'teams') show('home', 1)
  else if (screen === 'practice') show('home', 2)
  else if (screen === 'result') show('home')
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    /* Some embeds disable fullscreen. */
  }
}
function change(d: number) {
  const s = settings
  if (screen === 'teams') {
    if (cursor < 2) {
      const key = cursor === 0 ? 'home' : 'away'
      const other = cursor === 0 ? 'away' : 'home'
      do {
        s[key] = (s[key] + 4 + d) % 4
      } while (s[key] === s[other])
    } else if (cursor === 2) s.level = ((s.level + 3 + d) % 3) as Level
    else return
  } else if (screen === 'settings') {
    switch (cursor) {
      case 0:
        s.level = ((s.level + 3 + d) % 3) as Level
        break
      case 1:
        s.music = clamp(s.music + d * 10, 0, 100)
        s.muted = false
        break
      case 2:
        s.sound = clamp(s.sound + d * 10, 0, 100)
        s.muted = false
        break
      case 3:
        s.wide = !s.wide
        break
      case 4:
        s.shake = !s.shake
        break
      case 5:
        void fullscreen()
        return
    }
  } else return
  apply()
  render()
}
function confirm() {
  switch (screen) {
    case 'home':
      if (cursor === 0) start()
      else show((['home', 'teams', 'practice', 'settings', 'controls'] as const)[cursor])
      break
    case 'teams':
      if (cursor === 3) start()
      else highlight(cursor + 1)
      break
    case 'practice':
      start(true, cursor === 0)
      break
    case 'controls':
      back()
      break
    case 'settings':
      change(1)
      break
    case 'pause':
      if (cursor === 1) start(match?.training, match?.drill)
      else show((['playing', 'playing', 'settings', 'controls', 'home'] as const)[cursor])
      break
    case 'result':
      if (cursor === 0) start(match?.training, match?.drill)
      else show(cursor === 1 ? 'teams' : 'home')
      break
  }
}
function finishReplay() {
  if (!arena || !match) return
  replay.stop(arena)
  sound.mix(screen === 'playing')
  arena.draw(match)
  render()
}
function navigate(action: Nav) {
  if (arena && replay.playing) {
    if (['back', 'confirm', 'pause', 'cancel', 'replay'].includes(action)) finishReplay()
    return
  }
  if (
    action === 'replay' &&
    arena &&
    match &&
    (screen === 'result' ||
      screen === 'pause' ||
      (screen === 'playing' && match.phase === 'goal' && (!match.drill || match.outcome === 'Goal')))
  ) {
    if (replay.start(arena)) {
      sound.mix(true)
      root.innerHTML = `<div class="replay"><strong>▶ REPLAY</strong><button data-action="back">${pad() ? '✕' : 'Enter'}   Return</button></div>`
    }
    return
  }
  if (action === 'full') {
    void fullscreen()
    return
  }
  if (action === 'mute') {
    settings.muted = !settings.muted
    apply()
    if (screen !== 'playing') render()
    return
  }
  if (screen === 'playing' && match) {
    if (action === 'back' || action === 'pause') {
      show('pause')
      return
    }
    if (action === 'reset' && match.training && !match.drill) match.setup('Kickoff', 0, 0, 0)
    if (
      action === 'confirm' &&
      (match.phase === 'intro' || match.phase === 'interval' || (match.phase === 'goal' && match.wait < 2))
    )
      match.resume()
    return
  }
  sound.ui(action === 'confirm')
  switch (action) {
    case 'up':
      highlight(cursor - 1)
      break
    case 'down':
      highlight(cursor + 1)
      break
    case 'left':
      change(-1)
      break
    case 'right':
      change(1)
      break
    case 'back':
    case 'cancel':
      back()
      break
    case 'pause':
      if (screen === 'pause') back()
      break
    case 'confirm':
      confirm()
      break
  }
}

root.addEventListener('pointermove', (e) => {
  const btn = (e.target as Element).closest<HTMLElement>('[data-i]')
  if (btn && Number(btn.dataset.i) !== cursor) {
    highlight(Number(btn.dataset.i))
    sound.ui()
  }
})
root.addEventListener('click', (e) => {
  const el = e.target as Element
  sound.ui(true)
  const action = el.closest<HTMLElement>('[data-action]')?.dataset.action
  if (action) {
    navigate(action as Nav)
    return
  }
  const target = el.closest<HTMLElement>('[data-i]')
  if (!target) return
  highlight(Number(target.dataset.i))
  const direction = el.closest<HTMLElement>('[data-d]')?.dataset.d
  if (direction) change(Number(direction))
  else if (screen === 'teams' && cursor < 3) change(1)
  else confirm()
})
window.addEventListener('blur', () => {
  if (screen === 'playing') show('pause')
})
document.addEventListener('fullscreenchange', () => {
  if (screen === 'settings') render()
})

let last = performance.now(),
  acc = 0
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000)
  last = now
  input.poll()
  if (input.disconnected && screen === 'playing') show('pause')
  if (!replay.playing && lastPad !== pad() && screen !== 'playing') render()
  for (const action of input.queue.splice(0)) navigate(action)
  if (replay.playing && arena) {
    input.clear()
    if (!replay.draw(arena, dt, (e) => sound.play(e))) finishReplay()
  } else if (screen === 'playing' && match && arena && hud) {
    acc += dt
    const command = input.read()
    let first = true
    while (acc >= DT) {
      acc -= DT
      match.step(first ? command : input.read())
      replay.record(match)
      input.clear()
      first = false
      for (const event of match.events) {
        arena.effect(event)
        sound.play(event)
      }
      arena.update(match)
    }
    arena.draw(match)
    hud.draw(match, pad(), command)
    if (match.phase === 'end') show('result')
  } else {
    if (screen === 'teams') teamArt(settings, now / 1000)
    acc = 0
    input.clear()
  }
  requestAnimationFrame(frame)
}
// Load the advertising board face even on a direct start from the title screen.
void document.fonts.load('900 14px "Barlow Condensed"')
show('home')
requestAnimationFrame(frame)
