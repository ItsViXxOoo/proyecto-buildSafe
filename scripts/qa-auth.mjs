import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, existsSync } from 'node:fs'
import { join, extname, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import puppeteer from 'puppeteer'

// Compile against a fake project. Every request is intercepted in Chromium.
const base = 'https://buildsafe.qa.invalid'
const api = 'https://supabase.qa.invalid'
const output = mkdtempSync(join(tmpdir(), 'buildsafe-auth-qa-'))
const build = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', output], {
  env: { ...process.env, VITE_SUPABASE_URL: api, VITE_SUPABASE_ANON_KEY: 'test-public-key' },
  stdio: 'inherit',
})
assert.equal(build.status, 0, 'QA build failed')
const user = {
  id: '11111111-1111-4111-8111-111111111111',
  aud: 'authenticated', role: 'authenticated', email: 'qa@example.test',
  app_metadata: { provider: 'email' }, user_metadata: {},
  created_at: new Date().toISOString(),
}
const encoded = (object) => Buffer.from(JSON.stringify(object)).toString('base64url')
function jwt(ageSeconds = 0) {
  const now = Math.floor(Date.now() / 1000)
  return encoded({ alg: 'HS256', typ: 'JWT' }) + '.' +
    encoded({ sub: user.id, aud: 'authenticated', role: 'authenticated', iat: now - ageSeconds, exp: now + 3600, session_id: '22222222-2222-4222-8222-222222222222' }) + '.c2ln'
}
function session(token = jwt()) {
  return { access_token: token, refresh_token: 'qa-refresh', token_type: 'bearer', expires_in: 3600, user }
}
let verifyCalls = 0
let passwordUpdates = 0
let recoverCalls = 0
let acceptedPassword = 'OldPassword123!'
let logoutScopes = []
let failLogout = false
let signupCalls = 0
const consumed = new Set()
async function mockAuth(req) {
  const url = new URL(req.url())
  const body = req.postData() ? JSON.parse(req.postData()) : {}
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'content-type': 'application/json',
  }
  const send = (status, data) => req.respond({ status, headers, body: JSON.stringify(data) })
  if (req.method() === 'OPTIONS') return send(200, {})
  if (url.pathname === '/auth/v1/signup') {
    signupCalls++
    return send(200, { ...user, email: body.email })
  }
  if (url.pathname === '/auth/v1/recover') {
    recoverCalls++
    assert.equal(body.email, user.email)
    assert.equal(url.searchParams.get('redirect_to'), base + '/restablecer-contrasena')
    return send(200, {})
  }
  if (url.pathname === '/auth/v1/verify') {
    verifyCalls++
    if (body.type !== 'recovery' || !['valid', 'reload', 'expire'].includes(body.token_hash) || consumed.has(body.token_hash)) {
      return send(400, { code: 'otp_expired', msg: 'Email link is invalid or has expired' })
    }
    consumed.add(body.token_hash)
    return send(200, session(body.token_hash === 'expire' ? jwt(598) : jwt()))
  }
  if (url.pathname === '/auth/v1/user' && req.method() === 'GET') {
    if (!req.headers().authorization || req.headers().authorization.includes('invalid')) return send(401, { code: 'bad_jwt', msg: 'invalid jwt' })
    return send(200, user)
  }
  if (url.pathname === '/auth/v1/user' && req.method() === 'PUT') {
    passwordUpdates++
    acceptedPassword = body.password
    return send(200, user)
  }
  if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'password') {
    if (body.password !== acceptedPassword) return send(400, { code: 'invalid_credentials', msg: 'Invalid login credentials' })
    return send(200, session())
  }
  if (url.pathname === '/auth/v1/logout') {
    logoutScopes.push(url.searchParams.get('scope'))
    await new Promise(resolve => setTimeout(resolve, 350))
    if (failLogout) return send(400, { code: 'unexpected_failure', msg: 'Mock error' })
    return req.respond({ status: 204, headers })
  }
  return send(200, [])
}
let browser
try {
  browser = await puppeteer.launch({
    headless: true,
    ...(process.env.AUTH_QA_BROWSER ? { executablePath: process.env.AUTH_QA_BROWSER } : {}),
  })
  const page = await browser.newPage()
  const errors = []
  await page.setRequestInterception(true)
  page.on('request', async req => {
    try {
      const url = new URL(req.url())
      if (url.origin === api) return await mockAuth(req)
      if (url.origin !== base) return await req.abort()
      const asset = resolve(output, '.' + url.pathname)
      const root = resolve(output)
      if (!asset.startsWith(root + (process.platform === 'win32' ? '\\' : '/')) && asset !== root) return await req.abort()
      const file = extname(asset) && existsSync(asset) ? asset : join(output, 'index.html')
      const mime = { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' }
      await req.respond({ status: 200, contentType: mime[extname(file)] ?? 'application/octet-stream', body: readFileSync(file) })
    } catch (error) {
      errors.push(error.message)
      await req.abort().catch(() => undefined)
    }
  })
  page.on('pageerror', e => errors.push(e.message))
  const go = async (path) => {
    // Simulate opening an email link from another document.
    if (path.startsWith('/restablecer-contrasena#')) {
      await page.goto(base + '/login', { waitUntil: 'domcontentloaded' })
    }
    return page.goto(base + path, { waitUntil: 'domcontentloaded' })
  }
  const hasText = (value) => page.waitForFunction(text => document.body.innerText.includes(text), {}, value)
  const submit = () => page.click('button[type=submit]')
  const test = async (name, fn) => { await fn(); console.log('PASS', name) }

  await test('Direct access rejects recovery form', async () => {
    await go('/restablecer-contrasena')
    await hasText('El enlace venció o ya fue usado')
    assert.equal(await page.$('#new-password'), null)
  })
  await test('Registration shows inline validation and a focused confirmation screen', async () => {
    await go('/registro')
    await submit()
    await page.waitForSelector('form .aviso--error [role="alert"]', { visible: true })
    assert.equal(signupCalls, 0)
    await page.type('#username', 'qa_builder')
    await page.type('#first-name', 'Ana')
    await page.type('#last-name', 'Pérez')
    await page.$eval('#birth-date', input => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
      setter.call(input, '1996-05-12')
      input.dispatchEvent(new Event('input', { bubbles: true }))
      input.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await page.type('#email', user.email)
    await page.type('#password', acceptedPassword)
    await submit()
    await hasText('Confirmá tu correo')
    assert.equal(signupCalls, 1)
    assert.equal(await page.$eval('.auth-result h1', el => el === document.activeElement), true)
    assert.equal(await page.$eval('.auth-result a', el => el.getAttribute('href')), '/login')
  })
  await test('Request recovery without disclosing account existence', async () => {
    await go('/recuperar-contrasena')
    await page.type('#email', user.email)
    await submit()
    await hasText('Si existe una cuenta')
    assert.equal(recoverCalls, 1)
  })
  await test('Invalid email token is rejected', async () => {
    await go('/restablecer-contrasena#type=recovery&token_hash=invalid')
    await hasText('El enlace venció o ya fue usado')
    assert.equal(await page.$('#new-password'), null)
  })
  await test('Valid token opens isolated form once and clears address', async () => {
    const before = verifyCalls
    await go('/restablecer-contrasena#type=recovery&token_hash=valid')
    await page.waitForSelector('#new-password')
    assert.equal(verifyCalls, before + 1)
    assert.equal(page.url(), base + '/restablecer-contrasena')
    assert.equal(await page.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('sb-') && k.includes('auth-token'))), false)
    assert.equal(await page.evaluate(() => Object.keys(sessionStorage).some(k => k.startsWith('buildsafe-recuperacion'))), false)
    await page.type('#new-password', 'NewPassword123!')
    await page.type('#confirm-password', 'WrongPassword123!')
    await submit()
    await hasText('Las contraseñas no coinciden')
    assert.equal(passwordUpdates, 0)
    await page.click('#confirm-password')
    await page.keyboard.down('Control')
    await page.keyboard.press('a')
    await page.keyboard.up('Control')
    await page.type('#confirm-password', 'NewPassword123!')
    await submit()
    await hasText('Tu contraseña se actualizó')
    assert.equal(passwordUpdates, 1)
    assert.ok(logoutScopes.includes('global'))
  })
  await test('Consumed link cannot open form again', async () => {
    await go('/restablecer-contrasena#type=recovery&token_hash=valid')
    await hasText('El enlace venció o ya fue usado')
  })
  await test('Page reload discards recovery session', async () => {
    await go('/restablecer-contrasena#type=recovery&token_hash=reload')
    await page.waitForSelector('#new-password')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await hasText('El enlace venció o ya fue usado')
    assert.equal(await page.$('#new-password'), null)
  })
  await test('Countdown expiry removes form', async () => {
    await go('/restablecer-contrasena#type=recovery&token_hash=expire')
    await hasText('El tiempo para restablecer tu contraseña venció')
    assert.equal(await page.$('#new-password'), null)
  })
  await test('Standard Supabase redirect works, old JWT is rejected', async () => {
    await go('/restablecer-contrasena#type=recovery&access_token=' + jwt(650) + '&refresh_token=qa-refresh')
    await hasText('El tiempo para restablecer tu contraseña venció')
    await go('/restablecer-contrasena#type=recovery&access_token=' + jwt() + '&refresh_token=qa-refresh')
    await page.waitForSelector('#new-password')
    assert.equal(page.url(), base + '/restablecer-contrasena')
  })
  await test('User signs in with new password and logout animation blocks clicks', async () => {
    await go('/login')
    await page.type('#email', user.email)
    await page.type('#password', 'OldPassword123!')
    await submit()
    await hasText('Correo o contraseña incorrectos')
    await page.waitForSelector('form .aviso--error [role="alert"]', { visible: true })
    await page.click('#password')
    await page.keyboard.down('Control')
    await page.keyboard.press('a')
    await page.keyboard.up('Control')
    await page.type('#password', acceptedPassword)
    await submit()
    await page.waitForSelector('.logout-btn')
    await page.waitForSelector('.aviso-flotante.aviso--exito', { visible: true })
    assert.match(await page.$eval('.aviso-flotante', el => el.textContent), /Sesión iniciada/)
    // A normal login should not authorize the password-recovery screen.
    await go('/restablecer-contrasena')
    await hasText('El enlace venció o ya fue usado')
    assert.equal(await page.$('#new-password'), null)
    await go('/')
    await page.waitForSelector('.logout-btn')
    const start = Date.now()
    await page.click('.logout-btn')
    await page.waitForSelector('.logout-overlay')
    assert.equal(await page.$eval('.auth-layout-content', el => el.inert), true)
    await page.waitForSelector('.logout-overlay', { hidden: true })
    await page.waitForSelector('.aviso-flotante.aviso--exito', { visible: true })
    assert.match(await page.$eval('.aviso-flotante', el => el.textContent), /Cerraste sesión/)
    assert.ok(Date.now() - start >= 550)
    assert.equal(await page.$eval('.auth-layout-content', el => el.inert), false)
    assert.equal(await page.$('.logout-btn'), null)
    assert.equal(logoutScopes.at(-1), 'local')
  })
  await test('Logout failure removes overlay and reports error', async () => {
    await go('/login')
    await page.type('#email', user.email)
    await page.type('#password', acceptedPassword)
    await submit()
    await page.waitForSelector('.logout-btn')
    failLogout = true
    await page.setViewport({ width: 390, height: 844 })
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    // Mock a non-retryable error to verify the UI always unblocks.
    await page.click('.logout-btn')
    await page.waitForSelector('.logout-overlay')
    assert.equal(await page.$eval('.logout-card', el => getComputedStyle(el).animationDuration), '0.08s')
    await page.waitForSelector('.logout-overlay', { hidden: true, timeout: 45_000 })
    await page.waitForSelector('.aviso-flotante.aviso--error', { visible: true })
    assert.match(await page.$eval('.aviso-flotante', el => el.textContent), /No se pudo cerrar sesión/)
    assert.equal(await page.$eval('.aviso-flotante', el => {
      const rect = el.getBoundingClientRect()
      return rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight
    }), true)
    assert.equal(await page.$eval('.auth-layout-content', el => el.inert), false)
    await page.click('.aviso-flotante [aria-label="Cerrar aviso"]')
    await page.waitForSelector('.aviso-flotante', { hidden: true })
  })
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  console.log('QA build:', output)
}
