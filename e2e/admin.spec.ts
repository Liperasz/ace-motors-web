import { APIRequestContext, expect, Page, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { moveOrder, placeOrder } from './support/accounts';
import { apiAs, apiAsAdmin } from './support/api';
import { E2E_PASSWORD, uniqueTag } from './support/env';
import { clientAccount, signInAsAdmin } from './support/session';

// o painel administrativo do começo ao fim; tudo que é criado aqui é removido no próprio teste
test.describe.configure({ mode: 'serial' });

const PRODUCT_ID = 8; // Zipline S, barato e com estoque
const tag = uniqueTag();
let admin: APIRequestContext;

test.beforeAll(async () => {
  admin = await apiAsAdmin();
});

// rede de segurança: se um teste falhar no meio, apaga o que ele criou com a marca desta rodada
test.afterAll(async () => {
  const leftovers: { path: string; match: (item: Record<string, unknown>) => boolean }[] = [
    { path: `/products?name=${tag}&size=100`, match: (item) => String(item['name']).includes(tag) },
    { path: '/categories?size=100', match: (item) => String(item['name']).includes(tag) },
    { path: `/coupons?code=${tag}&size=100`, match: (item) => item['code'] === tag },
  ];

  for (const { path, match } of leftovers) {
    const body = await (await admin.get(path)).json();
    const items = (Array.isArray(body) ? body : body.content) as Record<string, unknown>[];
    const resource = path.split('?')[0];

    for (const item of items.filter(match)) {
      await admin.delete(`${resource}/${item['id']}`);
    }
  }

  // administrador não é apagado, só desativado
  const admins = (await (await admin.get('/administrators?size=100')).json()) as {
    content: { id: number; email: string; status: string }[];
  };

  for (const item of admins.content.filter(
    (entry) => entry.email.startsWith(tag.toLowerCase()) && entry.status === 'ACTIVE',
  )) {
    await admin.delete(`/administrators/${item.id}`);
  }

  await admin.dispose();
});

test.beforeEach(async ({ page }) => {
  await signInAsAdmin(page);
});

// o dialog de status do pedido e do produto: escolhe o status novo e escreve a observação
async function changeStatus(page: Page, status: string, notes: string): Promise<void> {
  const dialog = page.getByRole('dialog');

  await dialog.getByLabel('Novo status').selectOption({ label: status });
  await dialog.getByLabel('Observação').fill(notes);
  await dialog.getByRole('button', { name: 'Confirmar' }).click();
  await expect(dialog).toBeHidden();
}

async function confirmDialog(page: Page, action: RegExp): Promise<void> {
  await page.getByRole('dialog').getByRole('button', { name: action }).click();
}

test('dashboard shows the period totals, the category legend and downloads the PDF', async ({
  page,
}) => {
  await page.goto('/admin/painel?from=2026-01-01&to=2026-12-31');

  await expect(page.getByRole('heading', { name: 'Painel', level: 1 })).toBeVisible();
  await expect(page.getByText('Faturamento')).toBeVisible();

  // cada linha de "Vendas por produto" tem o total preenchido
  const totals = page.locator('am-data-table tbody tr td:last-child');

  await expect(totals.first()).toHaveText(/R\$/);
  expect(await totals.allTextContents()).not.toContain('');

  await expect(page.locator('.legend__item').first()).toBeVisible();

  const download = page.waitForEvent('download');

  await page.getByRole('button', { name: 'Baixar PDF' }).click();
  expect((await download).suggestedFilename()).toBe('sales-2026-01-01-2026-12-31.pdf');

  // com o refresh do token corrigido na api, o administrador continua dentro depois do F5
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Painel', level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Administrador', exact: true })).toBeVisible();
});

