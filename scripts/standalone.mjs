// Bundle the static production output for direct file:// play on a desktop.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { extname } from 'node:path'
const read = (path) => readFileSync('dist' + path, 'utf8')
const types = { '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png', '.svg': 'image/svg+xml' }
function embed(path) {
  const type = types[extname(path)]
  if (!type) throw new Error('Unknown asset ' + path)
  return 'data:' + type + ';base64,' + readFileSync('dist' + path).toString('base64')
}
let html = read('/index.html')
html = html.replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (_, path) => {
  const css = read(path).replace(/url\(["']?(\/[^)"']+)["']?\)/g, (_, asset) => 'url("' + embed(asset) + '")')
  return '<style>' + css + '</style>'
})
html = html.replace(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g, (_, path) => {
  const js = read(path).replaceAll('/crown.svg', embed('/crown.svg')).replaceAll('</script', '<\\/script')
  return '<script type="module">' + js + '</script>'
})
html = html.replaceAll('/crown.svg', embed('/crown.svg'))
const credits = read('/font-licenses.txt')
html = html.replace('</body>', () => '<template id="font-licenses">' + credits + '</template></body>')
if (
  !html.includes('<style>') ||
  !html.includes('data:image/png;') ||
  !html.includes('<script type="module">') ||
  html.includes('/assets/')
)
  throw new Error('Unexpected build format')
mkdirSync('release', { recursive: true })
writeFileSync('release/ROYALBALL.html', html)
console.log('Ready to open offline: release/ROYALBALL.html')
