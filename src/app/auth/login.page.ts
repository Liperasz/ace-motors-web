import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiError } from '../core/api/api.models';
import { AuthService } from '../core/auth/auth.service';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { PageHeadingComponent } from '../shared/page-heading/page-heading.component';
import { AuthLayoutComponent } from './auth-layout.component';
import { FieldErrorComponent } from '../shared/field-error/field-error.component';

const INVALID_CREDENTIALS_MESSAGE = 'E-mail ou senha incorretos.';

const DEFAULT_LOCKOUT_SECONDS = 60;

const EMAIL_NOT_CONFIRMED_CODE = 'auth.email-not-confirmed';

@Component({
  selector: 'am-login-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    FieldErrorComponent,
    AuthLayoutComponent,
    PageHeadingComponent,
  ],
  templateUrl: './login.page.html',
})
export class LoginPage {
  private readonly destroyRef = inject(DestroyRef);
  private readonly authService = inject(AuthService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly remainingSeconds = signal(0);
  protected readonly locked = computed(() => this.remainingSeconds() > 0);
  protected readonly lockMessage = computed(() => {
    const seconds = this.remainingSeconds();
    const rest = String(seconds % 60).padStart(2, '0');

    return `Muitas tentativas. Tente de novo em ${Math.floor(seconds / 60)}:${rest}.`;
  });

  private timer: ReturnType<typeof setInterval> | undefined;

  constructor() {
    this.destroyRef.onDestroy(() => clearInterval(this.timer));
  }

  protected async submit(): Promise<void> {
    if (this.locked()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();

      return;
    }

    const { email, password } = this.form.getRawValue();

    this.submitting.set(true);
    this.errorMessage.set(null);

    try {
      await this.authService.login(email, password);
      await this.router.navigateByUrl(this.route.snapshot.queryParamMap.get('redirect') ?? '/');
    } catch (error) {
      if (this.isUnverified(error)) {
        // a senha estava certa, então a conta existe; só falta confirmar o e-mail
        await this.router.navigate(['/verificar-email'], {
          queryParams: { email, redirect: this.route.snapshot.queryParamMap.get('redirect') },
        });

        return;
      }

      this.errorMessage.set(this.messageFor(error));
    } finally {
      this.submitting.set(false);
    }
  }

  // o 403 do token vem quando a senha confere e o e-mail ainda não foi confirmado; se a api mandar
  // o código do erro, ele decide, para que outro 403 (conta bloqueada, por exemplo) mostre a mensagem
  private isUnverified(error: unknown): boolean {
    if (!(error instanceof HttpErrorResponse) || error.status !== 403) {
      return false;
    }

    const body: unknown = error.error;
    const codes = Array.isArray(body)
      ? (body as Partial<ApiError>[])
          .map((apiError) => apiError?.code)
          .filter((code): code is string => typeof code === 'string')
      : [];

    // enquanto a api não manda o código, todo 403 do token é a conta não confirmada
    return codes.length === 0 || codes.includes(EMAIL_NOT_CONFIRMED_CODE);
  }

  private messageFor(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 429) {
      this.startLockout(error);

      return '';
    }

    if (error instanceof HttpErrorResponse && error.status === 400) {
      const first: unknown = Array.isArray(error.error) ? error.error[0] : undefined;
      const userMessage = (first as { userMessage?: string } | undefined)?.userMessage;

      // lista de erros da api traz a mensagem pronta; qualquer outro 400 é credencial inválida
      return userMessage ?? INVALID_CREDENTIALS_MESSAGE;
    }

    return this.errorHandler.messages(error)[0];
  }

  // bloqueia o envio e conta os segundos do Retry-After, uma vez por segundo
  private startLockout(error: HttpErrorResponse): void {
    const header = Number(error.headers.get('Retry-After'));
    const seconds =
      Number.isFinite(header) && header > 0 ? Math.ceil(header) : DEFAULT_LOCKOUT_SECONDS;

    clearInterval(this.timer);
    this.remainingSeconds.set(seconds);

    this.timer = setInterval(() => {
      this.remainingSeconds.update((current) => current - 1);

      if (this.remainingSeconds() <= 0) {
        clearInterval(this.timer);
      }
    }, 1000);
  }
}
