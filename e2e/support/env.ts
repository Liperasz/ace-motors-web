import { environment } from '../../src/environments/environment.development';

/** Endereço da api, o mesmo que o site usa em desenvolvimento. */
export const API_URL = environment.apiUrl;

/** API HTTP do Mailpit, que guarda os e-mails enviados pela api em container. */
export const MAILPIT_URL = process.env['MAILPIT_URL'] ?? 'http://localhost:8025/api/v1';

/** Super administrador dos dados de exemplo da api (documentado no README dela). */
export const ADMIN = { email: 'admin@acemotors.com', password: 'senha12345' };

/** Senha das contas criadas pelos testes. */
export const E2E_PASSWORD = 'senhaE2e12345';

/** Arquivo com o e-mail e a senha do cliente criado pelo auth.setup.ts. */
export const AUTH = { clientAccount: 'e2e/.auth/client-account.json' };

/** Marca única da rodada, para os dados criados pelos testes não colidirem entre execuções. */
export function uniqueTag(): string {
  return `E2E${Date.now().toString(36).toUpperCase()}`;
}
