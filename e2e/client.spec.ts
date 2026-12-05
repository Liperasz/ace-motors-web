import { APIRequestContext, expect, Page, test } from '@playwright/test';
import { apiAs, apiAsAdmin } from './support/api';
import { uniqueTag } from './support/env';
import { clientAccount, signInAsClient } from './support/session';

// a jornada do cliente criado no auth.setup.ts, na ordem em que uma pessoa compraria
test.describe.configure({ mode: 'serial' });

// veículo barato e com estoque nos dados de exemplo; a compra é cancelada no fim
const PRODUCT = { id: 8, name: 'Zipline S' };
const VALID_CARD = '4111 1111 1111 1111';

let admin: APIRequestContext;
let coupon: { id: number; code: string };

function today(offsetDays = 0): string {
  const date = new Date(Date.now() + offsetDays * 86_400_000);

  return date.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

async function addToCart(page: Page): Promise<void> {
  await page.goto(`/colecao/${PRODUCT.id}`);
  await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click();
  await expect(page.getByRole('link', { name: /Carrinho \(\d+\)/ })).toBeVisible();
}

// do carrinho até o pedido criado, parando na etapa de pagamento
async function checkoutUntilPayment(page: Page, couponCode?: string): Promise<void> {
  await page.goto('/carrinho');
  await page.getByRole('link', { name: 'Finalizar compra' }).click();

  await expect(page.getByRole('heading', { name: 'Para onde levamos?' })).toBeVisible();
  await page.getByRole('radio').first().check();
  await page.getByRole('button', { name: 'Continuar' }).click();

  await expect(page.getByRole('heading', { name: 'Tem um cupom?' })).toBeVisible();

  if (couponCode) {
    await page.getByLabel('Código do cupom (opcional)').fill(couponCode);
    await page.getByRole('button', { name: 'Aplicar' }).click();
    await expect(page.getByText('Desconto de')).toBeVisible();
    await page.getByRole('button', { name: 'Continuar' }).click();
  } else {
    await page.getByRole('button', { name: /sem cupom/i }).click();
  }

  await expect(page.getByRole('heading', { name: 'Confira antes de confirmar' })).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(page.getByRole('heading', { name: 'Pagamento' })).toBeVisible();
}

test.beforeAll(async () => {
  admin = await apiAsAdmin();

  // cupom próprio da rodada, para não gastar os cupons dos dados de exemplo
  const response = await admin.post('/coupons', {
    data: {
      code: uniqueTag(),
      type: 'PERCENTAGE',
      value: 10,
      startDate: today(),
      expirationDate: today(30),
      maxUsage: 5,
    },
  });

  expect(response.ok()).toBe(true);
  coupon = await response.json();
});

test.beforeEach(async ({ page }) => {
  await signInAsClient(page);
});

test.afterAll(async () => {
  // devolve o estoque: pedido pago não volta pela tela do cliente, só pela do administrador
  const account = clientAccount();
  const client = await apiAs(account.email, account.password);
  const orders = (await (await client.get('/me/orders')).json()) as {
    content: { id: number; status: string }[];
  };

  for (const order of orders.content.filter((item) => item.status === 'PAID')) {
    await admin.put(`/orders/${order.id}/status`, {
      data: { status: 'SHIPPED', notes: 'e2e: limpeza' },
    });
    await admin.put(`/orders/${order.id}/status`, {
      data: { status: 'CANCELLED', notes: 'e2e: limpeza' },
    });
  }

  // cupom já usado não pode ser apagado (o pedido aponta para ele): fica desativado
  const removed = await admin.delete(`/coupons/${coupon.id}`);

  if (!removed.ok()) {
    // a api lê um booleano puro no corpo
    await admin.put(`/coupons/${coupon.id}/active`, {
      data: 'false',
      headers: { 'Content-Type': 'application/json' },
    });
  }

  await client.dispose();
  await admin.dispose();
});

test('saves and removes a vehicle from the favorites', async ({ page }) => {
  await page.goto(`/colecao/${PRODUCT.id}`);
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('button', { name: 'Guardado' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await page.goto('/conta/favoritos');
  await expect(page.getByRole('main')).toContainText(PRODUCT.name);

  await page.goto(`/colecao/${PRODUCT.id}`);
  await page.getByRole('button', { name: 'Guardado' }).click();
  await expect(page.getByRole('button', { name: 'Guardar' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );

  await page.goto('/conta/favoritos');
  await expect(page.getByRole('main')).not.toContainText(PRODUCT.name);
});

test('adds a delivery address', async ({ page }) => {
  await page.goto('/conta/enderecos');
  await page.getByRole('button', { name: 'Adicionar endereço' }).click();
  await page.getByLabel('Rua').fill('Rua dos Testes');
  await page.getByLabel('Número').fill('42');
  await page.getByLabel('Bairro').fill('Centro');
  await page.getByLabel('Cidade').fill('Cascavel');
  await page.getByLabel('Estado').selectOption('PR');
  await page.getByLabel('CEP').fill('85800000');
  await page.getByRole('button', { name: 'Salvar endereço' }).click();

  await expect(page.getByRole('main')).toContainText('Rua dos Testes, 42');
});

test('adds and removes a phone', async ({ page }) => {
  await page.goto('/conta/telefones');
  await page.getByRole('button', { name: 'Adicionar telefone' }).click();
  await page.getByLabel('Telefone com DDD').fill('45988887777');
  await page.getByRole('button', { name: 'Salvar telefone' }).click();
  await expect(page.getByRole('main')).toContainText('(45) 98888-7777');

  await page.getByRole('button', { name: 'Excluir' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Excluir' }).click();
  await expect(page.getByRole('main')).not.toContainText('(45) 98888-7777');
});

test('changes the quantity in the cart and empties it', async ({ page }) => {
  await addToCart(page);
  await page.goto('/carrinho');

  await page.getByRole('button', { name: 'Aumentar quantidade' }).click();
  await expect(page.getByRole('spinbutton', { name: 'Quantidade' })).toHaveValue('2');
  await page.getByRole('button', { name: 'Diminuir quantidade' }).click();
  await expect(page.getByRole('spinbutton', { name: 'Quantidade' })).toHaveValue('1');

  await page.getByRole('button', { name: 'Esvaziar carrinho' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /esvaziar/i })
    .click();
  await expect(page.getByRole('link', { name: 'Carrinho', exact: true })).toBeVisible();
});

test('refuses an unknown coupon at checkout', async ({ page }) => {
  await addToCart(page);
  await page.goto('/finalizar-compra');
  await page.getByRole('radio').first().check();
  await page.getByRole('button', { name: 'Continuar' }).click();

  await page.getByLabel('Código do cupom (opcional)').fill('NAOEXISTE123');
  await page.getByRole('button', { name: 'Aplicar' }).click();

  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByText('Desconto de')).toHaveCount(0);
});

test('buys with a coupon and PIX, then cancels the order', async ({ page }) => {
  // o carrinho ainda tem o veículo do teste do cupom recusado
  await checkoutUntilPayment(page, coupon.code);

  await page.getByRole('radio', { name: 'PIX' }).check();
  await page.getByRole('button', { name: /^Pagar/ }).click();
  await expect(page.getByText('Código PIX')).toBeVisible();

  await page.getByRole('link', { name: 'Ver meu pedido' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Pedido');
  await expect(page.getByRole('main')).toContainText('Desconto');

  await page.getByRole('button', { name: 'Cancelar pedido' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /cancelar pedido/i })
    .click();
  await expect(page.getByRole('main')).toContainText('Cancelado');
});

test('buys with a credit card and sees the order as paid', async ({ page }) => {
  await addToCart(page);
  await checkoutUntilPayment(page);

  await page.getByRole('radio', { name: 'Cartão de crédito' }).check();
  await page.getByLabel('Número do cartão').fill(VALID_CARD);
  await page.getByRole('button', { name: /^Pagar/ }).click();

  await expect(page).toHaveURL(/\/pedidos\/\d+/);
  await expect(page.getByRole('main')).toContainText('Pago');

  await page.goto('/pedidos');
  await expect(page.getByRole('main')).toContainText('Pago');
});

test('keeps the session after a reload', async ({ page }) => {
  await page.goto('/conta');
  await page.reload();

  await expect(page.getByRole('heading', { name: 'Minha conta' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cliente', exact: true })).toBeVisible();
});
