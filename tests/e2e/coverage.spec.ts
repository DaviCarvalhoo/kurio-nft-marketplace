import { test, expect, type Page } from '@playwright/test'

async function boot(page: Page) {
  await page.goto('/')
  await page.waitForFunction(() => Boolean(window.__kurioMocks))
  await page.evaluate(async () => {
    await window.__kurioMocks!.reset()
  })
}

async function login(page: Page, email = 'ana@kurio.dev') {
  await page.goto('/entrar')
  await page.getByLabel('E-mail', { exact: true }).fill(email)
  await page.getByLabel('Senha', { exact: true }).fill('Kurio@123')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).not.toHaveURL(/entrar/)
}

async function toCheckout(page: Page) {
  await page.goto('/nft/nft-1')
  await page.getByRole('button', { name: 'COMPRAR', exact: true }).click()
  await expect(page).toHaveURL(/carrinho/)
  await page.goto('/checkout')
  await page.waitForFunction(() => window.__kurioRealtime?.connected)
  await page.getByRole('button', { name: 'Conectar carteira' }).click()
  await page.getByRole('button', { name: 'Revisar compra' }).click()
}

test('cadastro trata conflito, cria conta e mantém sessão após refresh', async ({ page }) => {
  await boot(page)
  await page.goto('/cadastro')
  await page.getByLabel('Nome de usuário', { exact: true }).fill('carla')
  await page.getByLabel('E-mail', { exact: true }).fill('ana@kurio.dev')
  await page.getByLabel('Senha', { exact: true }).fill('Kurio@123')
  await page.getByLabel('Confirmar senha', { exact: true }).fill('Kurio@123')
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click()
  await expect(page.getByText('Use outro e-mail ou entre na conta existente.')).toBeVisible()
  await page.getByLabel('E-mail', { exact: true }).fill('carla@kurio.dev')
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click()
  await expect(page).not.toHaveURL(/cadastro/)
  await page.reload()
  await page.goto('/perfil')
  await expect(page).toHaveURL(/perfil/)
  await expect(page.getByLabel(/^E-mail/)).toHaveValue('carla@kurio.dev')
})

test('login com senha errada mostra erro e retorna ao fluxo anterior', async ({ page }) => {
  await boot(page)
  await page.goto('/carteiras')
  await expect(page).toHaveURL(/entrar.*redirect/)
  await page.getByLabel('E-mail', { exact: true }).fill('ana@kurio.dev')
  await page.getByLabel('Senha', { exact: true }).fill('errada123')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.getByRole('alert').first()).toBeVisible()
  await page.getByLabel('Senha', { exact: true }).fill('Kurio@123')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(/carteiras/)
})

test('sessão expirada durante a navegação leva ao login e retoma a página', async ({ page }) => {
  await boot(page)
  await login(page)
  await page.goto('/perfil')
  await expect(page.getByLabel(/^E-mail/)).toHaveValue('ana@kurio.dev')
  await page.evaluate(() => window.__kurioMocks!.setScenario('session-expired'))
  // Navegação interna (sem recarregar): a expiração é detectada pela próxima chamada privada.
  await page.getByRole('link', { name: 'Carteiras' }).first().click()
  await expect(page.getByText('Sua sessão expirou. Entre novamente para continuar.')).toBeVisible()
  await expect(page).toHaveURL(/entrar/)
  await page.evaluate(() => window.__kurioMocks!.setScenario('default'))
  await page.getByLabel('E-mail', { exact: true }).fill('ana@kurio.dev')
  await page.getByLabel('Senha', { exact: true }).fill('Kurio@123')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(/carteiras/)
})

test('pagamento recusado preserva os itens no carrinho', async ({ page }) => {
  await boot(page)
  await login(page)
  await page.evaluate(() => window.__kurioMocks!.setScenario('payment-declined'))
  await toCheckout(page)
  await page.getByRole('button', { name: 'Confirmar compra', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Pagamento recusado' })).toBeVisible({
    timeout: 15_000,
  })
  await expect(page.getByRole('heading', { name: 'Pedido confirmado' })).toHaveCount(0)
  await page.goto('/carrinho')
  await expect(page.getByText('Emerald Ape #042', { exact: true }).first()).toBeVisible()
})

