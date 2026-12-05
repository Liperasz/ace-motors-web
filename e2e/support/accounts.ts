import { APIRequestContext, request } from '@playwright/test';
import { apiAs } from './api';
import { API_URL, E2E_PASSWORD, uniqueTag } from './env';
import { confirmationCode } from './mailpit';
import { Account } from './session';

/**
 * Cliente novo e já confirmado, criado pela api (bastidor). Serve aos arquivos que mexem na
 * própria conta (senha, e-mail, desativação) sem atrapalhar o cliente da rodada.
 */
export async function createClient(label: string): Promise<Account & { name: string }> {
  const anonymous = await request.newContext({ baseURL: API_URL });
  const email = `${uniqueTag().toLowerCase()}.${label}@teste.com`;
  const name = `Cliente ${label}`;

  const registered = await anonymous.post('/auth/register', {
    data: { name, email, password: E2E_PASSWORD },
  });

  if (!registered.ok()) {
    throw new Error(`Cadastro pela api falhou para ${email}: ${registered.status()}`);
  }

  const code = await confirmationCode(anonymous, email);

  await anonymous.post('/auth/email-confirmation', { data: { email, code } });
  await anonymous.dispose();

  return { email, password: E2E_PASSWORD, name };
}

/** Desativa a conta (a api apaga os dados pessoais depois de 30 dias); ignora conta que não entra. */
export async function deactivateClient(account: Account): Promise<void> {
  const client = await apiAs(account.email, account.password).catch(() => null);

  if (!client) {
    console.warn(`Não deu para entrar como ${account.email} para desativar a conta.`);

    return;
  }

  const response = await client.delete('/me');

  if (!response.ok()) {
    console.warn(`A api recusou desativar ${account.email}: ${response.status()}`);
  }

  await client.dispose();
}

/** Endereço + carrinho + pedido + pagamento pela api; devolve o id do pedido. */
export async function placeOrder(
  client: APIRequestContext,
  productId: number,
  method: 'CREDIT_CARD' | 'PIX',
): Promise<number> {
  const address = await (
    await client.post('/me/addresses', {
      data: {
        street: 'Rua dos Testes',
        number: '1',
        neighborhood: 'Centro',
        city: 'Cascavel',
        state: 'PR',
        zipCode: '85800000',
      },
    })
  ).json();

  await client.post('/me/cart/items', { data: { productId, quantity: 1 } });

  const order = await (await client.post('/me/orders', { data: { addressId: address.id } })).json();
  const payment = await client.post(`/me/orders/${order.id}/payments`, {
    data: method === 'PIX' ? { method } : { method, cardNumber: '4111111111111111' },
  });

  if (!payment.ok()) {
    throw new Error(`Pagamento pela api falhou: ${payment.status()}`);
  }

  return order.id;
}

/** Passa o pedido pelos status, na ordem, como o administrador faria. */
export async function moveOrder(
  admin: APIRequestContext,
  orderId: number,
  statuses: string[],
): Promise<void> {
  for (const status of statuses) {
    const response = await admin.put(`/orders/${orderId}/status`, {
      data: { status, notes: `e2e: ${status}` },
    });

    if (!response.ok()) {
      throw new Error(`Pedido ${orderId} não foi para ${status}: ${response.status()}`);
    }
  }
}
