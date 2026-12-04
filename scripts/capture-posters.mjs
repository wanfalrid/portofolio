// Captures the opening shot of the 3D scene as the poster/light-version
// illustration: public/img/poster.webp (landscape) and poster-portrait.webp.
// Needs the dev server running (npm run dev) and a local Chrome.
// Run: npm run capture:posters   (CHROME_PATH overrides the Chrome location)
import puppeteer from 'puppeteer-core'
import { mkdirSync } from 'node:fs'

const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const URL = process.env.URL ?? 'http://localhost:5173/?mode=full'
const OUT = 'public/img'
mkdirSync(OUT, { recursive: true })

const shots = [
  { file: 'poster.webp', viewport: { width: 1440, height: 900, deviceScaleFactor: 4 / 3 } },
  { file: 'poster-portrait.webp', viewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } },
]

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
try {
  for (const s of shots) {
    const page = await browser.newPage()
    await page.setViewport(s.viewport)
    await page.goto(URL, { waitUntil: 'networkidle0' })
    // Nothing but the scene.
    await page.addStyleTag({ content: 'main,.altimeter,.topbar,.skip,.loader,.poster{display:none!important}' })
    await page.mouse.move(10, 10) // first interaction starts the 3D scene
    await page.waitForSelector('.scene.is-ready', { timeout: 60000 })
    await new Promise((r) => setTimeout(r, 2500))
    await page.screenshot({ path: `${OUT}/${s.file}`, type: 'webp', quality: 78 })
    console.log('wrote', `${OUT}/${s.file}`)
    await page.close()
  }
} finally {
  await browser.close()
}
