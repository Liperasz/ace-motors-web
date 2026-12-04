/** Dados da pessoa autenticada, como retornados por `GET /me`. */
export interface Profile {
  id: number;
  name: string;
  email: string;
  userType: 'CLIENT' | 'ADMINISTRATOR';
  status: 'ACTIVE' | 'INACTIVE' | 'BLOCKED' | null;
  deactivatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Resposta de `POST /oauth/token`. */
export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  scope: string;
}