test('clique repetido em confirmar cria um único pedido', async ({ page }) => {
  await boot(page)
  await login(page)
  await toCheckout(page)
  const confirm = page.getByRole('button', { name: 'Confirmar compra', exact: true })
  await confirm.dblclick()
  await confirm.click({ force: true, trial: false }).catch(() => undefined)
  await expect(page.getByRole('heading', { name: 'Pedido confirmado' })).toBeVisible({
    timeout: 15_000,
  })
  const orders = await page.evaluate(async () => {
    const response = await fetch('/api/orders', {
      headers: { Authorization: `Bearer ${localStorage.getItem('kurio.token')}` },
    })
    return response.json()
  })
  expect(orders).toHaveLength(1)
})

test('pedido pendente sobrevive a desconexão e evento duplicado não regride', async ({ page }) => {
  await boot(page)
  await login(page)
  await page.evaluate(() => window.__kurioMocks!.setOrderDelay(60_000))
  await toCheckout(page)
  await page.getByRole('button', { name: 'Confirmar compra', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Pedido pendente' })).toBeVisible({
    timeout: 15_000,
  })
  const orderId = page.url().split('/pedido/')[1]
  await page.evaluate(() => window.__kurioMocks!.disconnectSocket())
  await page.evaluate((id) => window.__kurioMocks!.advanceOrder(id, 'confirmed'), orderId)
  await page.evaluate(() => window.__kurioMocks!.reconnectSocket())
  await expect(page.getByRole('heading', { name: 'Pedido confirmado' })).toBeVisible({
    timeout: 15_000,
  })
  // Terminal: um evento antigo (pending) chegando depois não pode regredir o estado.
  await page.evaluate(
    (id) =>
      window.__kurioMocks!.emit({
        type: 'order.updated',
        resource: { type: 'order', id },
        version: 1,
        payload: { status: 'pending' },
      } as never),
    orderId,
  )
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Pedido confirmado' })).toBeVisible()
  const orders = await page.evaluate(async () => {
    const response = await fetch('/api/orders', {
      headers: { Authorization: `Bearer ${localStorage.getItem('kurio.token')}` },
    })
    return response.json()
  })
  expect(orders).toHaveLength(1)
})

test('alteração de senha valida confirmação e aceita a nova senha no login', async ({ page }) => {
  await boot(page)
  await login(page)
  await page.goto('/perfil')
  await page.getByLabel('Senha atual', { exact: true }).fill('Kurio@123')
  await page.getByLabel('Nova senha', { exact: true }).fill('NovaSenha@1')
  await page.getByLabel('Confirmar nova senha', { exact: true }).fill('outra')
  await page.getByRole('button', { name: 'Salvar perfil' }).click()
  await expect(page.locator('#confirmPassword-error')).toBeVisible()
  await page.getByLabel('Confirmar nova senha', { exact: true }).fill('NovaSenha@1')
  await page.getByRole('button', { name: 'Salvar perfil' }).click()
  await expect(page.locator('#confirmPassword-error')).toHaveCount(0)
  await expect(page.getByText('Senha alterada.')).toBeVisible()
  await page.getByRole('button', { name: 'Sair', exact: true }).first().click()
  await page.goto('/entrar')
  await page.getByLabel('E-mail', { exact: true }).fill('ana@kurio.dev')
  await page.getByLabel('Senha', { exact: true }).fill('NovaSenha@1')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).not.toHaveURL(/entrar/)
})

