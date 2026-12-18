import puppeteer from 'puppeteer'
const browser = await puppeteer.launch({ headless: 'new' })
const page = await browser.newPage()
await page.setViewport({ width: 390, height: 844 })
await page.goto('http://localhost:5173/builder-avanzado', { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.avanzado-fila')
await new Promise((r) => setTimeout(r, 2500))
const probar = async (sel, prop, val) => {
  await page.evaluate(({ sel, prop, val }) => {
    const el = sel === 'html' ? document.documentElement : sel === 'body' ? document.body : document.querySelector(sel)
    el.style[prop] = val
  }, { sel, prop, val })
  const out = await page.evaluate(async () => {
    window.scrollTo(600, 0)
    await new Promise((r) => setTimeout(r, 100))
    return { scrollX: window.scrollX, doc: document.documentElement.scrollWidth }
  })
  await page.evaluate(({ sel, prop }) => {
    const el = sel === 'html' ? document.documentElement : sel === 'body' ? document.body : document.querySelector(sel)
    el.style[prop] = ''
  }, { sel, prop })
  return { sel, prop, val, ...out }
}
const res = []
res.push(await probar('.avanzado-page', 'overflowX', 'clip'))
res.push(await probar('.avanzado-page', 'overflowX', 'hidden'))
res.push(await probar('body', 'overflowX', 'hidden'))
res.push(await probar('html', 'overflowX', 'hidden'))
res.push(await probar('.avanzado-layout', 'overflowX', 'clip'))
console.log(JSON.stringify(res, null, 2))
await browser.close()
