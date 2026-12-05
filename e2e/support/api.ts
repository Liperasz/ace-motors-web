import { APIRequestContext, request } from '@playwright/test';
import { environment } from '../../src/environments/environment.development';
import { ADMIN, API_URL } from './env';

/**
 * Acesso direto à api, só para preparar e limpar dados dos testes. O que está sendo testado
 * passa sempre pela tela; isto aqui é o "bastidor".
 */
export async function apiAs(email: string, password: string): Promise<APIRequestContext> {
  const anonymous = await request.newContext({ baseURL: API_URL });
  const basic = Buffer.from(`angular:${environment.clientSecret}`).toString('base64');
  const response = await anonymous.post('/oauth/token', {
    headers: { Authorization: `Basic ${basic}` },
    form: { grant_type: 'password', username: email, password },
  });

  if (!response.ok()) {
    throw new Error(`Login na api falhou para ${email}: ${response.status()}`);
  }

  const { access_token: token } = (await response.json()) as { access_token: string };

  await anonymous.dispose();

  return request.newContext({
    baseURL: API_URL,
    extraHTTPHeaders: { Authorization: `Bearer ${token}` },
  });
}

export function apiAsAdmin(): Promise<APIRequestContext> {
  return apiAs(ADMIN.email, ADMIN.password);
}

/** Primeiro item de uma listagem paginada (`content`) ou de uma lista simples que casa com o filtro. */
export async function findOne<T>(
  api: APIRequestContext,
  path: string,
  match: (item: T) => boolean,
): Promise<T | undefined> {
  const body = (await (await api.get(path)).json()) as T[] | { content: T[] };
  const items = Array.isArray(body) ? body : body.content;

  return items.find(match);
}