test('skeleton aparece no carregamento lento e falha se recupera com nova tentativa', async ({
  page,
}) => {
  await boot(page)
  // Cenário persistido (sobrevive ao goto); latência fixa de 2,5 s por requisição.
  await page.evaluate(() => window.__kurioMocks!.setScenario('slow'))
  await page.goto('/?q=ape')
  await expect(page.getByRole('status', { name: 'Carregando' }).first()).toBeVisible()
  await expect(page.getByText('Emerald Ape #042').first()).toBeVisible({ timeout: 10_000 })
  await page.evaluate(() => window.__kurioMocks!.setScenario('http-500'))
  await page.goto('/?q=nomad')
  await expect(page.getByRole('button', { name: 'Tentar novamente' }).first()).toBeVisible({
    timeout: 15_000,
  })
  await page.evaluate(() => window.__kurioMocks!.setScenario('default'))
  await page.getByRole('button', { name: 'Tentar novamente' }).first().click()
  await expect(page.getByText('Violet Nomad #314').first()).toBeVisible()
})

test('navegação por teclado: skip link e foco preso no diálogo de login', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'modal de login é exclusivo do desktop')
  await boot(page)
  await page.reload()
  await expect(page.getByRole('link', { name: 'KURIO' }).first()).toBeVisible()
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: /pular para o conte/i })
  await expect(skip).toBeFocused()
  await page.keyboard.press('Enter')
  await page.goto('/entrar')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  for (let i = 0; i < 15; i++) {
    await page.keyboard.press('Tab')
    const inside = await dialog.evaluate((node) => node.contains(document.activeElement))
    expect(inside).toBe(true)
  }
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
})

test('login cabe inteiro na tela e /login leva para /entrar mantendo o destino', async ({
  page,
}) => {
  await boot(page)
  await page.goto('/login?redirect=/carteiras')
  await expect(page).toHaveURL(/\/entrar\?redirect=%2Fcarteiras/)
  const submit = page.getByRole('button', { name: 'Entrar', exact: true })
  await expect(submit).toBeVisible()
  const viewport = page.viewportSize()!
  for (const locator of [page.getByLabel('E-mail', { exact: true }), submit]) {
    const box = (await locator.boundingBox())!
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height)
  }
  if (viewport.width >= 768) {
    // O modal do desktop mostra as abas Entrar | Criar conta e o botão de fechar.
    await expect(page.getByRole('link', { name: 'Criar conta' })).toBeInViewport()
    await expect(page.getByRole('button', { name: 'Fechar' })).toBeInViewport()
  }
})

test('fechar o login vindo de área privada leva ao início, e de área pública volta para ela', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-desktop', 'O login é modal só no desktop')
  await boot(page)
  for (const start of ['/perfil', '/checkout', '/carteiras']) {
    await page.goto(start)
    await expect(page).toHaveURL(/\/entrar\?redirect=/)
    await page.getByRole('button', { name: 'Fechar' }).click()
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(page).toHaveURL(/\/$/)
  }
  await page.goto('/cadastro?redirect=%2Fcarteiras')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/\/$/)
  await page.goto('/entrar?redirect=%2Fnft%2Fnft-1')
  await page.getByRole('button', { name: 'Fechar' }).click()
  await expect(page).toHaveURL(/\/nft\/nft-1$/)
})

test('barra inferior do celular navega entre início, busca, carrinho e conta', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-mobile', 'Barra inferior existe só no celular')
  await boot(page)
  await login(page)
  await page.goto('/')
  const tabbar = page.getByRole('navigation', { name: 'Navegação inferior' })
  await tabbar.getByRole('button', { name: 'Buscar NFTs' }).click()
  await expect(page.getByRole('dialog', { name: 'Buscar NFTs' })).toBeVisible()
  await page.keyboard.press('Escape')
  await tabbar.getByRole('link', { name: 'Perfil' }).click()
  await expect(page).toHaveURL(/perfil/)
  await expect(tabbar.getByRole('link', { name: 'Perfil' })).toHaveClass(/active/)
  await page
    .getByRole('navigation', { name: 'Minha conta' })
    .getByRole('link', { name: 'Carteiras' })
    .click()
  await expect(page).toHaveURL(/carteiras/)
  await tabbar.getByRole('link', { name: /Carrinho/ }).click()
  await expect(page).toHaveURL(/carrinho/)
})
