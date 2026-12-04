// Records the landing page's clips of the real web UI against the docs demo server. Run through scripts/record.sh.
//   node scripts/record-web.mjs <outdir> [clip]
import { createRequire } from 'module'
import fs from 'node:fs'
const require = createRequire(new URL('../../docs/tools/package.json', import.meta.url))
const { chromium } = require('playwright')
const [out, only] = process.argv.slice(2)
const BASE = 'http://127.0.0.1:7797/#token=devtoken'
const b = await chromium.launch({ executablePath: '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser' })
const W = 1440, H = 900
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const keys = async (p, list, gap = 170) => { for (const k of list) { await p.keyboard.press(k); await wait(gap) } }
const type = (p, s, delay = 55) => p.keyboard.type(s, { delay })
const openTable = async (p, conn, table) => {
  await p.click(`text=${conn}`)
  await p.waitForSelector(`[data-ctx=sidebar] >> text=${table}`)
  await p.click(`[data-ctx=sidebar] >> text=${table} >> nth=0`)
  await wait(1500)
}

const CLIPS = {
  async browse(p) {
    await openTable(p, 'Shop (Postgres)', 'customers')
    await p.click('[role=gridcell] >> nth=2'); await wait(300)
    return async () => {
      await wait(500)
      await keys(p, Array(6).fill('ArrowDown'))
      await keys(p, Array(3).fill('ArrowRight'))
      await wait(400)
      await keys(p, ['Control+d', 'p'], 400); await type(p, 'orders', 90); await wait(500); await p.keyboard.press('Enter')
      await wait(1600)
      await p.click("[role=gridcell]:text-is('paid') >> nth=0"); await wait(500)
      await keys(p, ['Control+d', 'x'], 300)
      await wait(2200)
    }
  },
  async edit(p) {
    await openTable(p, 'Shop (Postgres)', 'customers')
    await p.click('[role=gridcell] >> nth=2'); await wait(300)
    return async () => {
      await wait(500)
      await p.dblclick('[role=row] >> nth=2 >> [role=gridcell] >> nth=2'); await wait(500)
      await p.keyboard.press('Meta+a'); await type(p, 'Chen Okafor-Lee', 70); await wait(300); await p.keyboard.press('Control+Enter'); await wait(700)
      await p.dblclick('[role=row] >> nth=3 >> [role=gridcell] >> nth=4'); await wait(500)
      await p.keyboard.press('Meta+a'); await type(p, 'Leeds', 80); await wait(300); await p.keyboard.press('Control+Enter'); await wait(700)
      await p.click('[role=row] >> nth=5 >> [role=gridcell] >> nth=1'); await wait(300)
      await keys(p, ['Control+d', 'Delete'], 300); await wait(700)
      await keys(p, ['Control+d', 'Shift+P'], 300)
      await wait(3200)
    }
  },
  async query(p) {
    await p.click('text=Shop (Postgres)')
    await p.waitForSelector('[data-ctx=sidebar] >> text=orders')
    await p.click("role=button[name='New query']"); await wait(800)
    await p.click('.cm-content'); await wait(200)
    return async () => {
      await wait(400)
      await type(p, 'select status, count(*) as orders, sum(total) as revenue\nfrom orders\ngroup by status\norder by revenue desc;', 38)
      await wait(400)
      await keys(p, ['Control+d', 'Enter'], 300)
      await wait(1800)
      await p.click("role=button[name='Chart']")
      await wait(3000)
    }
  },
  async prod(p) {
    await wait(800)
    return async () => {
      await wait(800)
      await p.click('text=Shop prod replica')
      await p.waitForSelector('[data-ctx=sidebar] >> text=orders')
      await wait(600)
      await p.click('[data-ctx=sidebar] >> text=orders >> nth=0'); await wait(1300)
      await p.click('[role=gridcell] >> nth=3'); await wait(300)
      await keys(p, ['ArrowDown', 'ArrowDown', 'ArrowRight'], 250)
      await p.keyboard.press('e'); await wait(2800)
    }
  },
}

for (const [name, setup] of Object.entries(CLIPS)) {
  if (only && only !== name) continue
  const vp = { width: W, height: H }
  const ctx = await b.newContext({ viewport: vp, recordVideo: { dir: out + '/raw', size: vp } })
  const p = await ctx.newPage()
  const t0 = Date.now()
  await p.goto(BASE); await wait(1200)
  const act = await setup(p)
  const start = (Date.now() - t0) / 1000
  await act()
  const end = (Date.now() - t0) / 1000
  await ctx.close()
  const raw = await p.video().path()
  fs.writeFileSync(`${out}/${name}.json`, JSON.stringify({ raw, start, end }))
  console.log(name, start.toFixed(2), end.toFixed(2))
}
await b.close()
