// Renders the Open Graph image (public/img/og.jpg, 1200x630): the summit camp
// at night, with the name set in the site's own fonts.
// Needs the dev server running (npm run dev) and a local Chrome.
// Run: npm run capture:og   (CHROME_PATH overrides the Chrome location)
import puppeteer from 'puppeteer-core'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const URL = process.env.URL ?? 'http://localhost:5173/?mode=full'
const OUT = 'public/img/og.jpg'
mkdirSync('public/img', { recursive: true })

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  userDataDir: mkdtempSync(join(tmpdir(), 'arunika-og-')),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage()
  await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 })
  await page.evaluateOnNewDocument(() => localStorage.setItem('arunika.lang', 'en'))
  await page.goto(URL, { waitUntil: 'networkidle0' })
  await page.mouse.move(10, 10) // first interaction starts the 3D scene
  await page.waitForSelector('.scene.is-ready', { timeout: 90000 })

  // Rest at the summit.
  await page.evaluate(() => {
    const el = document.getElementById('summit')
    const max = document.documentElement.scrollHeight - innerHeight
    window.scrollTo(0, Math.min(max, el.offsetTop + Math.max(0, (el.offsetHeight - innerHeight) / 2)))
  })
  await new Promise((r) => setTimeout(r, 5000))

  // Hide the UI but keep its layout (the scroll position depends on it).
  await page.addStyleTag({
    content: `
      main,.altimeter,.topbar,.skip,.loader,.poster,.speech{visibility:hidden!important}
      .og{position:fixed;right:60px;bottom:60px;z-index:10;color:#F4EDE0;width:540px}
      .og__meta{font:500 18px/1 'JetBrains Mono Variable',monospace;letter-spacing:.08em;color:#E8B48C;margin:0 0 18px}
      .og__name{font:700 54px/1.02 'Bricolage Grotesque Variable',sans-serif;letter-spacing:-.02em;margin:0 0 16px}
      .og__role{font:400 24px/1.3 'Instrument Sans Variable',sans-serif;margin:0;color:#D8D2C6}
      .og__url{position:fixed;right:60px;top:56px;z-index:10;font:500 20px/1 'JetBrains Mono Variable',monospace;color:#F4EDE0}
      .og__shade{position:fixed;inset:0;z-index:9;background:linear-gradient(to left,rgba(12,20,36,.85),rgba(12,20,36,.55) 42%,rgba(12,20,36,0) 62%)}
    `,
  })
  await page.evaluate(() => {
    const wrap = document.createElement('div')
    wrap.innerHTML = `
      <div class="og__shade"></div>
      <div class="og">
        <p class="og__meta">PUNCAK ARUNIKA · 2.410 MDPL</p>
        <p class="og__name">Muhammad Najwan<br>Naufal Alfarid</p>
        <p class="og__role">Software engineer building machine learning into real products.</p>
      </div>
      <p class="og__url">najwan.dev</p>`
    document.body.append(wrap)
    return document.fonts.ready
  })
  await new Promise((r) => setTimeout(r, 800))
  await page.screenshot({ path: OUT, type: 'jpeg', quality: 84 })
  console.log('wrote', OUT)
} finally {
  await browser.close()
}
