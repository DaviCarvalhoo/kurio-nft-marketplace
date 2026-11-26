import { expect, test, type Page } from '@playwright/test'

async function boot(page: Page) {
  await page.goto('/')
  await page.waitForFunction(() => Boolean(window.__kurioMocks))
  await page.evaluate(async () => {
    await window.__kurioMocks!.reset()
  })
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Explore o catálogo' })).toBeVisible()
}

async function login(page: Page, email = 'ana@kurio.dev') {
  await page.goto('/entrar')
  await page.getByLabel('E-mail', { exact: true }).fill(email)
  await page.getByLabel('Senha', { exact: true }).fill('Kurio@123')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).not.toHaveURL(/entrar/)
}

test('filtros compõem a URL e o catálogo restaura o histórico', async ({ page }) => {
  await boot(page)
  if ((page.viewportSize()?.width ?? 1440) >= 768)
    await page.getByRole('button', { name: 'Abrir busca' }).click()
  await page.getByRole('textbox', { name: 'Buscar NFTs', exact: true }).fill('Emerald')
  await page.getByRole('textbox', { name: 'Buscar NFTs', exact: true }).press('Enter')
  await expect(page).toHaveURL(/q=Emerald/)
  await expect(page.getByRole('link', { name: /Emerald Ape #042/ })).toBeVisible()
  if ((page.viewportSize()?.width ?? 1440) >= 768)
    await page.getByRole('button', { name: 'Abrir busca' }).click()
  await page.getByRole('textbox', { name: 'Buscar NFTs', exact: true }).fill('inexistente')
  await page.getByRole('textbox', { name: 'Buscar NFTs', exact: true }).press('Enter')
  await expect(page.getByText('Nenhum NFT encontrado.')).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('link', { name: /Emerald Ape #042/ })).toBeVisible()
})

test('carrinho visitante sobrevive a refresh e login; compra usa recibo confirmado', async ({
  page,
}) => {
  await boot(page)
  await page.goto('/nft/nft-1')
  await page.getByRole('button', { name: 'COMPRAR', exact: true }).click()
  await expect(page).toHaveURL(/carrinho/)
  await page.goto('/carrinho')
  await expect(page.getByText('Emerald Ape #042', { exact: true }).first()).toBeVisible()
  await page.reload()
  await expect(page.getByText('Emerald Ape #042', { exact: true }).first()).toBeVisible()
  await login(page)
  await page.goto('/checkout')
  await page.getByRole('button', { name: 'Conectar carteira' }).click()
  await page.getByRole('button', { name: 'Revisar compra' }).click()
  await page.getByRole('button', { name: 'Confirmar compra' }).click()
  await expect(page.getByRole('heading', { name: 'Pedido confirmado' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Pedido confirmado' })).toBeVisible()
  await expect(page.getByText('1.193 ETH', { exact: true }).first()).toBeVisible()
})

test('sessão privada redireciona, logout limpa favoritos e separa usuários', async ({ page }) => {
  await boot(page)
  await page.goto('/perfil')
  await expect(page).toHaveURL(/entrar.*redirect/)
  await login(page)
  await page.goto('/nft/nft-1')
  await page.getByRole('button', { name: 'Favoritar' }).click()
  await expect(page.getByRole('button', { name: 'Remover favorito' })).toBeVisible()
  await page.goto('/perfil')
  await page.getByRole('button', { name: 'Sair', exact: true }).click()
  await login(page, 'bruno@kurio.dev')
  await page.goto('/nft/nft-1')
  await expect(page.getByRole('button', { name: 'Favoritar' })).toBeVisible()
})

test('REST rejeita mudança de corpo na mesma chave e preserva snapshot', async ({ page }) => {
  await boot(page)
  await login(page)
  const result = await page.evaluate(async () => {
    const request = async (url: string, method = 'GET', body?: unknown, key?: string) => {
      const response = await fetch(`/api${url}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('kurio.token')}`,
          ...(key ? { 'Idempotency-Key': key } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      })
      return { status: response.status, body: await response.json() }
    }
    await request('/cart/items', 'POST', { nftId: 'nft-1', editionId: 'standard', quantity: 1 })
    const quote = await request('/quotes', 'POST', {})
    const wallets = await request('/wallets')
    const body = { quoteId: quote.body.quoteId, walletId: wallets.body[0].id, network: 'Ethereum' }
    const first = await request('/orders', 'POST', body, 'test-key')
    const same = await request('/orders', 'POST', body, 'test-key')
    const conflict = await request('/orders', 'POST', { ...body, network: 'Polygon' }, 'test-key')
    return { first, same, conflict }
  })
  expect(result.first.status).toBe(201)
  expect(result.same.body.id).toBe(result.first.body.id)
  expect(result.conflict.status).toBe(409)
  expect(result.conflict.body.code).toBe('IDEMPOTENCY_CONFLICT')
})

test('Socket.IO atualiza o detalhe, ignora evento antigo e reconcilia após reconectar', async ({
  page,
}) => {
  await boot(page)
  await page.goto('/nft/nft-1')
  await expect(page.getByText('1.19 ETH', { exact: true }).filter({ visible: true })).toBeVisible()
  await page.waitForFunction(() => window.__kurioRealtime?.connected)
  await page.evaluate(() =>
    window.__kurioMocks!.emit({
      type: 'nft.updated',
      resource: { type: 'nft', id: 'nft-1' },
      payload: { priceEth: '2.75' },
    }),
  )
  await expect(page.getByText('2.75 ETH', { exact: true }).filter({ visible: true })).toBeVisible()
  await page.evaluate(() =>
    window.__kurioMocks!.emit({
      type: 'nft.updated',
      eventId: 'old',
      version: 1,
      resource: { type: 'nft', id: 'nft-1' },
      payload: { priceEth: '0.01' },
    }),
  )
  await expect(page.getByText('2.75 ETH', { exact: true }).filter({ visible: true })).toBeVisible()
  await page.evaluate(() => {
    window.__kurioMocks!.disconnectSocket()
    window.__kurioMocks!.emit({
      type: 'nft.updated',
      resource: { type: 'nft', id: 'nft-1' },
      payload: { priceEth: '3.25' },
    })
    window.__kurioMocks!.reconnectSocket()
  })
  await expect(page.getByText('3.25 ETH', { exact: true }).filter({ visible: true })).toBeVisible()
})

test('recurso inexistente e falha recuperável têm feedback', async ({ page }) => {
  await boot(page)
  await page.goto('/nft/inexistente')
  await expect(page.getByRole('alert')).toContainText('não encontrado')
  await page.goto('/?scenario=http-500')
  await expect(page.getByRole('alert')).toContainText('indisponível')
  await page.evaluate(() => window.__kurioMocks!.setScenario('default'))
  await page.getByRole('button', { name: 'Tentar novamente' }).click()
  await expect(page.getByRole('link', { name: /Emerald Ape #042/ })).toBeVisible()
})
