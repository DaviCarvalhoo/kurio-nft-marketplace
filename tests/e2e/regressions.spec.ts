import { test, expect, type Page } from '@playwright/test'

async function boot(page: Page) {
  await page.goto('/')
  await page.waitForFunction(() => Boolean(window.__kurioMocks))
  await page.evaluate(async () => {
    await window.__kurioMocks!.reset()
  })
}

async function login(page: Page) {
  await page.goto('/entrar')
  await page.getByLabel('E-mail', { exact: true }).fill('ana@kurio.dev')
  await page.getByLabel('Senha', { exact: true }).fill('Kurio@123')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).not.toHaveURL(/entrar/)
}

async function signup(page: Page, name = 'colecionadora') {
  await page.goto('/cadastro')
  await page.getByLabel('Nome de usuário', { exact: true }).fill(name)
  await page.getByLabel('E-mail', { exact: true }).fill('nova@kurio.dev')
  await page.getByLabel('Senha', { exact: true }).fill('Kurio@123')
  await page.getByLabel('Confirmar senha', { exact: true }).fill('Kurio@123')
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click()
}

async function toCheckout(page: Page, coupon = false) {
  await page.goto('/nft/nft-1')
  await page.getByRole('button', { name: 'COMPRAR', exact: true }).click()
  await expect(page).toHaveURL(/carrinho/)
  if (coupon) {
    await page.getByLabel('Código promocional').fill('KURIO10')
    await page.getByRole('button', { name: 'Aplicar', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Remover cupom KURIO10' })).toBeVisible()
  }
  await page.goto('/checkout')
  await expect(page.getByRole('button', { name: 'Revisar compra' })).toBeVisible()
  await page.waitForFunction(() => window.__kurioRealtime?.connected)
}

async function review(page: Page) {
  await page.getByRole('button', { name: 'Conectar carteira', exact: true }).click()
  await page.getByRole('button', { name: 'Revisar compra' }).click()
  await expect(page.getByRole('dialog', { name: 'Revise sua compra' })).toBeVisible()
}

async function filters(page: Page, mobile: boolean) {
  if (mobile) {
    await page.getByRole('button', { name: 'Abrir filtros' }).click()
    return page.getByRole('dialog', { name: 'Filtrar NFTs' })
  }
  return page.getByRole('complementary', { name: 'Filtros' })
}

test('1: falha inicial do carrinho no checkout permite tentar novamente', async ({ page }) => {
  await boot(page)
  await login(page)
  await toCheckout(page)
  await page.evaluate(() => window.__kurioMocks!.setScenario('http-500'))
  await page.reload()
  const retry = page.getByRole('button', { name: 'Tentar novamente' }).first()
  await expect(retry).toBeVisible({ timeout: 15_000 })
  await expect(page.getByRole('status', { name: 'Carregando' })).toHaveCount(0)
  await page.evaluate(() => window.__kurioMocks!.setScenario('default'))
  await retry.click()
  await expect(page.getByRole('button', { name: 'Revisar compra' })).toBeEnabled()
})

test('2: detalhe por slug recebe preço e estoque em tempo real', async ({ page }) => {
  await boot(page)
  await page.goto('/nft/kurio-edition-1')
  await expect(page.getByRole('button', { name: 'COMPRAR', exact: true })).toBeEnabled()
  await page.waitForFunction(() => window.__kurioRealtime?.connected)
  await page.evaluate(() =>
    window.__kurioMocks!.emit({
      type: 'nft.updated',
      resource: { type: 'nft', id: 'nft-1' },
      payload: { priceEth: '7.55' },
    }),
  )
  await expect(page.locator('.detail-price')).toContainText('7.55 ETH')
  await page.evaluate(async () => {
    const nft = await (await fetch('/api/nfts/nft-1')).json()
    window.__kurioMocks!.emit({
      type: 'nft.updated',
      resource: { type: 'nft', id: 'nft-1' },
      payload: {
        editions: nft.editions.map((edition: { available: number }) => ({
          ...edition,
          available: 0,
        })),
      },
    })
  })
  await expect(page.getByRole('button', { name: 'COMPRAR', exact: true })).toBeDisabled()
  await expect(page.getByRole('status').filter({ hasText: 'Todas as edições' })).toBeAttached()
})

test('3: edição esgotada seleciona alternativa acessível pelo teclado', async ({ page }) => {
  await boot(page)
  await page.goto('/nft/nft-1')
  await expect(page.getByRole('radio', { name: '1/50', exact: true })).toHaveAttribute(
    'aria-checked',
    'true',
  )
  await page.waitForFunction(() => window.__kurioRealtime?.connected)
  await page.evaluate(() =>
    window.__kurioMocks!.emit({
      type: 'nft.updated',
      resource: { type: 'nft', id: 'nft-1' },
      payload: { available: 0 },
    }),
  )
  const alternative = page.getByRole('radio', { name: '1/10', exact: true })
  await expect(alternative).toHaveAttribute('aria-checked', 'true')
  await expect(alternative).toHaveAttribute('tabindex', '0')
  await expect(
    page.getByRole('status').filter({ hasText: 'A edição selecionada esgotou' }),
  ).toBeAttached()
  await page.getByRole('button', { name: 'Ampliar imagem' }).focus()
  await page.keyboard.press('Tab')
  await expect(alternative).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'ABERTA', exact: true })).toBeFocused()
})

