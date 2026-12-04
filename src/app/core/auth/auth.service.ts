import { HttpClient, HttpParameterCodec, HttpParams } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { apiUrl } from '../api/api-url';
import { Profile, TokenResponse } from './auth.models';

// o codec padrão do Angular deixa passar caracteres como "+", que o servidor leria como espaço
class FormParameterCodec implements HttpParameterCodec {
  encodeKey(key: string): string {
    return encodeURIComponent(key);
  }

  encodeValue(value: string): string {
    return encodeURIComponent(value);
  }

  decodeKey(key: string): string {
    return decodeURIComponent(key);
  }

  decodeValue(value: string): string {
    return decodeURIComponent(value);
  }
}

const FORM_CODEC = new FormParameterCodec();

/** Sessão em memória: access token, perfil e permissões da pessoa autenticada. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly token = signal<string | null>(null);
  private readonly profileState = signal<Profile | null>(null);
  private refreshInFlight: Promise<boolean> | null = null;

  readonly profile = this.profileState.asReadonly();
  readonly isLoggedIn = computed(() => this.token() !== null);
  readonly authorities = computed(() => this.decodeAuthorities(this.token()));

  accessToken(): string | null {
    return this.token();
  }

  async login(email: string, password: string): Promise<Profile> {
    const body = new HttpParams({ encoder: FORM_CODEC })
      .set('grant_type', 'password')
      .set('username', email)
      .set('password', password);

    await this.requestToken(body);

    return this.loadProfile();
  }

  /** Renova o access token pelo cookie; chamadas simultâneas compartilham uma única requisição. */
  refresh(): Promise<boolean> {
    if (this.refreshInFlight) {
      return this.refreshInFlight;
    }

    const body = new HttpParams({ encoder: FORM_CODEC }).set('grant_type', 'refresh_token');

    this.refreshInFlight = this.requestToken(body)
      .then(() => true)
      .catch(() => {
        this.clearSession();

        return false;
      })
      .finally(() => {
        this.refreshInFlight = null;
      });

    return this.refreshInFlight;
  }

  async loadProfile(): Promise<Profile> {
    const profile = await firstValueFrom(this.http.get<Profile>(apiUrl('/me')));

    this.profileState.set(profile);

    return profile;
  }

  async logout(): Promise<void> {
    try {
      await firstValueFrom(
        this.http.post<void>(apiUrl('/oauth/revoke'), null, {
          headers: { Authorization: this.basicAuthorization() },
          withCredentials: true,
        }),
      );
    } finally {
      this.clearSession();
    }
  }

  clearSession(): void {
    this.token.set(null);
    this.profileState.set(null);
  }

  /** Verdadeiro quando a pessoa possui ao menos uma das permissões informadas. */
  hasPermission(...roles: string[]): boolean {
    const authorities = this.authorities();

    return roles.some((role) => authorities.includes(role));
  }

  private async requestToken(body: HttpParams): Promise<void> {
    const response = await firstValueFrom(
      this.http.post<TokenResponse>(apiUrl('/oauth/token'), body, {
        headers: { Authorization: this.basicAuthorization() },
        withCredentials: true,
      }),
    );

    this.token.set(response.access_token);
  }

  private basicAuthorization(): string {
    return 'Basic ' + btoa('angular:' + environment.clientSecret);
  }

  private decodeAuthorities(token: string | null): string[] {
    if (!token) {
      return [];
    }

    try {
      // o payload do JWT é base64url, então ajusta os caracteres antes do atob
      const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const claims = JSON.parse(atob(payload));

      return Array.isArray(claims.authorities) ? claims.authorities : [];
    } catch {
      return [];
    }
  }
}
