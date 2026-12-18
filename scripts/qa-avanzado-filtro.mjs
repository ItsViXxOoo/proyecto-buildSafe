// QA del pre-filtrado por restricciones con un CPU que sí tiene placas.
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

const elegido = await page.evaluate(() => {
  const fila = [...document.querySelectorAll('.avanzado-fila')].find((f) =>
    /Ryzen/i.test(f.querySelector('.avanzado-fila-nombre')?.textContent ?? ''),
  )
  const add = fila?.querySelector('.avanzado-add:not(:disabled)')
  const nombre = fila?.querySelector('.avanzado-fila-nombre')?.textContent?.trim()
  add?.click()
  return nombre
})
await new Promise((r) => setTimeout(r, 1200))

const antes = await page.evaluate(() => ({
  nombreCpu: document.querySelector('.avanzado-slot.con-pieza .avanzado-slot-nombre')?.textContent?.trim(),
  categoria: document.querySelector('.avanzado-categoria.activa .avanzado-categoria-label')?.textContent,
  restricciones: [...document.querySelectorAll('.avanzado-restriccion')].map((e) => e.textContent),
  verTodas: document.querySelector('.avanzado-ver-todas')?.textContent?.trim(),
  filas: document.querySelectorAll('.avanzado-fila').length,
  estados: [...document.querySelectorAll('.avanzado-fila .avanzado-badge')].map((e) => e.textContent?.trim()),
  aviso: document.querySelector('.avanzado-aviso-restriccion')?.textContent?.trim(),
}))
await page.screenshot({ path: 'scripts/qa-shots/avanzado-filtrado.png', fullPage: true })

const verTodas = await page.evaluate(() => {
  const b = document.querySelector('.avanzado-ver-todas')
  b?.click()
  return Boolean(b)
})
await new Promise((r) => setTimeout(r, 700))
const despues = await page.evaluate(() => ({
  filas: document.querySelectorAll('.avanzado-fila').length,
  sinAplicar: document.querySelector('.avanzado-restricciones')?.classList.contains('sin-aplicar'),
  bloqueadas: document.querySelectorAll('.avanzado-fila.fuera-restriccion').length,
  motivos: [...document.querySelectorAll('.avanzado-fila.fuera-restriccion .avanzado-fila-motivo')]
    .slice(0, 3)
    .map((e) => e.textContent?.trim()),
}))
await page.screenshot({ path: 'scripts/qa-shots/avanzado-ver-todas.png', fullPage: true })

console.log(JSON.stringify({ elegido, antes, verTodas, despues, errores }, null, 2))
await browser.close()
