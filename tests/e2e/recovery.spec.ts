import { test, expect, type Page } from '@playwright/test'

async function prepare(page: Page) {
  await page.goto('/')
  await page.waitForFunction(() => Boolean(window.__kurioMocks))
  await page.evaluate(async () => {
    await window.__kurioMocks!.reset()
  })
  await page.goto('/entrar')
  await page.getByLabel('E-mail', { exact: true }).fill('ana@kurio.dev')
  await page.getByLabel('Senha', { exact: true }).fill('Kurio@123')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).not.toHaveURL(/entrar/)
  await page.goto('/nft/nft-1')
}

test('favorito reverte imediatamente quando a mutation é recusada', async ({ page }) => {
  await prepare(page)
  await expect(page.getByRole('button', { name: 'Favoritar' })).toBeVisible()
  await page.evaluate(() => window.__kurioMocks!.setScenario('http-4xx'))
  const rejected = page.waitForResponse(
    (response) =>
      response.url().endsWith('/api/favorites/nft-1') &&
      response.request().method() === 'PUT' &&
      response.status() === 422,
  )
  await page.getByRole('button', { name: 'Favoritar' }).click()
  await rejected
  await expect(
    page.getByText('Não foi possível validar esta operação.', { exact: true }),
  ).toBeVisible()
  // Volta ao cenário normal: com 4xx global, refetches de fundo também falham.
  await page.evaluate(() => window.__kurioMocks!.setScenario('default'))
  await expect(page.getByRole('button', { name: 'Favoritar' })).toBeEnabled()
  await page.getByRole('button', { name: 'Favoritar' }).click()
  await expect(page.getByRole('button', { name: 'Remover favorito' })).toBeEnabled()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Remover favorito' })).toBeVisible()
})

test('checkout exige revisão após alteração via socket', async ({ page }) => {
  await prepare(page)
  await page.getByRole('button', { name: 'COMPRAR', exact: true }).click()
  await expect(page).toHaveURL(/carrinho/)
  await page.goto('/checkout')
  await page.waitForFunction(() => window.__kurioRealtime?.connected)
  await page.getByRole('button', { name: 'Conectar carteira' }).click()
  await page.getByRole('button', { name: 'Revisar compra' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.evaluate(() =>
    window.__kurioMocks!.emit({
      type: 'nft.updated',
      resource: { type: 'nft', id: 'nft-1' },
      payload: { priceEth: '2.75' },
    }),
  )
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await expect(page.getByRole('button', { name: 'Revisar compra' })).toBeDisabled()
  await page.getByRole('button', { name: 'Aceitar novos valores' }).click()
  await expect(page.getByRole('button', { name: 'Revisar compra' })).toBeEnabled()
  await expect(page.getByText('2.753 ETH', { exact: true }).filter({ visible: true })).toBeVisible()
})

test('timeout recupera a chave persistida e confirmação libera a próxima compra', async ({
  page,
}) => {
  await prepare(page)
  await page.getByRole('button', { name: 'COMPRAR', exact: true }).click()
  await expect(page).toHaveURL(/carrinho/)
  await page.goto('/checkout')
  await page.waitForFunction(() => Boolean(window.__kurioMocks))
  await page.evaluate(() => {
    window.__kurioMocks!.setScenario('order-timeout')
    window.__kurioMocks!.setOrderDelay(30_000)
  })
  await page.getByRole('button', { name: 'Conectar carteira' }).click()
  await page.getByRole('button', { name: 'Revisar compra' }).click()
  await page.getByRole('button', { name: 'Confirmar compra' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Fechar' }).click()
  await expect(page.getByRole('button', { name: 'Recuperar pedido' })).toBeEnabled({
    timeout: 15_000,
  })
  const key = await page.evaluate(
    () => JSON.parse(sessionStorage.getItem('kurio.order-attempt:ana')!).key as string,
  )
  await page.reload()
  await page.getByRole('button', { name: 'Recuperar pedido' }).click()
  await expect(page.getByRole('heading', { name: 'Pedido pendente' })).toBeVisible()
  const orderId = page.url().split('/pedido/')[1]
  await page.evaluate((id) => window.__kurioMocks!.advanceOrder(id, 'confirmed'), orderId)
  await expect(page.getByRole('heading', { name: 'Pedido confirmado' })).toBeVisible()
  const result = await page.evaluate(async () => {
    const response = await fetch('/api/orders', {
      headers: { Authorization: `Bearer ${localStorage.getItem('kurio.token')}` },
    })
    return {
      orders: await response.json(),
      attempt: sessionStorage.getItem('kurio.order-attempt:ana'),
    }
  })
  expect(result.orders).toHaveLength(1)
  expect(result.orders[0].idempotencyKey).toBe(key)
  expect(result.attempt).toBeNull()
})

test('falha ao revalidar cotação fecha revisão e oferece nova tentativa', async ({ page }) => {
  await prepare(page)
  await page.getByRole('button', { name: 'COMPRAR', exact: true }).click()
  await expect(page).toHaveURL(/carrinho/)
  await page.goto('/checkout')
  await page.getByRole('button', { name: 'Conectar carteira' }).click()
  await page.getByRole('button', { name: 'Revisar compra' }).click()
  await expect(page.getByRole('button', { name: 'Confirmar compra', exact: true })).toBeEnabled()
  await page.evaluate(() => window.__kurioMocks!.setScenario('http-500'))
  await page.getByRole('button', { name: 'Confirmar compra', exact: true }).click()
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await expect(page.getByRole('alert').first()).toContainText('indisponível')
  await page.evaluate(() => window.__kurioMocks!.setScenario('default'))
  await page.getByRole('button', { name: 'Tentar novamente' }).click()
  await expect(page.getByRole('button', { name: 'Revisar compra' })).toBeVisible()
})
