import { APIRequestContext, expect, test } from '@playwright/test';
import { createClient, deactivateClient, moveOrder, placeOrder } from './support/accounts';
import { apiAs, apiAsAdmin } from './support/api';
import { uniqueTag } from './support/env';
import { Account, signIn, signInAsAdmin } from './support/session';

// depois da entrega: o cliente avalia e pede devolução; o administrador aprova e modera a avaliação
test.describe.configure({ mode: 'serial' });

const PRODUCT = { id: 8, name: 'Zipline S' };
const comment = `Chegou impecável (${uniqueTag()})`;

let admin: APIRequestContext;
let account: Account;
let orderId: number;

test.beforeAll(async () => {
  admin = await apiAsAdmin();
  account = await createClient('posvenda');

  // bastidor: compra paga com cartão e entregue pelo administrador
  const client = await apiAs(account.email, account.password);

  orderId = await placeOrder(client, PRODUCT.id, 'CREDIT_CARD');
  await client.dispose();
  await moveOrder(admin, orderId, ['SHIPPED', 'DELIVERED']);
});

test.afterAll(async () => {
  // se a moderação não chegou a remover a avaliação, remove aqui
  const body = (await (await admin.get(`/products/${PRODUCT.id}/reviews?size=100`)).json()) as {
    reviews: { content: { id: number; comment: string | null }[] };
  };

  for (const review of body.reviews.content.filter((item) => item.comment === comment)) {
    await admin.delete(`/reviews/${review.id}`, { data: { reason: 'e2e: limpeza' } });
  }

  await deactivateClient(account);
  await admin.dispose();
});

test('client reviews a delivered vehicle and the review shows on its page', async ({ page }) => {
  await signIn(page, account);
  await page.goto(`/pedidos/${orderId}`);
  await expect(page.getByRole('main')).toContainText('Entregue');

  await page.getByRole('button', { name: 'Avaliar' }).click();

  const dialog = page.getByRole('dialog');

  await expect(dialog.getByRole('heading', { name: /Avaliar/ })).toBeVisible();
  await dialog.getByRole('radio', { name: '5 estrelas' }).click();
  await dialog.getByLabel('Comentário (opcional)').fill(comment);
  await dialog.getByRole('button', { name: /enviar|salvar|publicar/i }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Editar avaliação' })).toBeVisible();

  await page.goto(`/colecao/${PRODUCT.id}`);
  await expect(page.getByRole('main')).toContainText(comment);
});

test('client asks to return the delivered order', async ({ page }) => {
  await signIn(page, account);
  await page.goto(`/pedidos/${orderId}`);

  await page.getByRole('button', { name: 'Solicitar devolução' }).click();
  await page.getByLabel('Conte o motivo da devolução').fill('Teste e2e: mudei de ideia.');
  await page.getByRole('button', { name: 'Enviar pedido de devolução' }).click();

  await expect(page.getByRole('main')).toContainText('Devolução solicitada');
});

test('administrator approves the return', async ({ page }) => {
  await signInAsAdmin(page);
  await page.goto(`/admin/pedidos/${orderId}`);
  await expect(page.getByRole('region', { name: 'Dados' })).toContainText('Devolução solicitada');

  await page.getByRole('button', { name: 'Alterar status' }).click();

  const dialog = page.getByRole('dialog');

  await dialog.getByLabel('Novo status').selectOption({ label: 'Devolvido' });
  await dialog.getByLabel('Observação').fill('Devolução aprovada pelo teste e2e');
  await dialog.getByRole('button', { name: 'Confirmar' }).click();

  await expect(page.getByRole('region', { name: 'Dados' })).toContainText('Devolvido');
});

test('administrator removes the review with a reason', async ({ page }) => {
  await signInAsAdmin(page);
  await page.goto(`/admin/avaliacoes?productId=${PRODUCT.id}`);

  const review = page.locator('article').filter({ hasText: comment });

  await review.getByRole('button', { name: /remover/i }).click();

  const dialog = page.getByRole('dialog');

  await dialog.getByLabel('Motivo').fill('Moderação do teste e2e');
  await dialog.locator('[data-submit]').click();

  await expect(page.locator('article').filter({ hasText: comment })).toHaveCount(0);
});
