import { expect, test } from '@playwright/test'

// Baselines definitivas serão produzidas com a composição da Fase 2.
test('fundação não apresenta overflow em início, detalhe e carrinho', async ({ page }) => {
  for (const path of ['/', '/nft/nft-1', '/carrinho']) {
    await page.goto(path)
    await page.locator('main').waitFor()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})