test('4: sair da home cancela a busca pendente', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-mobile', 'Busca inline e barra inferior são mobile')
  await boot(page)
  await page.goto('/')
  await page.clock.install()
  await page.clock.pauseAt(new Date())
  await page.getByRole('textbox', { name: 'Buscar NFTs' }).fill('Emerald')
  await page
    .getByRole('navigation', { name: 'Navegação inferior' })
    .getByRole('link', { name: /Carrinho/ })
    .click()
  await expect(page).toHaveURL(/carrinho/)
  await page.clock.runFor(500)
  await expect(page).toHaveURL(/carrinho/)
})

test('5: cadastro rejeita 61 caracteres no usuário e aceita o limite de 60', async ({ page }) => {
  await boot(page)
  const errors: Error[] = []
  page.on('pageerror', (error) => errors.push(error))
  await signup(page, 'a'.repeat(61))
  await expect(page.locator('#auth-name-error')).toContainText('60 caracteres')
  await page.getByLabel('Nome de usuário', { exact: true }).fill('a'.repeat(60))
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click()
  await expect(page).not.toHaveURL(/cadastro/)
  expect(errors).toEqual([])
})

test('6: checkout sem carteira orienta cadastro e retoma a compra', async ({ page }) => {
  await boot(page)
  await signup(page)
  await expect(page).not.toHaveURL(/cadastro/)
  await toCheckout(page)
  await expect(page.getByRole('button', { name: 'Revisar compra' })).toBeDisabled()
  await expect(page.getByRole('status').filter({ hasText: 'Cadastre uma carteira' })).toBeVisible()
  await page.getByRole('link', { name: 'Cadastrar carteira', exact: true }).click()
  await page.locator('#primary-label').fill('Principal')
  await page.locator('#primary-address').fill('nova.eth')
  await page.getByRole('button', { name: 'Cadastrar carteira', exact: true }).click()
  await expect(page).toHaveURL(/checkout/)
  await expect(page.getByRole('button', { name: 'Revisar compra' })).toBeEnabled()
})

test('7: limpar filtros remove preço da URL e dos controles', async ({ page }, testInfo) => {
  await boot(page)
  await page.goto('/?minPrice=%220.03%22&maxPrice=%2210%22')
  const panel = await filters(page, testInfo.project.name === 'chromium-mobile')
  await expect(panel.getByRole('slider', { name: 'Preço mínimo' })).toHaveAttribute(
    'aria-valuenow',
    '0.03',
  )
  await expect(panel.getByRole('slider', { name: 'Preço máximo' })).toHaveAttribute(
    'aria-valuenow',
    '10',
  )
  await panel.getByRole('button', { name: 'Limpar filtros' }).click()
  await expect(page).not.toHaveURL(/minPrice|maxPrice/)
  await expect(panel.getByRole('slider', { name: 'Preço mínimo' })).toHaveAttribute(
    'aria-valuenow',
    '0.02',
  )
  await expect(panel.getByRole('slider', { name: 'Preço máximo' })).toHaveAttribute(
    'aria-valuenow',
    '12.3',
  )
})