test('creates a product with specs and an image, edits it and deletes it', async ({ page }) => {
  const name = `Ace ${tag}`;

  await page.goto('/admin/produtos/novo');
  await page.getByLabel('Nome', { exact: true }).fill(name);
  await page.getByLabel('Frase curta mostrada sob o nome').fill('Veículo criado pelo teste e2e');
  await page.getByLabel('Descrição completa').fill('Texto longo do veículo de teste.');
  await page.getByLabel('Preço (R$)').fill('12345');
  await page.getByLabel('Estoque').fill('3');
  await page.getByLabel('Tipo de veículo').selectOption({ label: 'Micromobilidade' });
  await page.getByRole('checkbox', { name: 'Elétricos' }).check();

  // o tipo escolhido traz os rótulos de costume da ficha técnica; só faltam os valores
  const values = page.getByRole('textbox', { name: 'Valor', exact: true });

  await expect(values.first()).toBeVisible();

  for (const value of await values.all()) {
    await value.fill('teste e2e');
  }
  await page.getByRole('button', { name: 'Salvar produto' }).click();

  // salvo, o formulário vira a edição e libera as imagens
  await expect(page.getByRole('heading', { name: 'Editar produto' })).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles('e2e/fixtures/vehicle.webp');
  await page.getByRole('button', { name: 'Enviar imagens' }).click();
  await expect(page.getByRole('button', { name: 'Excluir imagem 1' })).toBeVisible();

  await page.getByLabel('Preço (R$)').fill('23456');
  await page.getByRole('button', { name: 'Salvar produto' }).click();
  await expect(page.getByRole('status').filter({ hasText: /salv/i })).toBeVisible();

  await page.goto(`/admin/produtos?name=${encodeURIComponent(name)}`);
  await expect(page.getByRole('row', { name: new RegExp(name) })).toContainText('23.456');

  await page
    .getByRole('row', { name: new RegExp(name) })
    .getByRole('link', { name: 'Editar' })
    .click();
  await page.getByRole('button', { name: 'Excluir produto' }).click();
  await confirmDialog(page, /excluir/i);

  await expect(page).toHaveURL(/\/admin\/produtos(\?|$)/);
  await page.goto(`/admin/produtos?name=${encodeURIComponent(name)}`);
  await expect(page.getByRole('row', { name: new RegExp(name) })).toHaveCount(0);
});

test('creates, renames and deletes a category', async ({ page }) => {
  const name = `Categoria ${tag}`;

  await page.goto('/admin/categorias/nova');
  await page.getByLabel('Nome').fill(name);
  await page.getByLabel('Descrição').fill('Criada pelo teste e2e');
  await page.getByRole('radio', { name: 'Tecnologia' }).check();
  await page.getByLabel('Ordem').fill('99');
  await page.getByRole('button', { name: 'Salvar categoria' }).click();

  // salva e continua na edição da categoria nova
  await expect(page).toHaveURL(/\/admin\/categorias\/\d+$/);
  await page.getByLabel('Nome').fill(`${name} 2`);
  await page.getByRole('button', { name: 'Salvar categoria' }).click();
  await expect(page.getByRole('status').filter({ hasText: /salv/i })).toBeVisible();

  await page.goto('/admin/categorias');
  await expect(page.getByRole('row', { name: new RegExp(`${name} 2`) })).toBeVisible();
  await page
    .getByRole('row', { name: new RegExp(`${name} 2`) })
    .getByRole('button', { name: 'Excluir' })
    .click();
  await confirmDialog(page, /excluir/i);
  await expect(page.getByRole('row', { name: new RegExp(name) })).toHaveCount(0);
});

test('creates a coupon, turns it off in the list and deletes it', async ({ page }) => {
  await page.goto('/admin/cupons/novo');
  await page.getByLabel('Código').fill(tag);
  await page.getByLabel('Tipo').selectOption({ label: 'Valor fixo' });
  await page.getByRole('spinbutton', { name: 'Valor (R$)' }).fill('500');
  await page.getByLabel('Início').fill('2026-01-01');
  await page.getByLabel('Validade').fill('2026-12-31');
  await page.getByLabel('Limite de usos').fill('3');
  await page.getByRole('button', { name: 'Salvar cupom' }).click();
  await expect(page.getByRole('status').filter({ hasText: /salv/i })).toBeVisible();

  await page.goto('/admin/cupons');
  const row = page.getByRole('row', { name: new RegExp(tag) });

  await expect(row).toContainText('Valor fixo');
  const toggle = page.getByRole('switch', { name: `Ativo: ${tag}` });

  await toggle.click();
  await confirmDialog(page, /desativar/i);
  await expect(toggle).toHaveAttribute('aria-checked', 'false');

  // a linha da tabela abre a edição
  await row.getByRole('cell', { name: tag, exact: true }).click();
  await page.getByRole('button', { name: 'Excluir cupom' }).click();
  await confirmDialog(page, /excluir/i);
  await expect(page).toHaveURL(/\/admin\/cupons(\?|$)/);
  await expect(page.getByRole('row', { name: new RegExp(tag) })).toHaveCount(0);
});

