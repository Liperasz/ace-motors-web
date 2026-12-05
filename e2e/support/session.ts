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
export async function signIn(page: Page, account: Account, greeting: string): Promise<void> {
  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill(account.email);
  await page.getByLabel('Senha').fill(account.password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('button', { name: greeting, exact: true })).toBeVisible();
}

export function signInAsClient(page: Page): Promise<void> {
  return signIn(page, clientAccount(), 'Cliente');
}

export function signInAsAdmin(page: Page): Promise<void> {
  return signIn(page, ADMIN, 'Administrador');
}
