const icons: Record<string, string> = {
  play: '<path fill="currentColor" stroke="none" d="M5 2v20l16-10Z"/>',
  teams: '<path d="m8 3-6 3 2 6 3-1v10h10V11l3 1 2-6-6-3c-1 4-7 4-8 0Z"/><path d="m7 16 10-7"/>',
  training: '<path d="M6 15 10 3h4l4 12M3 16h18l1 5H2zM9 8h6m-7 4h8"/>',
  settings:
    '<path d="M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
  controls: '<path d="M8 6h8q4 0 5 5l1 6q-1 5-6-1H8q-5 6-6 1l1-6q1-5 5-5ZM6 11h4m-2-2v4m7-1h.2M18 10h.2"/>',
  fullscreen: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q6 7 0 14"/>',
  muted: '<path d="M3 9h4l5-5v16l-5-5H3Zm13 0 6 6m0-6-6 6"/>',
  arrow: '<path d="m7 4 8 8-8 8m7-16 8 8-8 8"/>',
  left: '<path d="m15 4-8 8 8 8"/>',
  right: '<path d="m9 4 8 8-8 8"/>',
  back: '<path d="M20 12H4m8-8-8 8 8 8"/>',
  pause: '<path stroke-width="5" d="M7 3v18M17 3v18"/>',
  reset: '<path d="M4 10a8 8 0 1 1 2 8M4 4v7h7"/>',
}
export const icon = (name: string) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">' +
  icons[name] +
  '</svg>'
export const brand = '<div class="word"><img src="/crown.svg" alt=""><span>ROYAL<b>BALL</b></span></div>'
