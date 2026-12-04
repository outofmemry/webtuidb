// The phone clip. Playwright's video recorder crops narrow viewports in Brave, so this takes 2x screenshots in a loop
// and writes an ffmpeg concat list with each frame's real duration.   node scripts/record-phone.mjs <outdir>
import { createRequire } from 'module'
import fs from 'node:fs'
const require = createRequire(new URL('../../docs/tools/package.json', import.meta.url))
const { chromium } = require('playwright')
const b = await chromium.launch({ executablePath: '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser' })
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
const p = await ctx.newPage()
const out = process.argv[2]
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
await p.goto('http://127.0.0.1:7797/#token=devtoken'); await wait(1400)
fs.rmSync(`${out}/pf`, { recursive: true, force: true }); fs.mkdirSync(`${out}/pf`)
let on = true, n = 0; const times = []
const loop = (async () => { while (on) { const t = Date.now(); await p.screenshot({ path: `${out}/pf/${String(n).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 90 }); times.push(t); n++ } })()
await wait(700)
await p.tap('text=Shop (Postgres)'); await wait(1800)
await p.tap('text=Objects'); await wait(900)
await p.tap('[data-ctx=sidebar] >> text=customers >> nth=0'); await wait(2000)
await p.mouse.move(200, 500); await p.mouse.wheel(0, 360); await wait(1400)
await p.mouse.wheel(260, 0); await wait(1400)
await p.tap('text=Objects'); await wait(900)
await p.tap('[data-ctx=sidebar] >> text=orders >> nth=0'); await wait(2400)
on = false; await loop
let list = ''
for (let i = 0; i < n; i++) list += `file '${out}/pf/${String(i).padStart(4, '0')}.jpg'\nduration ${(((times[i + 1] ?? times[i] + 80) - times[i]) / 1000).toFixed(3)}\n`
fs.writeFileSync(`${out}/phone.txt`, list)
console.log('frames', n, 'secs', ((times[n - 1] - times[0]) / 1000).toFixed(1))
await b.close()
