// Zoom: screenshots por elemento del header de cards + estilos computados
import puppeteer from 'puppeteer'
import { mkdirSync } from 'node:fs'

const BASE = process.env.BASE_URL ?? 'http://localhost:5173'
mkdirSync('scripts/qa-shots', { recursive: true })

async function clickText(page, selector, text) {
  const handles = await page.$$(selector)
  for (const h of handles) {
    const t = (await h.evaluate((el) => el.textContent)).trim()
    if (t.toLowerCase().includes(text.toLowerCase())) {
      await h.click()
      return true
    }
  }
  return false
}

const browser = await puppeteer.launch({ headless: 'new' })
const page = await browser.newPage()
await page.setViewport({ width: 1280, height: 900 })
await page.goto(`${BASE}/builder-rapido/presupuesto`, { waitUntil: 'networkidle2' })
await clickText(page, '.quick-pick-card', 'Equilibrado')
await page.click('.wizard-nav .btn-primary')
await page.waitForSelector('.uso-card')
await clickText(page, '.uso-card', 'Gaming')
await page.click('.wizard-nav .btn-primary')
await page.waitForSelector('.resolucion-card')
await clickText(page, '.resolucion-card', '1080p')
await page.click('.wizard-nav .btn-primary')
await page.waitForSelector('.prioridad-card')
await page.click('.wizard-nav .btn-primary')
await page.waitForSelector('.componente-recomendado-card', { timeout: 30000 })
await page.waitForNetworkIdle({ idleTime: 1500 })

const cards = await page.$$('.componente-recomendado-card')
await cards[0].screenshot({ path: 'scripts/qa-shots/card-cpu.png' })
await cards[3].screenshot({ path: 'scripts/qa-shots/card-gpu.png' })

const headerInfo = await page.evaluate(() => {
  const h = document.querySelector('.componente-recomendado-card .componente-recomendado-header')
  const kids = [...h.children].map((el) => {
    const cs = getComputedStyle(el)
    const rect = el.getBoundingClientRect()
    return {
      cls: el.className,
      text: el.textContent,
      font: cs.fontFamily.slice(0, 36) + '|' + cs.fontSize,
      pos: `${Math.round(rect.x)},${Math.round(rect.y)} ${Math.round(rect.width)}x${Math.round(rect.height)}`,
    }
  })
  const icon = h.querySelector('.material-symbols-outlined')
  const lig = icon ? icon.textContent : null
  // ¿La fuente ya cargó?
  const loaded = document.fonts.check('16px "Material Symbols Outlined"')
  return { kids, lig, loaded, fontsReady: document.fonts.status }
})
console.log(JSON.stringify(headerInfo, null, 2))

await browser.close()