test('moves a paid order to shipped and then cancels it', async ({ page }) => {
  // bastidor: o cliente da rodada compra pela api e paga com cartão
  const account = clientAccount();
  const client = await apiAs(account.email, account.password);
  const address = await (
    await client.post('/me/addresses', {
      data: {
        street: 'Rua do Admin',
        number: '7',
        neighborhood: 'Centro',
        city: 'Cascavel',
        state: 'PR',
        zipCode: '85800000',
      },
    })
  ).json();

  await client.post('/me/cart/items', { data: { productId: PRODUCT_ID, quantity: 1 } });
  const order = await (await client.post('/me/orders', { data: { addressId: address.id } })).json();
  const payment = await client.post(`/me/orders/${order.id}/payments`, {
    data: { method: 'CREDIT_CARD', cardNumber: '4111111111111111' },
  });

  expect(payment.ok()).toBe(true);
  await client.dispose();

  await page.goto(`/admin/pedidos/${order.id}`);
  await expect(page.getByRole('region', { name: 'Dados' })).toContainText('Pago');

  await page.getByRole('button', { name: 'Alterar status' }).click();
  await changeStatus(page, 'A caminho', 'Enviado pelo teste e2e');
  await expect(page.getByRole('region', { name: 'Dados' })).toContainText('A caminho');
  await expect(page.getByRole('region', { name: 'Histórico de status' })).toContainText(
    'Enviado pelo teste e2e',
  );

  // pedido a caminho pode ser cancelado pelo administrador (extravio), com estorno
  await page.getByRole('button', { name: 'Alterar status' }).click();
  await changeStatus(page, 'Cancelado', 'Cancelado pelo teste e2e');
  await expect(page.getByRole('region', { name: 'Dados' })).toContainText('Cancelado');
});

test('blocks and unblocks a client', async ({ page }) => {
  const account = clientAccount();

  await page.goto(`/admin/clientes?email=${encodeURIComponent(account.email)}`);
  await page
    .getByRole('row', { name: new RegExp(account.email) })
    .getByRole('cell', { name: account.email })
    .click();

  await page.getByRole('button', { name: 'Bloquear cliente' }).click();
  await changeStatusOrConfirm(page, 'Bloqueado pelo teste e2e');
  await expect(page.getByRole('region', { name: 'Dados' })).toContainText('Bloqueado');

  await page.getByRole('button', { name: 'Desbloquear cliente' }).click();
  await changeStatusOrConfirm(page, 'Desbloqueado pelo teste e2e');
  await expect(page.getByRole('region', { name: 'Dados' })).toContainText('Ativo');
});

// bloquear e desbloquear abrem o dialog de status já com o status novo escolhido; falta a observação
async function changeStatusOrConfirm(page: Page, notes: string): Promise<void> {
  const dialog = page.getByRole('dialog');

  await dialog.getByLabel('Observação').fill(notes);
  await dialog.getByRole('button', { name: 'Confirmar' }).click();
  await expect(dialog).toBeHidden();
}

