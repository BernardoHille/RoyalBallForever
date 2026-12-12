import { clamp, length } from './math'
import type { Command } from './sim/model'

export type Nav =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'confirm'
  | 'back'
  | 'pause'
  | 'full'
  | 'mute'
  | 'reset'
  | 'cancel'
  | 'replay'
const keys: Record<string, string> = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyD: 'right',
  ArrowRight: 'right',
  Enter: 'confirm',
  Escape: 'back',
  Backspace: 'back',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
  KeyJ: 'pass',
  KeyK: 'through',
  KeyI: 'lob',
  KeyL: 'shoot',
  KeyQ: 'switch',
  KeyR: 'skill',
  KeyU: 'flick',
  KeyE: 'tackle',
  Space: 'pressure',
  KeyP: 'pause',
  KeyF: 'full',
  KeyM: 'mute',
  KeyT: 'reset',
  KeyC: 'replay',
}
const buttons = [
  'pass',
  'shoot',
  'lob',
  'through',
  'switch',
  'skill',
  'pressure',
  'sprint',
  'reset',
  'pause',
  '',
  '',
  'up',
  'down',
  'left',
  'right',
]
const navKeys: Record<string, Nav> = { pass: 'confirm', shoot: 'cancel', pressure: 'confirm' }
export function stick(x: number, y: number) {
  const r = length(x, y)
  const f = r > 0.18 ? clamp((r - 0.18) / 0.78, 0, 1) / r : 0
  return { x: x * f, y: y * f }
}
export class Input {
  keyboard = new Set<string>()
  pad = new Set<string>()
  pressed = new Set<string>()
  released = new Set<string>()
  device: 'pad' | 'keys' = 'keys'
  axis = { x: 0, y: 0 }
  rightStick = false
  trigger = 0
  queue: Nav[] = []
  navStick = ''
  blocked = false
  disconnected = false
  constructor(public unlock: () => void) {
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const action = keys[e.code]
      if (!action) return
      e.preventDefault()
      if (e.repeat) return
      this.device = 'keys'
      this.unlock()
      this.keyboard.add(action)
      this.edge(action)
    })
    window.addEventListener('keyup', (e) => {
      const action = keys[e.code]
      if (action) {
        this.keyboard.delete(action)
        this.released.add(action)
      }
    })
    window.addEventListener('blur', () => this.reset())
  }
  reset() {
    this.keyboard.clear()
    this.clear()
    this.resetPad()
  }
  resetPad() {
    this.pad.clear()
    this.axis = { x: 0, y: 0 }
    this.trigger = 0
    this.rightStick = false
    this.navStick = ''
  }
  edge(action: string) {
    this.pressed.add(action)
    if (navKeys[action]) this.queue.push(navKeys[action])
    else if (
      ['up', 'down', 'left', 'right', 'back', 'pause', 'confirm', 'full', 'mute', 'reset', 'replay'].includes(
        action,
      )
    )
      this.queue.push(action as Nav)
  }
  poll() {
    this.disconnected = false
    if (this.blocked) return
    let pads: Gamepad[] = []
    try {
      pads = Array.from(navigator.getGamepads?.() || []).filter((p): p is Gamepad => !!p && p.connected)
    } catch {
      // An embedding page can disable the Gamepad API through Permissions Policy.
      this.blocked = true
    }
    const controller =
      pads.find((p) => p.buttons.some((b) => b.pressed) || p.axes.some((v) => Math.abs(v) > 0.24)) || pads[0]
    if (!controller) {
      if (this.device === 'pad') {
        this.device = 'keys'
        this.disconnected = true
      }
      if (this.pad.size || this.axis.x || this.axis.y || this.trigger || this.rightStick || this.navStick)
        this.resetPad()
      return
    }
    const next = new Set<string>()
    controller.buttons.forEach((b, i) => {
      const action = buttons[i]
      if (action && b.pressed) {
        next.add(action)
        if (!this.pad.has(action)) {
          this.device = 'pad'
          this.unlock()
          this.edge(action)
          if (action === 'lob') this.pressed.add('tackle')
          if (action === 'through') this.queue.push('replay')
        }
      }
    })
    for (const prev of this.pad) if (!next.has(prev)) this.released.add(prev)
    this.pad = next
    this.axis = stick(controller.axes[0] || 0, controller.axes[1] || 0)
    this.trigger = controller.buttons[7]?.value || 0
    const right = length(controller.axes[2] || 0, controller.axes[3] || 0)
    if (right > 0.72 && !this.rightStick) {
      this.rightStick = true
      this.pressed.add('flick')
      this.device = 'pad'
    } else if (right < 0.3) this.rightStick = false
    const { x, y } = this.axis
    if (length(x, y) > 0.12 || this.trigger > 0.2) this.device = 'pad'
    const nav = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up'
    if (length(x, y) > 0.55 && nav !== this.navStick) {
      this.queue.push(nav)
      this.navStick = nav
    }
    if (length(x, y) < 0.28) this.navStick = ''
  }
  read(): Command {
    const down = (k: string) => this.keyboard.has(k) || this.pad.has(k)
    let x = Number(down('right')) - Number(down('left')),
      y = Number(down('down')) - Number(down('up'))
    const mag = length(x, y)
    if (!mag) {
      x = this.axis.x
      y = this.axis.y
    } else {
      x /= mag
      y /= mag
    }
    const hit = (k: string) => this.pressed.has(k)
    return {
      x,
      y,
      sprint: this.keyboard.has('sprint') ? 1 : this.trigger,
      pass: hit('pass'),
      through: hit('through'),
      lob: hit('lob'),
      skill: hit('skill'),
      flick: hit('flick'),
      switch: hit('switch'),
      tackle: hit('tackle'),
      pressure: down('pressure'),
      shoot: down('shoot'),
      release: this.released.has('shoot'),
    }
  }
  clear() {
    this.queue.length = 0
    this.pressed.clear()
    this.released.clear()
  }
}
