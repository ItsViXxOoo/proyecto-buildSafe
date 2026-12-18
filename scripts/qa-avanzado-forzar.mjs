// QA del flujo "Forzar selección" y del drawer en móvil.
import puppeteer from 'puppeteer'
import { mkdirSync } from 'node:fs'

const BASE = process.env.BASE_URL ?? 'http://localhost:5173'
mkdirSync('scripts/qa-shots', { recursive: true })

const browser = await puppeteer.launch({ headless: 'new' })
const page = await browser.newPage()
page.setDefaultTimeout(60000)
const errores = []
page.on('console', (m) => {
  if (m.type() === 'error') errores.push(m.text())
})
page.on('pageerror', (e) => errores.push(`pageerror: ${e.message}`))

await page.setViewport({ width: 1440, height: 1000 })
await page.goto(`${BASE}/builder-avanzado`, { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.avanzado-fila')
await new Promise((r) => setTimeout(r, 3000))

await page.evaluate(() => {
  document.querySelector('.avanzado-fila .avanzado-add:not(:disabled)')?.click()
})
await new Promise((r) => setTimeout(r, 1200))

const forzarAbierto = await page.evaluate(() => {
  const b = document.querySelector('.avanzado-forzar')
  b?.click()
  return Boolean(b)
})
await page.waitForSelector('.avanzado-modal-forzar', { timeout: 5000 })
const modal = await page.evaluate(() => ({
  titulo: document.querySelector('.avanzado-modal-forzar h3')?.textContent?.trim(),
  errores: document.querySelectorAll('.avanzado-modal-forzar .avanzado-detalle.error').length,
  texto: document.querySelector('.avanzado-modal-forzar')?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 260),
}))
await page.screenshot({ path: 'scripts/qa-shots/avanzado-forzar-modal.png' })

const confirmado = await page.evaluate(() => {
  const b = [...document.querySelectorAll('.avanzado-modal-forzar button')].find((x) =>
    /Forzar de todos modos/i.test(x.textContent ?? ''),
  )
  b?.click()
  return Boolean(b)
})
await new Promise((r) => setTimeout(r, 1200))

const trasForzar = await page.evaluate(() => ({
  slotError: Boolean(document.querySelector('.avanzado-slot.con-pieza.error')),
  slotNombre: document.querySelector('.avanzado-slot.con-pieza.error .avanzado-slot-nombre')?.textContent?.trim(),
  motivo: document.querySelector('.avanzado-slot.con-pieza.error .avanzado-slot-motivo')?.textContent?.trim(),
  pasoError: Boolean(document.querySelector('.avanzado-categoria.estado-error')),
  badgeResumen: document.querySelector('.avanzado-resumen-badge')?.textContent?.trim(),
  forzarEnFila: document.querySelectorAll('.avanzado-forzar').length,
}))
await page.screenshot({ path: 'scripts/qa-shots/avanzado-forzado.png', fullPage: true })

// ── Móvil: drawer y footer apilado ───────────────────────────────
await page.setViewport({ width: 390, height: 844 })
await page.reload({ waitUntil: 'domcontentloaded' })
await page.waitForSelector('.avanzado-fila')
await new Promise((r) => setTimeout(r, 3000))
await page.evaluate(() => {
  document.querySelector('.avanzado-fila .avanzado-fila-principal')?.click()
})
await page.waitForSelector('.avanzado-drawer')
await new Promise((r) => setTimeout(r, 1800))
const movil = await page.evaluate(() => {
  const d = document.querySelector('.avanzado-drawer')
  const f = document.querySelector('.avanzado-drawer-footer')
  const acciones = document.querySelector('.avanzado-drawer-footer-acciones')
  const img = d?.querySelector('.avanzado-foto-lg img')
  return {
    drawerW: Math.round(d.getBoundingClientRect().width),
    footerDir: getComputedStyle(f).flexDirection,
    accionesW: Math.round(acciones.getBoundingClientRect().width),
    docScroll: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
    fotoSrc: img?.getAttribute('src'),
    fotoOk: Boolean(img && img.complete && img.naturalWidth > 0),
    placeholder: Boolean(d?.querySelector('.avanzado-foto-placeholder')),
    botones: [...document.querySelectorAll('.avanzado-drawer-footer button')].map((b) => b.textContent?.trim()),
  }
})
await page.screenshot({ path: 'scripts/qa-shots/avanzado-drawer-390.png' })

console.log(
  JSON.stringify({ forzarAbierto, modal, confirmado, trasForzar, movil, errores }, null, 2),
)
await browser.close()
