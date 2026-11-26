import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

process.env.PLAYWRIGHT_BROWSERS_PATH = resolve('.tools/ms-playwright')
const { chromium, expect } = await import('@playwright/test')
const port = process.env.SMOKE_PORT || '5177'
const origin = `http://127.0.0.1:${port}`
const scenarios = ['default', 'payment-declined', 'order-timeout']
const results = []
await mkdir('test-results/smoke', { recursive: true })

// Each scenario owns and closes its only Vite process and Chromium instance.
for (const scenario of scenarios.filter(
  (value) => !process.env.SMOKE_SCENARIO || value === process.env.SMOKE_SCENARIO,
)) {
  let browser
  let serverLog = ''
  const server = spawn(
    process.execPath,
    ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', port, '--strictPort'],
    { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] },
  )
  const exited = once(server, 'exit')
  server.stdout.on('data', (data) => {
    serverLog += data
  })
  server.stderr.on('data', (data) => {
    serverLog += data
  })
  const errors = []
  let page
  try {
    await expect
      .poll(
        () => {
          assert.equal(server.exitCode, null, serverLog)
          return serverLog.includes(`127.0.0.1:${port}`)
        },
        { timeout: 20_000 },
      )
      .toBe(true)
    browser = await chromium.launch({ headless: true })
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
    await context.tracing.start({ screenshots: true, snapshots: true })
    // Observe incoming protocol frames without replacing the network or business logic.
    await context.addInitScript(() => {
      window.__smokeWire = []
      const dispatch = EventTarget.prototype.dispatchEvent
      EventTarget.prototype.dispatchEvent = function (event) {
        if (typeof this.url === 'string' && this.url.includes('/socket.io/')) {
          window.__smokeWire.push({
            url: this.url,
            type: event.type,
            data: event.data,
            at: Date.now(),
          })
        }
        return dispatch.call(this, event)
      }
    })
    page = await context.newPage()
    page.setDefaultTimeout(15_000)
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    page.on('pageerror', (error) => errors.push(error.message))
    const orderReads = []
    page.on('response', async (response) => {
      if (/\/api\/orders\/[^/]+$/.test(response.url())) {
        try {
          orderReads.push(await response.json())
        } catch {
          /* navigation cancellation */
        }
      }
    })
    await page.goto(origin)
    await expect(page.getByRole('status').filter({ hasText: '72 NFTs encontrados' })).toHaveText(
      '72 NFTs encontrados',
    )
    await page.waitForFunction(() => window.__kurioRealtime?.connected)
    if (scenario === 'default') {
      // Cross the binding's advertised 25 s ping interval + 5 s timeout.
      await page.waitForTimeout(31_000)
      assert.equal(
        await page.evaluate(() => window.__smokeWire.some((event) => event.type === 'close')),
        false,
        'The mock must keep an idle Socket.IO connection alive',
      )
    }
    await expect(page).toHaveURL(`${origin}/`)
    await page.getByRole('button', { name: 'Abrir busca' }).click()
    await page.getByRole('textbox', { name: 'Buscar NFTs', exact: true }).fill('Emerald')
    await page.getByRole('textbox', { name: 'Buscar NFTs', exact: true }).press('Enter')
    await page.getByLabel('Arte digital', { exact: true }).check()
    await page.getByLabel('Ethereum', { exact: true }).check()
    const url = new URL(page.url())
    assert.equal(url.searchParams.get('q'), 'Emerald')
    assert.deepEqual(JSON.parse(url.searchParams.get('collections')), ['Arte digital'])
    assert.deepEqual(JSON.parse(url.searchParams.get('networks')), ['Ethereum'])
    assert.equal(url.searchParams.has('page'), false)
    await expect(page.getByRole('status').filter({ hasText: '1 NFTs encontrados' })).toHaveText(
      '1 NFTs encontrados',
    )
    await expect(page.locator('#catalogo article')).toHaveCount(1)
    await page.getByRole('link', { name: /Emerald Ape #042/ }).click()
    await expect(page.getByRole('heading', { name: 'Emerald Ape #042' })).toBeVisible()
    await page.getByRole('button', { name: 'COMPRAR', exact: true }).click()
    await expect(page.getByRole('link', { name: 'Carrinho, 1 itens' })).toBeVisible()
    await expect(page).toHaveURL(/carrinho/)
    await expect(page.getByText('1.193 ETH', { exact: true }).first()).toBeVisible()
    await page.reload()
    await expect(page.getByText('1.193 ETH', { exact: true }).first()).toBeVisible()
    await page.getByRole('link', { name: 'Conectar e finalizar' }).click()
    await expect(page).toHaveURL(/\/entrar\?redirect=/)
    await page.getByLabel('E-mail', { exact: true }).fill('ana@kurio.dev')
    await page.getByLabel('Senha', { exact: true }).fill('Kurio@123')
    await page.getByRole('button', { name: 'Entrar', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Pagamento', exact: true })).toBeVisible()
    await page.waitForFunction(() => window.__kurioRealtime?.connected)
    await page.evaluate((value) => {
      window.__kurioMocks.setScenario(value)
    }, scenario)
    await page.getByRole('button', { name: 'Conectar carteira', exact: true }).click()
    await page.getByRole('button', { name: 'Revisar compra', exact: true }).click()
    await page.getByRole('button', { name: 'Confirmar compra', exact: true }).click()
    let attemptKey
    let wireBeforeReload = []
    if (scenario === 'order-timeout') {
      // Keep the initial POST pending until Axios really times out at eight seconds.
      await expect(
        page.getByRole('alert').filter({ hasText: 'A resposta demorou' }).first(),
      ).toBeVisible({ timeout: 12_000 })
      if (await page.getByRole('dialog').isVisible()) {
        await page.getByRole('dialog').getByRole('button', { name: 'Fechar' }).click()
      }
      await expect(
        page.getByRole('button', { name: 'Recuperar pedido', exact: true }),
      ).toBeEnabled()
      wireBeforeReload = await page.evaluate(() => window.__smokeWire)
      attemptKey = await page.evaluate(
        () => JSON.parse(sessionStorage.getItem('kurio.order-attempt:ana')).key,
      )
      await page.reload()
      await page.getByRole('button', { name: 'Recuperar pedido', exact: true }).click()
    }
    if (scenario !== 'order-timeout') {
      await expect(
        page.getByRole('heading', { name: 'Pedido pendente', exact: true }),
      ).toBeVisible()
    }
    await expect(page).toHaveURL(/\/pedido\/[^/]+$/)
    const id = new URL(page.url()).pathname.split('/pedido/')[1]
    assert.ok(id)
    await page.waitForFunction(() => window.__kurioRealtime?.connected)
    const status = scenario === 'payment-declined' ? 'declined' : 'confirmed'
    // Normal outcomes must update via Socket.IO before the first terminal polling response.
    await expect(
      page.getByRole('heading', {
        name: status === 'confirmed' ? 'Pedido confirmado' : 'Pagamento recusado',
        exact: true,
      }),
    ).toBeVisible({ timeout: 2500 })
    const wire = [...wireBeforeReload, ...(await page.evaluate(() => window.__smokeWire))]
    const frames = wire.filter(
      (item) => typeof item.data === 'string' && item.data.startsWith('42'),
    )
    const event = frames
      .map((item) => JSON.parse(item.data.slice(2)))
      .find(
        ([name, event]) =>
          name === 'order.updated' && event.payload.id === id && event.payload.status === status,
      )
    assert.ok(event, 'Expected order.updated encoded by the MSW Socket.IO binding')
    assert.ok(wire.some((item) => item.data?.startsWith('0{"sid":')))
    assert.ok(wire.some((item) => item.data?.startsWith('40{"sid":')))
    if (scenario !== 'order-timeout') {
      assert.equal(
        orderReads.some((order) => order.status !== 'pending'),
        false,
        'Terminal UI must be driven by Socket.IO, not polling',
      )
    }
    const state = await page.evaluate(async () => {
      const headers = { Authorization: `Bearer ${localStorage.getItem('kurio.token')}` }
      return {
        orders: await (await fetch('/api/orders', { headers })).json(),
        cart: await (await fetch('/api/cart', { headers })).json(),
        attempt: sessionStorage.getItem('kurio.order-attempt:ana'),
      }
    })
    assert.equal(state.orders.length, 1)
    assert.equal(state.orders[0].id, id)
    assert.equal(state.orders[0].status, status)
    if (attemptKey) assert.equal(state.orders[0].idempotencyKey, attemptKey)
    assert.equal(state.cart.items.length, status === 'confirmed' ? 0 : 1)
    assert.equal(state.attempt, null)
    await page.reload()
    await expect(
      page.getByRole('heading', {
        name: status === 'confirmed' ? 'Pedido confirmado' : 'Pagamento recusado',
        exact: true,
      }),
    ).toBeVisible()
    assert.deepEqual(errors, [], 'Browser console/page errors')
    results.push({
      scenario,
      status,
      orderCount: state.orders.length,
      socketEvent: event[0],
      errors,
    })
    await writeFile(`test-results/smoke/${scenario}-wire.json`, JSON.stringify(wire, null, 2))
    await context.tracing.stop()
    console.log(
      `PASS ${scenario}: ${status}, order.updated via MSW binding, one order, zero browser errors`,
    )
    await context.close()
  } catch (error) {
    if (page) {
      await writeFile(
        `test-results/smoke/${scenario}-failure-wire.json`,
        JSON.stringify(
          await page.evaluate(() => ({
            wire: window.__smokeWire,
            connected: window.__kurioRealtime?.connected,
          })),
          null,
          2,
        ),
      )
      console.error((await page.locator('body').innerText()).slice(-5000))
      console.error('Browser errors:', errors)
      await page
        .context()
        .tracing.stop({ path: `test-results/smoke/${scenario}-trace.zip` })
        .catch(() => {})
    }
    throw error
  } finally {
    await browser?.close()
    if (server.exitCode === null) server.kill()
    await exited
    await writeFile(`test-results/smoke/${scenario}-vite.log`, serverLog)
  }
}
await writeFile('test-results/smoke/results.json', JSON.stringify(results, null, 2))
