import { chromium as pw } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'
import { svgDoc, ARTWORKS, W, H } from './artworks.mjs'

const OUT = process.env.OUT || '/tmp/art'
mkdirSync(OUT, { recursive: true })

const browser = await pw.launch({
  executablePath: '/tmp/chromium',
  args: [
    '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--single-process',
    '--no-zygote', '--use-gl=swiftshader', '--enable-unsafe-swiftshader',
  ],
  headless: true,
  env: { ...process.env, LD_LIBRARY_PATH: '/tmp/browsers' },
})

const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })

const only = process.argv.slice(2)
const entries = Object.entries(ARTWORKS).filter(([k]) => only.length === 0 || only.includes(k))

for (const [name, fn] of entries) {
  const isOg = name === 'og'
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    html,body{margin:0;padding:0;background:#fff}svg{display:block}
  </style></head><body>${svgDoc(fn(), isOg ? 1200 : W, isOg ? 630 : H)}</body></html>`
  const file = `${OUT}/${name}.html`
  writeFileSync(file, html)
  await page.goto('file://' + file)
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(350)
  await page.screenshot({ path: `${OUT}/${name}.png`, clip: { x: 0, y: 0, width: isOg ? 1200 : W, height: isOg ? 630 : H } })
  console.log('rendered', name)
}
await browser.close()
