// QA del Modo Avanzado: fotos, drawer, filtros, persistencia y responsive.
import puppeteer from 'puppeteer'
import { mkdirSync } from 'node:fs'

const BASE = process.env.BASE_URL ?? 'http://localhost:5173'
mkdirSync('scripts/qa-shots', { recursive: true })

const errores = []
const browser = await puppeteer.launch({ headless: 'new' })
const page = await browser.newPage()
page.setDefaultTimeout(60000)
page.on('console', (m) => {
  if (m.type() === 'error') errores.push(m.text())
})
page.on('pageerror', (e) => errores.push(`pageerror: ${e.message}`))

const esperar = (ms) => new Promise((r) => setTimeout(r, ms))

async function cargar() {
  await page.goto(`${BASE}/builder-avanzado`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.avanzado-fila', { timeout: 60000 })
  await esperar(2500)
}

async function cargarFotos() {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 700) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 100))
    }
    window.scrollTo(0, 0)
  })
  await esperar(1800)
}

await page.setViewport({ width: 1440, height: 1000 })
await cargar()
await cargarFotos()

const fotos = await page.evaluate(() => {
  const imgs = [...document.querySelectorAll('.avanzado-fila .avanzado-foto img')]
  return {
    total: imgs.length,
    ok: imgs.filter((i) => i.complete && i.naturalWidth > 0).length,
    fallos: imgs.filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src),
    pendientes: imgs.filter((i) => !i.complete).length,
  }
})

const layout = await page.evaluate(() => {
  const ancho = (sel) => Math.round(document.querySelector(sel)?.getBoundingClientRect().width ?? 0)
  return {
    rail: ancho('.avanzado-categorias'),
    card: ancho('.avanzado-card'),
    resumen: ancho('.avanzado-resumen'),
    categorias: [...document.querySelectorAll('.avanzado-categoria-label')].map((e) => e.textContent),
    activa: document.querySelector('.avanzado-categoria.activa .avanzado-categoria-label')
      ?.textContent,
    slots: document.querySelectorAll('.avanzado-slot').length,
  }
})

await page.screenshot({ path: 'scripts/qa-shots/avanzado-desktop.png', fullPage: true })

// ── Drawer sin perder el catálogo ────────────────────────────────
const abierto = await page.evaluate(() => {
  const btn = document.querySelector('.avanzado-fila .avanzado-fila-principal')
  btn?.click()
  return Boolean(btn)
})
await page.waitForSelector('.avanzado-drawer', { timeout: 5000 })
await esperar(400)
const drawer = await page.evaluate(() => {
  const d = document.querySelector('.avanzado-drawer')
  const img = d?.querySelector('.avanzado-foto-lg img')
  return {
    titulo: d?.querySelector('.avanzado-drawer-identidad h3')?.textContent?.trim(),
    compat: d?.querySelector('.avanzado-drawer-compat strong')?.textContent?.trim(),
    fichaItems: d?.querySelectorAll('.avanzado-drawer-ficha-item').length ?? 0,
    claves: d?.querySelectorAll('.avanzado-drawer-clave').length ?? 0,
    fotoOk: Boolean(img && img.complete && img.naturalWidth > 0),
    bodyOverflow: document.body.style.overflow,
    focoDentro: d?.contains(document.activeElement),
    precio: d?.querySelector('.avanzado-drawer-footer-precio strong')?.textContent?.trim(),
  }
})
await page.screenshot({ path: 'scripts/qa-shots/avanzado-drawer.png' })

await page.keyboard.press('Escape')
await page.waitForFunction(() => !document.querySelector('.avanzado-drawer'), { timeout: 5000 })
const trasCerrar = await page.evaluate(() => ({
  filas: document.querySelectorAll('.avanzado-fila').length,
  bodyOverflow: document.body.style.overflow,
}))

// ── Añadir + auto-avance + fotos del resumen ────────────────────
const agregado = await page.evaluate(() => {
  const add = document.querySelector('.avanzado-fila .avanzado-add:not(:disabled)')
  add?.click()
  return Boolean(add)
})
await esperar(1200)
const trasAgregar = await page.evaluate(() => ({
  slots: document.querySelectorAll('.avanzado-slot.con-pieza').length,
  fotosSlot: document.querySelectorAll('.avanzado-slot .avanzado-foto img').length,
  categoria: document.querySelector('.avanzado-categoria.activa .avanzado-categoria-label')
    ?.textContent,
  restricciones: document.querySelectorAll('.avanzado-restriccion').length,
  encabezado: document.querySelector('.avanzado-card-header h2')?.textContent?.trim(),
  progreso: document.querySelector('.avanzado-progreso-top span')?.textContent?.trim(),
}))
await page.screenshot({ path: 'scripts/qa-shots/avanzado-seleccion.png', fullPage: true })

// ── Persistencia tras recarga ────────────────────────────────────
await page.reload({ waitUntil: 'domcontentloaded' })
await page.waitForSelector('.avanzado-fila', { timeout: 60000 })
await esperar(3000)
const persistencia = await page.evaluate(() => ({
  slots: document.querySelectorAll('.avanzado-slot.con-pieza').length,
  categoria: document.querySelector('.avanzado-categoria.activa .avanzado-categoria-label')
    ?.textContent,
  chipsActivos: document.querySelectorAll('.avanzado-chip.activo').length,
}))
await page.screenshot({ path: 'scripts/qa-shots/avanzado-persistencia.png', fullPage: true })

// ── Responsive ───────────────────────────────────────────────────
const vistas = []
for (const [ancho, alto, nombre] of [
  [1024, 900, 'avanzado-1024.png'],
  [390, 844, 'avanzado-390.png'],
]) {
  await page.setViewport({ width: ancho, height: alto })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.avanzado-fila', { timeout: 60000 })
  await esperar(2500)
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  const rail = await page.evaluate(() =>
    Math.round(document.querySelector('.avanzado-categorias')?.getBoundingClientRect().width ?? 0),
  )
  const filas = await page.evaluate(() => document.querySelectorAll('.avanzado-fila').length)
  vistas.push({ ancho, overflow, rail, filas })
  await page.screenshot({ path: `scripts/qa-shots/${nombre}`, fullPage: true })
}

console.log(
  JSON.stringify(
    {
      fotos,
      layout,
      abierto,
      drawer,
      trasCerrar,
      agregado,
      trasAgregar,
      persistencia,
      vistas,
      errores,
    },
    null,
    2,
  ),
)

await browser.close()
