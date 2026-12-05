// Renders a 9:16 story image (1080x1920) for social media into story/:
// the summit camp at night.
// Not part of the site. Needs the dev server running and a local Chrome.
// Run: npm run capture:story   (CHROME_PATH overrides the Chrome location)
import puppeteer from 'puppeteer-core'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const URL = process.env.URL ?? 'http://localhost:5173/?mode=full'
const OUT = 'story'
mkdirSync(OUT, { recursive: true })

// Instagram/TikTok cover roughly the top 250 px and bottom 340 px of 1920 with
// their own UI; text stays inside the middle (coordinates in CSS px, x2 on export).
const SHOTS = [
  {
    file: 'story-summit.jpg',
    station: 'summit',
    tone: 'night',
    meta: 'PUNCAK ARUNIKA · 2.410 MDPL',
    kicker: 'Sampai di puncak. Yuk mampir.',
  },
]

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  userDataDir: mkdtempSync(join(tmpdir(), 'arunika-story-')),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
try {
  for (const s of SHOTS) {
    const page = await browser.newPage()
    await page.setViewport({ width: 540, height: 960, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
    await page.evaluateOnNewDocument(() => localStorage.setItem('arunika.lang', 'id'))
    await page.goto(URL, { waitUntil: 'networkidle0' })
    await page.mouse.move(10, 10)
    await page.waitForSelector('.scene.is-ready', { timeout: 90000 })
    await page.evaluate((id) => {
      const el = document.getElementById(id)
      const max = document.documentElement.scrollHeight - innerHeight
      window.scrollTo(0, Math.min(max, el.offsetTop + Math.max(0, (el.offsetHeight - innerHeight) / 2)))
    }, s.station)
    await new Promise((r) => setTimeout(r, 5000))

    const day = s.tone === 'day'
    await page.addStyleTag({
      content: `
        main,.altimeter,.topbar,.skip,.loader,.poster,.speech{visibility:hidden!important}
        .st-shade{position:fixed;inset:0;z-index:9;background:
          linear-gradient(to bottom,${day ? 'rgba(244,237,224,.0)' : 'rgba(12,20,36,.0)'} 45%,${day ? 'rgba(31,28,25,.78)' : 'rgba(12,20,36,.88)'} 88%)}
        .st{position:fixed;left:32px;right:32px;bottom:210px;z-index:10;color:#F4EDE0}
        .st__meta{font:500 12px/1.4 'JetBrains Mono Variable',monospace;letter-spacing:.1em;color:#E8B48C;margin:0 0 14px}
        .st__kicker{font:400 17px/1.35 'Instrument Sans Variable',sans-serif;margin:0 0 10px;color:#E6DFD2}
        .st__name{font:700 40px/1.02 'Bricolage Grotesque Variable',sans-serif;letter-spacing:-.02em;margin:0 0 12px}
        .st__role{font:400 17px/1.4 'Instrument Sans Variable',sans-serif;margin:0 0 22px;color:#D8D2C6;max-width:420px}
        .st__url{display:inline-block;font:600 18px/1 'JetBrains Mono Variable',monospace;color:#1F1C19;background:#F4EDE0;
          padding:12px 16px;border-radius:4px}
        .st__url b{color:#B34526;font-weight:600}
      `,
    })
    await page.evaluate((s) => {
      const wrap = document.createElement('div')
      wrap.innerHTML = `
        <div class="st-shade"></div>
        <div class="st">
          <p class="st__meta">${s.meta}</p>
          <p class="st__kicker">${s.kicker}</p>
          <p class="st__name">Muhammad Najwan<br>Naufal Alfarid</p>
          <p class="st__role">Software engineer yang membawa machine learning ke produk nyata.</p>
          <span class="st__url"><b>↗</b> najwan.dev</span>
        </div>`
      document.body.append(wrap)
      return document.fonts.ready
    }, s)
    await new Promise((r) => setTimeout(r, 800))
    await page.screenshot({ path: `${OUT}/${s.file}`, type: 'jpeg', quality: 90 })
    console.log('wrote', `${OUT}/${s.file}`)
    await page.close()
  }
} finally {
  await browser.close()
}
