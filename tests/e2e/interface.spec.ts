import { expect, test } from '@playwright/test'

test('galeria tem zoom com foco preso e compra leva ao carrinho', async ({ page }) => {
  await page.goto('/nft/nft-1')
  await page.getByRole('button', { name: 'Ampliar imagem' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Ampliar imagem' })).toBeFocused()
  await page.getByRole('button', { name: 'COMPRAR', exact: true }).click()
  await expect(page).toHaveURL(/carrinho/)
  await expect(page.getByText('Emerald Ape #042', { exact: true }).first()).toBeVisible()
})

test('cadastro associa erro de confirmação ao campo', async ({ page }) => {
  await page.goto('/cadastro')
  await page.getByLabel('Nome de usuário', { exact: true }).fill('Novo Colecionador')
  await page.getByLabel('E-mail', { exact: true }).fill('novo@kurio.dev')
  await page.getByLabel('Senha', { exact: true }).fill('Kurio@123')
  await page.getByLabel('Confirmar senha', { exact: true }).fill('Diferente@123')
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click()
  await expect(page.getByLabel('Confirmar senha', { exact: true })).toHaveAttribute(
    'aria-invalid',
    'true',
  )
  await expect(page.getByText('As senhas não coincidem.')).toBeVisible()
})

test('perfil persiste avatar e carteira aceita ENS e rejeita endereço inválido', async ({
  page,
}) => {
  await page.goto('/entrar?redirect=%2Fperfil')
  await page.getByLabel('E-mail', { exact: true }).fill('ana@kurio.dev')
  await page.getByLabel('Senha', { exact: true }).fill('Kurio@123')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(/perfil/)
  await page.getByLabel('Nome de exibição', { exact: false }).fill('Ana Colecionadora')
  await page.getByLabel('Avatar', { exact: true }).setInputFiles('src/assets/nft-3-400.webp')
  await expect(page.getByAltText('Prévia do seu avatar')).toBeVisible()
  await page.getByRole('button', { name: 'Salvar perfil', exact: true }).click()
  await expect(page.getByText('Perfil atualizado.', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Nome de exibição', { exact: false })).toHaveValue(
    'Ana Colecionadora',
  )
  await expect(page.getByAltText('Prévia do seu avatar')).toBeVisible()
  await page.goto('/carteiras')
  await page.getByLabel('Endereço da carteira', { exact: false }).fill('invalido')
  await page.getByRole('button', { name: 'Salvar carteira', exact: true }).click()
  await expect(page.getByText('Endereço inválido para esta rede')).toBeVisible()
  await page.getByLabel('Endereço da carteira', { exact: false }).fill('ana.kurio.eth')
  await page.getByRole('button', { name: 'Salvar carteira', exact: true }).click()
  await expect(page.getByText('Carteira salva.', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Endereço da carteira', { exact: false })).toHaveValue(
    'ana.kurio.eth',
  )
})

test('cupom inválido fica associado ao campo e pode ser corrigido', async ({ page }) => {
  await page.goto('/nft/nft-1')
  await page.getByRole('button', { name: 'COMPRAR', exact: true }).click()
  await expect(page).toHaveURL(/carrinho/)
  await page.getByLabel('Código promocional').fill('INVALIDO')
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click()
  await expect(page.getByLabel('Código promocional')).toHaveAttribute('aria-invalid', 'true')
  await expect(page.locator('#coupon-error')).toContainText('Cupom inválido')
  await page.getByLabel('Código promocional').fill('KURIO10')
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Remover cupom KURIO10' })).toBeVisible()
  await page.getByRole('button', { name: 'Remover cupom KURIO10' }).click()
  await expect(page.getByRole('button', { name: 'Remover cupom KURIO10' })).not.toBeVisible()
})
