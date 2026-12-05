import { expect, Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ADMIN, AUTH } from './env';

export interface Account {
  email: string;
  password: string;
}

/** Conta de cliente criada pelo auth.setup.ts nesta rodada. */
export function clientAccount(): Account {
  return JSON.parse(readFileSync(AUTH.clientAccount, 'utf8')) as Account;
}

/**
 * Entra pela tela de login. Cada teste entra de novo, em vez de reaproveitar uma sessão salva:
 * o refresh token da api é trocado a cada uso, então um cookie salvo só vale uma vez.
 */
export async function signIn(page: Page, account: Account): Promise<void> {
  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill(account.email);
  await page.getByLabel('Senha').fill(account.password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  // vale no desktop e no celular (onde o nome fica dentro do menu): o login saiu da tela de entrar
  await expect(page).not.toHaveURL(/\/entrar/);
}

export function signInAsClient(page: Page): Promise<void> {
  return signIn(page, clientAccount());
}

export function signInAsAdmin(page: Page): Promise<void> {
  return signIn(page, ADMIN);
}

/**
 * Confere quem está logado pelo cabeçalho. No desktop o primeiro nome é o botão da conta; no
 * celular ele fica no menu recolhido, então abre o menu, confere a saudação e fecha.
 */
export async function expectSignedInAs(page: Page, firstName: string): Promise<void> {
  const menu = page.getByRole('button', { name: 'Abrir menu' });

  if (await menu.isVisible()) {
    await menu.click();
    await expect(page.getByText(`Olá, ${firstName}`, { exact: true }).first()).toBeVisible();
    await page.keyboard.press('Escape');

    return;
  }

  await expect(page.getByRole('button', { name: firstName, exact: true })).toBeVisible();
}