test('8: histórico restaura o intervalo aplicado nos sliders', async ({ page }, testInfo) => {
  await boot(page)
  await page.goto('/')
  const mobile = testInfo.project.name === 'chromium-mobile'
  let panel = await filters(page, mobile)
  await panel.getByRole('slider', { name: 'Preço mínimo' }).focus()
  await page.keyboard.press('ArrowRight')
  await panel.getByRole('button', { name: 'Aplicar', exact: true }).click()
  await expect(page).toHaveURL(/minPrice/)
  if (mobile) await page.keyboard.press('Escape')
  await page.goBack()
  await expect(page).not.toHaveURL(/minPrice/)
  panel = await filters(page, mobile)
  await expect(panel.getByRole('slider', { name: 'Preço mínimo' })).toHaveAttribute(
    'aria-valuenow',
    '0.02',
  )
  if (mobile) await page.keyboard.press('Escape')
  await page.goForward()
  panel = await filters(page, mobile)
  await expect(panel.getByRole('slider', { name: 'Preço mínimo' })).toHaveAttribute(
    'aria-valuenow',
    '0.03',
  )
})

for (const submit of [false, true]) {
  test(`9: busca do drawer preserva filtros e ordenação por ${submit ? 'submit' : 'debounce'}`, async ({
    page,
  }, testInfo) => {
    await boot(page)
    await page.goto(
      '/?networks=%5B%22Ethereum%22%5D&collections=%5B%22Arte%20digital%22%5D&minPrice=%220.03%22&maxPrice=%2210%22&sort=price-asc&tab=new&page=2',
    )
    const before = new URL(page.url()).searchParams
    const trigger =
      testInfo.project.name === 'chromium-mobile'
        ? page
            .getByRole('navigation', { name: 'Navegação inferior' })
            .getByRole('button', { name: 'Buscar NFTs' })
        : page.getByRole('button', { name: 'Abrir busca' })
    await trigger.click()
    const dialog = page.getByRole('dialog', { name: 'Buscar NFTs' })
    await dialog.getByRole('textbox', { name: 'Buscar NFTs' }).fill('Emerald')
    if (submit) await dialog.getByRole('button', { name: 'Buscar', exact: true }).click()
    await expect(page).toHaveURL(/q=Emerald/)
    const after = new URL(page.url()).searchParams
    for (const key of ['networks', 'collections', 'minPrice', 'maxPrice', 'sort', 'tab']) {
      expect(after.get(key)).toBe(before.get(key))
    }
    expect(after.get('page') ?? '1').toBe('1')
  })
}

for (const coupon of [false, true]) {
  test(`10: recibo ${coupon ? 'explica desconto e cupom' : 'omite desconto sem cupom'}`, async ({
    page,
  }) => {
    await boot(page)
    await login(page)
    await toCheckout(page, coupon)
    await review(page)
    await page.getByRole('button', { name: 'Confirmar compra', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Pedido confirmado' })).toBeVisible({
      timeout: 15_000,
    })
    const summary = page.locator('.receipt-body .quote-summary')
    if (coupon) {
      await expect(summary).toContainText('KURIO10')
      await expect(summary.getByText(/Desconto/)).toBeVisible()
      await expect(summary.getByText('(-) 0.119 ETH', { exact: true })).toBeVisible()
      await expect(summary.locator('.quote-total')).toContainText('1.074 ETH')
    } else {
      await expect(summary.getByText(/Desconto|Cupom/)).toHaveCount(0)
    }
  })
}

test('11: busca mobile devolve foco ao acionador usado', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-mobile', 'Acionador inferior existe só no mobile')
  await boot(page)
  await page.goto('/')
  const trigger = page
    .getByRole('navigation', { name: 'Navegação inferior' })
    .getByRole('button', { name: 'Buscar NFTs' })
  for (const escape of [false, true]) {
    await trigger.click()
    const dialog = page.getByRole('dialog', { name: 'Buscar NFTs' })
    if (escape) await page.keyboard.press('Escape')
    else await dialog.getByRole('button', { name: 'Fechar' }).click()
    await expect(trigger).toBeFocused()
  }
})

test('12: fechar revisão restaura foco e mudança de preço aponta para recuperação', async ({
  page,
}) => {
  await boot(page)
  await login(page)
  await toCheckout(page)
  await review(page)
  await page
    .getByRole('dialog', { name: 'Revise sua compra' })
    .getByRole('button', { name: 'Fechar' })
    .click()
  const trigger = page.getByRole('button', { name: 'Revisar compra' })
  await expect(trigger).toBeFocused()
  await trigger.click()
  await page.evaluate(() =>
    window.__kurioMocks!.emit({
      type: 'nft.updated',
      resource: { type: 'nft', id: 'nft-1' },
      payload: { priceEth: '2.5' },
    }),
  )
  await expect(page.getByRole('dialog', { name: 'Revise sua compra' })).toBeHidden()
  await expect(trigger).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Aceitar novos valores' })).toBeFocused()
})

