import { expect, Page, test } from '@playwright/test';
import { createClient, deactivateClient } from './support/accounts';
import { Account, expectSignedInAs, signIn } from './support/session';

// mexe nos dados da própria conta: usa um cliente só deste arquivo, que termina desativado
test.describe.configure({ mode: 'serial' });

let account: Account & { name: string };

test.beforeAll(async () => {
  account = await createClient('conta');
});

test.afterAll(async () => {
  await deactivateClient(account);
});

async function confirmDialog(page: Page, action: string): Promise<void> {
  await page.getByRole('dialog').getByRole('button', { name: action, exact: true }).click();
}

test('renames the account', async ({ page }) => {
  await signIn(page, account);
  await page.goto('/conta');
  await page.getByLabel('Nome').fill('Renomeado E2E');
  await page.getByRole('button', { name: 'Salvar dados' }).click();

  await expect(page.getByText('Dados atualizados.')).toBeVisible();
  await expectSignedInAs(page, 'Renomeado');
});

test('changes the password and signs in with the new one', async ({ page }) => {
  const newPassword = `${account.password}Nova`;

  await signIn(page, account);
  await page.goto('/conta');
  await page.getByLabel('Senha atual').fill(account.password);
  await page.getByLabel('Senha nova', { exact: true }).fill(newPassword);
  await page.getByLabel('Confirme a senha nova').fill(newPassword);
  await page.getByRole('button', { name: 'Alterar senha' }).click();
  await expect(page.getByRole('status').filter({ hasText: /senha/i })).toBeVisible();

  account.password = newPassword;
  await page.context().clearCookies();
  await signIn(page, account);
});

test('saves, renames and removes a card', async ({ page }) => {
  await signIn(page, account);
  await page.goto('/conta/pagamentos');
  await page.getByRole('button', { name: 'Adicionar forma de pagamento' }).click();
  await page.getByLabel('Tipo').selectOption({ label: 'Cartão de crédito' });
  await page.getByLabel('Apelido').fill('Cartão E2E');
  await page.getByLabel('Número do cartão').fill('4111 1111 1111 1111');
  await page.getByRole('button', { name: 'Salvar' }).click();

  await expect(page.getByText(/Cartão de crédito · Cartão E2E · .*1111/)).toBeVisible();

  await page.getByRole('button', { name: 'Renomear' }).click();
  await page.getByLabel('Novo apelido').fill('Cartão Principal');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText(/Cartão Principal/)).toBeVisible();

  await page.getByRole('button', { name: 'Excluir' }).click();
  await confirmDialog(page, 'Excluir');
  await expect(page.getByText(/Cartão Principal/)).toHaveCount(0);
});

test('changes the e-mail, is signed out and signs in with the new address', async ({ page }) => {
  const newEmail = account.email.replace('@', '.novo@');

  await signIn(page, account);
  await page.goto('/conta');
  await page.getByLabel('E-mail').fill(newEmail);
  // trocar o e-mail pede a senha atual
  await page.getByLabel('Senha atual').first().fill(account.password);
  await page.getByRole('button', { name: 'Salvar dados' }).click();

  await expect(page).toHaveURL(/\/entrar/);
  await expect(page.getByText('E-mail alterado. Entre de novo com o endereço novo.')).toBeVisible();

  account.email = newEmail;
  await signIn(page, account);
});

test('deactivates the account and reactivates it from the notice', async ({ page }) => {
  await signIn(page, account);
  await page.goto('/conta');
  await page.getByRole('button', { name: 'Desativar conta' }).click();
  await confirmDialog(page, 'Desativar conta');

  // a conta desativada ainda entra por 30 dias e mostra o aviso para reativar
  await expect(page).not.toHaveURL(/\/conta/);
  await signIn(page, account);
  await expect(page.getByText('Sua conta está desativada.', { exact: false })).toBeVisible();

  await page.getByRole('button', { name: 'Reativar' }).click();
  await expect(page.getByText('Sua conta está desativada.', { exact: false })).toHaveCount(0);
});
