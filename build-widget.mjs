// Regenerates widget.json from index.html.
// Run by .github/workflows/widget.yml on every push, or by hand: node build-widget.mjs
import fs from 'node:fs'

const html = fs.readFileSync('index.html', 'utf8')

function grab(name) {
  const i = html.indexOf('const ' + name + '=')
  if (i < 0) throw new Error('missing ' + name)
  const s = html.indexOf('=', i) + 1
  let depth = 0, j = s, q = null
  for (; j < html.length; j++) {
    const c = html[j]
    if (q) { if (c === '\\') { j++; continue } if (c === q) q = null; continue }
    if (c === '"' || c === "'") { q = c; continue }
    if (c === '{' || c === '[') depth++
    else if (c === '}' || c === ']') { depth--; if (depth === 0) { j++; break } }
  }
  return new Function('return ' + html.slice(s, j))()
}

const SCHEDULE = grab('SCHEDULE')
const ARRIVALS = grab('ARRIVALS')
const NAMES = grab('NAMES')
const VER = grab('VER')
const VERD = grab('VERD')

// period label for a day: the most recent label key that starts on or before it
const keys = []
for (const [m, v] of Object.entries(VER)) keys.push([m + '-01', v])
for (const [d, v] of Object.entries(VERD)) keys.push([d, v])
keys.sort((a, b) => (a[0] < b[0] ? -1 : 1))
const label = day => {
  let out = ''
  for (const [start, v] of keys) { if (start <= day) out = v; else break }
  return out
}

const dates = [...new Set([...Object.keys(SCHEDULE), ...Object.keys(ARRIVALS)])].sort()
const days = {}
for (const d of dates) {
  days[d] = { v: label(d), dep: SCHEDULE[d] || [], arr: ARRIVALS[d] || [] }
}

const version = fs.existsSync('version.txt') ? fs.readFileSync('version.txt', 'utf8').trim() : ''
const out = {
  updated: new Date().toISOString().replace(/\.\d+Z$/, 'Z'),
  version,
  site: 'https://mohab-eg.github.io/nileair/',
  times: 'UTC',
  names: NAMES,
  days,
}
fs.writeFileSync('widget.json', JSON.stringify(out) + '\n')
console.log('widget.json: ' + dates.length + ' days, ' + JSON.stringify(out).length + ' bytes')
