import { clubs } from '../clubs'

const emblems = [
  // The lightning sun
  '<path fill="#221533" d="M32 3 58 13 54 43 32 61 10 43 6 13Z"/><path d="M13 17 32 10 51 17 49 36 32 50 15 36Z" stroke="#ffcd24" stroke-width="2" fill="none"/><path d="m34 12-17 22h12l-5 17 23-27H35l6-12Z" fill="#ffcd24"/><path d="m32 25-8 6h10l-5 10 11-13H30Z" fill="#fff877"/>',
  // The night rose
  '<circle cx="32" cy="32" r="29" fill="#280f36"/><circle cx="32" cy="32" r="25" stroke="#ff2e70" stroke-width="3" fill="none"/>' +
    Array.from(
      { length: 5 },
      (_, i) =>
        '<path transform="rotate(' +
        i * 72 +
        ' 32 32)" fill="#ff3470" stroke="#270d32" stroke-width="2" d="M32 36 20 23 24 14 32 10 40 14 44 23Z"/>',
    ).join('') +
    '<path d="m32 21 11 8-4 12H25l-4-12Z" fill="#fff3ec"/><path d="m32 26 6 4-2 7h-8l-2-7Z" fill="#bc1444"/>',
  // The breaking wave
  '<path d="M5 6h54v25L48 51 32 61 16 51 5 31Z" fill="#13215b"/><path d="M10 11h44v20L44 48 32 55 20 48 10 31Z" fill="#1ebcff"/><path d="M11 34Q23 6 44 21L49 31Q35 23 31 32T48 36L42 46 32 52 21 46Z" fill="#10215b"/><path d="M14 30Q30 4 49 24 27 14 27 33L18 38Z" fill="#fff"/><path d="M18 40Q29 35 35 40T51 35Q44 48 32 43T18 40" fill="#1eefff"/>',
  // The railway shield
  '<path d="M32 3 60 18 55 44 32 61 9 44 4 18Z" fill="#faefe1"/><path d="m32 8 22 13-4 20-18 14-18-14-4-20Z" fill="#b82131"/><path d="M16 20h33l-5 7H30v4h12l-5 7h-7v10l-8-8V27Z" fill="#fff"/><path d="M20 15h24l4 3H16Z" fill="#271534"/>',
]
export function crest(id: number) {
  return (
    '<svg class="crest" aria-hidden="true" viewBox="0 0 64 64" fill="' +
    clubs[id].kit[0] +
    '"><path d="M32 0 63 13 59 45 32 64 5 45 1 13Z"/>' +
    emblems[id] +
    '</svg>'
  )
}
