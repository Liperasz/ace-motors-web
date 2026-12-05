import { expect, test as setup } from '@playwright/test';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { AUTH, E2E_PASSWORD, uniqueTag } from './support/env';
import { confirmationCode } from './support/mailpit';
import { expectSignedInAs } from './support/session';

// cada rodada cria um cliente novo pelo cadastro do site: cobre o cadastro com confirmação
// e deixa os outros testes com uma conta limpa (sem carrinho, endereço ou pedido de rodadas antigas);
// a conta é desativada no fim, pelo cleanup.teardown.ts
setup(
  'client signs up, confirms the e-mail with the code and signs in',
  async ({ page, request }) => {
    const email = `${uniqueTag().toLowerCase()}@teste.com`;

    // uma rodada anterior que falhou no meio pode ter deixado o arquivo da conta antiga
    rmSync(AUTH.clientAccount, { force: true });

    await page.goto('/cadastro');
    await page.getByLabel('Nome').fill('Cliente E2E');
    await page.getByLabel('E-mail').fill(email);
    await page.getByLabel('Senha', { exact: true }).fill(E2E_PASSWORD);
    await page.getByLabel('Confirme a senha').fill(E2E_PASSWORD);
    await page.getByRole('button', { name: /criar conta/i }).click();

    await expect(page).toHaveURL(/\/verificar-email/);
    await page.getByLabel('Código de verificação').fill(await confirmationCode(request, email));
    await page.getByRole('button', { name: /confirmar/i }).click();

    // confirmado o e-mail, o site manda para o login
    await expect(page).toHaveURL(/\/entrar/);
    await page.getByLabel('E-mail').fill(email);
    await page.getByLabel('Senha').fill(E2E_PASSWORD);
    await page.getByRole('button', { name: /^entrar$/i }).click();

    await expect(page.getByRole('button', { name: 'Cliente', exact: true })).toBeVisible();
    mkdirSync('e2e/.auth', { recursive: true });
    writeFileSync(AUTH.clientAccount, JSON.stringify({ email, password: E2E_PASSWORD }));
  },
);
