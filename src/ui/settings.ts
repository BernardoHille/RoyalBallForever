import { clamp } from '../math'
import type { Level } from '../sim/model'
export type Settings = {
  home: number
  away: number
  level: Level
  music: number
  sound: number
  muted: boolean
  wide: boolean
  shake: boolean
}
const defaults: Settings = {
  home: 0,
  away: 1,
  level: 1,
  music: 50,
  sound: 80,
  muted: false,
  wide: false,
  shake: true,
}
export function readSettings(): Settings {
  try {
    const v = JSON.parse(localStorage.getItem('royalball.v1') || '{}')
    for (const [k, a] of Object.entries(defaults)) if (typeof v[k] !== typeof a) v[k] = a
    if (![0, 1, 2, 3].includes(v.home) || ![0, 1, 2, 3].includes(v.away) || v.home === v.away) {
      v.home = 0
      v.away = 1
    }
    if (![0, 1, 2].includes(v.level)) v.level = 1
    v.music = clamp(v.music, 0, 100)
    v.sound = clamp(v.sound, 0, 100)
    return v
  } catch {
    return { ...defaults }
  }
}
export function saveSettings(data: Settings) {
  try {
    localStorage.setItem('royalball.v1', JSON.stringify(data))
  } catch {
    /* Storage is optional in private browsing. */
  }
}
