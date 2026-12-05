import { expect, test } from '@playwright/test';
import { deactivateClient } from './support/accounts';
import { apiAs } from './support/api';
import { E2E_PASSWORD, uniqueTag } from './support/env';
import { confirmationCode, passwordResetLink } from './support/mailpit';
import { clientAccount, expectSignedInAs } from './support/session';

test.describe('visitor', () => {
  test('browses the showcase, searches the collection and opens a vehicle', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Ace Motors, página inicial' })).toBeVisible();

    await page.goto('/colecao');
    await page.getByRole('searchbox', { name: 'Buscar na coleção' }).fill('Stormbreaker');
    await expect(page.getByRole('link', { name: /Stormbreaker/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /Zipline S/ })).toHaveCount(0);

    await page.getByRole('link', { name: /Stormbreaker/ }).click();
    await expect(page.getByRole('heading', { name: 'Stormbreaker', level: 1 })).toBeVisible();
    await expect(page.getByRole('heading', { name: /avaliações/, level: 2 })).toBeVisible();

    // a galeria amplia a foto e fecha com Escape
    await page.getByRole('button', { name: 'Ampliar imagem 1 de 4' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  });

  test('filters the collection by vehicle type', async ({ page }) => {
    await page.goto('/colecao');
    await page.getByRole('button', { name: 'Tipo' }).click();
    await page.getByRole('option', { name: 'Motos' }).click();

    await expect(page).toHaveURL(/tipo=/);
    await expect(page.getByRole('link', { name: /Razor/ }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Stormbreaker/ })).toHaveCount(0);
  });

  test('is sent to the login when adding to the cart and comes back after it', async ({ page }) => {
    const account = clientAccount();

    await page.goto('/colecao/3');
    await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click();

    await expect(page).toHaveURL(/\/entrar\?redirect=/);
    await page.getByLabel('E-mail').fill(account.email);
    await page.getByLabel('Senha').fill(account.password);
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();

    await expect(page).toHaveURL(/\/colecao\/3$/);
  });

  test('sees the error for a wrong password', async ({ page }) => {
    await page.goto('/entrar');
    await page.getByLabel('E-mail').fill('ana@email.com');
    await page.getByLabel('Senha').fill('senha-errada');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();

    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page).toHaveURL(/\/entrar/);
  });

  test('pages that need a login send the visitor to it', async ({ page }) => {
    await page.goto('/pedidos');
    await expect(page).toHaveURL(/\/entrar/);

    await page.goto('/admin/painel');
    await expect(page).toHaveURL(/\/entrar/);
  });
});

// conta própria deste bloco: a recuperação troca a senha, e o cliente da rodada precisa da dele
test.describe('account recovery', () => {
  test.describe.configure({ mode: 'serial' });

  const email = `${uniqueTag().toLowerCase()}.recover@teste.com`;
  const newPassword = `${E2E_PASSWORD}Nova`;

  test.afterAll(async () => {
    // a senha é a nova se a recuperação chegou ao fim, ou a do cadastro se parou antes
    const probe = await apiAs(email, newPassword).catch(() => null);
    const password = probe ? newPassword : E2E_PASSWORD;

    await probe?.dispose();

    await deactivateClient({ email, password });
  });

  test('signing in before confirming the e-mail leads to the code screen', async ({
    page,
    request,
  }, testInfo) => {
    await page.goto('/cadastro');
    await page.getByLabel('Nome').fill('Recuperação E2E');
    await page.getByLabel('E-mail').fill(email);
    await page.getByLabel('Senha', { exact: true }).fill(E2E_PASSWORD);
    await page.getByLabel('Confirme a senha').fill(E2E_PASSWORD);
    await page.getByRole('button', { name: /criar conta/i }).click();
    await expect(page).toHaveURL(/\/verificar-email/);

    // a pessoa sai sem digitar o código e tenta entrar depois
    await page.goto('/entrar');
    await page.getByLabel('E-mail').fill(email);
    await page.getByLabel('Senha').fill(E2E_PASSWORD);
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();

    await expect(page).toHaveURL(/\/verificar-email/);

    // um código errado é recusado; a api aceita só 10 por hora a partir da mesma máquina,
    // então só o desktop testa (um por rodada)
    if (testInfo.project.name === 'chromium') {
      await page.getByLabel('Código de verificação').fill('000000');
      await page.getByRole('button', { name: /confirmar/i }).click();
      await expect(page.getByRole('alert')).toBeVisible();
    }

    await page.getByLabel('Código de verificação').fill(await confirmationCode(request, email));
    await page.getByRole('button', { name: /confirmar/i }).click();
    await expect(page).toHaveURL(/\/entrar/);
  });

  test('resets the password with the e-mailed link and signs in with the new one', async ({
    page,
    request,
  }) => {
    await page.goto('/esqueci-a-senha');
    await page.getByLabel('E-mail').fill(email);
    await page.getByRole('button', { name: 'Enviar link' }).click();

    const link = new URL(await passwordResetLink(request, email));

    await page.goto(`${link.pathname}${link.search}`);
    await page.getByLabel('Nova senha').fill(newPassword);
    await page.getByLabel('Confirme a senha').fill(newPassword);
    await page.getByRole('button', { name: 'Criar senha' }).click();

    await expect(page).toHaveURL(/\/entrar/);
    await page.getByLabel('E-mail').fill(email);
    await page.getByLabel('Senha').fill(newPassword);
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await expectSignedInAs(page, 'Recuperação');
  });
});