test('creates an administrator and deactivates it', async ({ page }) => {
  const email = `${tag.toLowerCase()}@acemotors.com`;

  await page.goto('/admin/administradores/novo');
  await page.getByLabel('Nome').fill(`Admin ${tag}`);
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(E2E_PASSWORD);
  await page.getByRole('button', { name: 'Salvar administrador' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Administrador salvo.' })).toBeVisible();

  await page.goto('/admin/administradores');
  const row = page.getByRole('row', { name: new RegExp(email) });

  await expect(row).toContainText('Ativo');
  await row.getByRole('button', { name: 'Desativar' }).click();
  await confirmDialog(page, /desativar/i);
  await expect(row).toContainText('Desativado');
});

test('lists the reviews of a product', async ({ page }) => {
  await page.goto('/admin/avaliacoes');
  // a busca é um combobox: escolhe pelo teclado, como faria quem não usa mouse
  const search = page.getByRole('combobox', { name: 'Produto' });

  await search.fill('Stormbreaker');
  await expect(page.getByRole('option', { name: /Stormbreaker/ })).toBeVisible();
  await search.press('ArrowDown');
  await search.press('Enter');
  await expect(page).toHaveURL(/productId=3/);

  await expect(page.getByRole('main').last()).toContainText('Ana S');
});

test('confirms the receipt of a PIX payment', async ({ page }) => {
  // bastidor: o cliente da rodada compra com PIX, que fica aguardando o administrador
  const account = clientAccount();
  const client = await apiAs(account.email, account.password);
  const orderId = await placeOrder(client, PRODUCT_ID, 'PIX');

  await client.dispose();

  await page.goto(`/admin/pedidos/${orderId}`);
  await expect(page.getByRole('region', { name: 'Dados' })).toContainText('Aguardando pagamento');

  await page.getByRole('button', { name: 'Confirmar recebimento' }).click();
  await confirmDialog(page, /confirmar recebimento/i);
  await expect(page.getByRole('region', { name: 'Dados' })).toContainText('Pago');

  // devolve o estoque: pago só sai pelo caminho a caminho → cancelado
  await moveOrder(admin, orderId, ['SHIPPED', 'CANCELLED']);
});

test('takes a product off the collection and brings it back', async ({
  page,
  browser,
  baseURL,
}) => {
  // produto dos dados de exemplo: o produto que já mudou de status não pode mais ser excluído
  // (o histórico aponta para ele), então o teste não cria um; no fim ele volta a ficar ativo
  const product = { id: 10, name: 'Altitude 300' };

  try {
    await page.goto(`/admin/produtos?name=${encodeURIComponent(product.name)}`);

    const row = page.getByRole('row', { name: new RegExp(product.name) });

    await row.getByRole('button', { name: 'Status' }).click();
    await changeStatus(page, 'Inativo', 'Desativado pelo teste e2e');
    await expect(row).toContainText('Inativo');

    // inativo some da coleção para quem não é administrador
    const visitor = await browser.newContext({ baseURL });
    const visitorPage = await visitor.newPage();

    await visitorPage.goto(`/colecao/${product.id}`);
    // a página de não encontrado aparece sem trocar o endereço da barra
    await expect(
      visitorPage.getByRole('heading', { name: /saiu da nossa coleção/, level: 1 }),
    ).toBeVisible();
    await visitor.close();

    await row.getByRole('button', { name: 'Status' }).click();
    await changeStatus(page, 'Ativo', 'Reativado pelo teste e2e');
    await expect(row).toContainText('Ativo');
  } finally {
    const current = await (await admin.get(`/products/${product.id}`)).json();

    if (current.status !== 'ACTIVE') {
      await admin.put(`/products/${product.id}/status`, {
        data: { status: 'ACTIVE', notes: 'e2e: limpeza' },
      });
    }
  }
});

test('reorders and deletes the images of a product', async ({ page }) => {
  // bastidor: produto com duas imagens, criado pela api e excluído no fim
  const categories = (await (await admin.get('/categories?size=100')).json()) as {
    content: { id: number; name: string }[];
  };
  const type = categories.content.find((category) => category.name === 'Micromobilidade')!;
  const product = await (
    await admin.post('/products', {
      data: {
        name: `Ace Galeria ${tag}`,
        description: 'Produto de teste e2e',
        price: 1000,
        stockQuantity: 1,
        categoryIds: [type.id],
        specs: [],
      },
    })
  ).json();
  const image = readFileSync('e2e/fixtures/vehicle.webp');

  for (const altText of ['primeira', 'segunda']) {
    await admin.post(`/products/${product.id}/images`, {
      multipart: { file: { name: 'vehicle.webp', mimeType: 'image/webp', buffer: image }, altText },
    });
  }

  await page.goto(`/admin/produtos/${product.id}`);

  const images = page.locator('[data-image]');

  await expect(images).toHaveCount(2);
  const [first, second] = await images.evaluateAll((items) =>
    items.map((item) => item.getAttribute('data-image')),
  );

  // a segunda imagem vira capa e depois a antiga capa é excluída
  await images.first().getByRole('button', { name: 'Mover para a direita' }).click();
  await expect(images.first()).toHaveAttribute('data-image', second!);
  await expect(images.first()).toContainText('Capa');

  await page.getByRole('button', { name: 'Excluir imagem 2' }).click();
  await confirmDialog(page, /excluir/i);
  await expect(images).toHaveCount(1);
  await expect(page.locator(`[data-image="${first}"]`)).toHaveCount(0);

  expect((await admin.delete(`/products/${product.id}`)).ok()).toBe(true);
});
