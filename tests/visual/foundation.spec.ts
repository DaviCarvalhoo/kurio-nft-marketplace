import { expect, test } from '@playwright/test'

// Regressão de composição com o catálogo e a rede MSW reais.
test('início, detalhe, carrinho e pagamento mantêm a composição', async ({ page }) => {
  await page.goto('/')
  await page.waitForFunction(() => Boolean(window.__kurioMocks))
  await page.evaluate(() => window.__kurioMocks!.reset())
  await page.reload()
  await expect(page.locator('.nft-grid .nft-card')).toHaveCount(9)
  await page.evaluate(() => document.fonts.ready)
  await expect(page).toHaveScreenshot('inicio.png', { fullPage: false, animations: 'disabled' })
  await page.goto('/nft/nft-1')
  await expect(page.getByRole('heading', { name: 'Emerald Ape #042' })).toBeVisible()
  await expect(page.locator('.related .nft-card').first()).toBeVisible()
  await expect(page).toHaveScreenshot('detalhe.png', { fullPage: false, animations: 'disabled' })
  await page.getByRole('button', { name: 'COMPRAR', exact: true }).click()
  await expect(page).toHaveURL(/carrinho/)
  await expect(page.getByText('1.193 ETH', { exact: true })).toBeVisible()
  await expect(page).toHaveScreenshot('carrinho.png', { fullPage: false, animations: 'disabled' })
  await page.goto('/entrar?redirect=%2Fcheckout')
  await page.getByLabel('E-mail', { exact: true }).fill('ana@kurio.dev')
  await page.getByLabel('Senha', { exact: true }).fill('Kurio@123')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(/checkout/)
  await expect(page.getByRole('button', { name: 'Revisar compra' })).toBeVisible()
  await expect(page).toHaveScreenshot('pagamento.png', { fullPage: false, animations: 'disabled' })
})

test('páginas não perdem conteúdo em tablet e zoom de 200%', async ({ page }) => {
  for (const width of [768, 720]) {
    await page.setViewportSize({ width, height: 1000 })
    for (const path of ['/', '/nft/nft-1', '/carrinho', '/cadastro']) {
      await page.goto(path)
      await page.locator('main').waitFor()
      await page.evaluate(() => document.fonts.ready)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `${path} em ${width}px não pode rolar na horizontal`,
      ).toBe(true)
    }
  }
})