test('13: ambos os links do explorador expandem detalhes e movem foco', async ({ page }) => {
  await boot(page)
  await login(page)
  await toCheckout(page)
  await review(page)
  await page.getByRole('button', { name: 'Confirmar compra', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Pedido confirmado' })).toBeVisible({
    timeout: 15_000,
  })
  const details = page.locator('#explorador-simulado')
  const summary = details.locator('summary')
  for (const link of [
    page.getByRole('link', { name: 'Ver no explorador simulado' }),
    page.locator('.receipt-meta a'),
  ]) {
    await link.click()
    await expect(details).toHaveAttribute('open', '')
    await expect(summary).toBeFocused()
    await expect(details.getByText(/Transação simulada:/)).toBeVisible()
    await summary.click()
    await expect(details).not.toHaveAttribute('open', '')
  }
})

test('14: adicionar carteira secundária fica na seção e desaparece após cadastro', async ({
  page,
}) => {
  await boot(page)
  await login(page)
  await page.goto('/carteiras')
  await expect(page.getByRole('button', { name: 'Adicionar', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Adicionar carteira secundária', exact: true }).click()
  await page.locator('#secondary-label').fill('Secundária')
  await page.locator('#secondary-address').fill('secundaria.eth')
  await page.getByRole('button', { name: 'Cadastrar carteira', exact: true }).click()
  await expect(page.getByText('Carteira salva.', { exact: true })).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Adicionar carteira secundária', exact: true }),
  ).toHaveCount(0)
  await expect(
    page.locator('.secondary-wallet').getByRole('button', { name: 'Salvar carteira' }),
  ).toBeVisible()
})

test('pagamento segue o Figma: tipo de carteira em lista e ENS com sufixo .eth', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'no celular o perfil do colecionador fica recolhido no pagamento')
  await boot(page)
  await login(page)
  await toCheckout(page)
  const provider = page.getByLabel('Tipo de carteira', { exact: false })
  await expect(provider).toHaveJSProperty('tagName', 'SELECT')
  await expect(provider.locator('option:checked')).toHaveText('MetaMask')
  const ens = page.locator('#collector-ens')
  await ens.fill('ana colecionadora')
  await expect(ens).toHaveValue('anacolecionadora')
  await expect(page.locator('.ens-input span')).toHaveText('.eth')
  await ens.fill('ana!')
  await page.getByRole('button', { name: 'Conectar carteira', exact: true }).click()
  await page.getByRole('button', { name: 'Revisar compra' }).click()
  await expect(page.getByText('Use letras, números ou hífen no nome ENS.')).toBeVisible()
  await ens.fill('ana')
  await page.getByRole('button', { name: 'Revisar compra' }).click()
  await expect(page.getByRole('dialog', { name: 'Revise sua compra' })).toBeVisible()

  await page.goto('/perfil')
  const profileEns = page.locator('#profile-ens')
  await profileEns.fill('colecionadora.eth')
  await expect(profileEns).toHaveValue('colecionadora')
  await page.getByRole('button', { name: 'Salvar perfil', exact: true }).click()
  await expect(page.getByText('Perfil atualizado.', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.locator('#profile-ens')).toHaveValue('colecionadora')
})

test('destaque do início é um carrossel: avança sozinho, pontos trocam e pausa existe', async ({
  page,
}) => {
  await page.clock.install()
  await boot(page)
  await page.reload()
  const hero = page.getByRole('region', { name: 'NFTs em destaque' })
  const dots = hero.locator('.hero-dots button:not(.hero-pause)')
  await expect(dots).toHaveCount(3)
  await expect(dots.nth(0)).toHaveAttribute('aria-current', 'true')
  await page.mouse.move(0, 0)
  await page.clock.runFor(5100)
  await expect(dots.nth(1)).toHaveAttribute('aria-current', 'true')
  await expect(hero.locator('.hero-slide.is-active img').first()).toBeVisible()
  await dots.nth(2).click()
  await expect(dots.nth(2)).toHaveAttribute('aria-current', 'true')
  await page.mouse.move(0, 0)
  await page.clock.runFor(10_000)
  await expect(dots.nth(2)).toHaveAttribute('aria-current', 'true')
  await expect(hero.getByRole('button', { name: 'Retomar destaques' })).toBeAttached()
})
