import { HttpClient } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../core/api/api-url';
import { Countdown, formatClock, retryAfterSeconds } from '../core/errors/countdown';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { ToastService } from '../core/toast/toast.service';
import { PageHeadingComponent } from '../shared/page-heading/page-heading.component';
import { AuthLayoutComponent } from './auth-layout.component';
import { FieldErrorComponent } from '../shared/field-error/field-error.component';

// intervalo entre reenvios depois de um envio que deu certo; num 429 vale o prazo que a api mandar
const RESEND_COOLDOWN_SECONDS = 60;

@Component({
  selector: 'am-verify-email-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    FieldErrorComponent,
    AuthLayoutComponent,
    PageHeadingComponent,
  ],
  templateUrl: './verify-email.page.html',
  styleUrl: './verify-email.page.scss',
})
export class VerifyEmailPage {
  private readonly destroyRef = inject(DestroyRef);
  private readonly http = inject(HttpClient);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly query = inject(ActivatedRoute).snapshot.queryParamMap;

  // e-mail e redirect vêm na url para a tela sobreviver a um F5
  protected readonly email = this.query.get('email');
  protected readonly redirect = this.query.get('redirect');
  protected readonly form = inject(FormBuilder).nonNullable.group({
    code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });
  protected readonly submitting = signal(false);
  protected readonly resending = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  // cada botão tem a própria espera: a api limita códigos errados e reenvios separadamente (429)
  protected readonly confirmWait = new Countdown(this.destroyRef);
  protected readonly resendWait = new Countdown(this.destroyRef);
  protected readonly confirmLabel = computed(() =>
    this.confirmWait.active()
      ? `Tente de novo em ${formatClock(this.confirmWait.remaining())}`
      : 'Confirmar e-mail',
  );
  protected readonly resendLabel = computed(() =>
    this.resendWait.active()
      ? `Reenviar código em ${formatClock(this.resendWait.remaining())}`
      : 'Reenviar código',
  );

  constructor() {
    // quem cola o código do e-mail pode trazer espaço ou hífen ("123 456"); só os dígitos contam
    this.form.controls.code.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        const digits = value.replace(/\D/g, '').slice(0, 6);

        if (digits !== value) {
          this.form.controls.code.setValue(digits, { emitEvent: false });
        }
      });
  }

  protected async submit(): Promise<void> {
    if (this.submitting() || this.confirmWait.active() || !this.email) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();

      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    try {
      await firstValueFrom(
        this.http.post<void>(apiUrl('/auth/email-confirmation'), {
          email: this.email,
          code: this.form.controls.code.value,
        }),
      );

      this.toastService.show('E-mail confirmado. Agora é só entrar.');
      // a conta já existe, então basta o login; o redirect segue para o destino original
      await this.router.navigate(['/entrar'], { queryParams: { redirect: this.redirect } });
    } catch (error) {
      this.errorMessage.set(this.errorHandler.messages(error)[0]);
      this.waitIfLimited(error, this.confirmWait);
    } finally {
      this.submitting.set(false);
    }
  }

  protected async resend(): Promise<void> {
    if (this.resendWait.active() || this.resending() || !this.email) {
      return;
    }

    this.resending.set(true);
    this.errorMessage.set(null);

    try {
      // a api sempre responde 204, mesmo para e-mail desconhecido; o limite de envios é só do lado dela
      await firstValueFrom(
        this.http.post<void>(apiUrl('/auth/email-confirmation/resend'), { email: this.email }),
      );

      this.toastService.show('Enviamos um novo código para o seu e-mail.');
      this.resendWait.start(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      this.errorMessage.set(this.errorHandler.messages(error)[0]);
      this.waitIfLimited(error, this.resendWait);
    } finally {
      this.resending.set(false);
    }
  }

  // num 429 a api diz quanto esperar (Retry-After); o botão fica travado por esse tempo
  private waitIfLimited(error: unknown, wait: Countdown): void {
    const seconds = retryAfterSeconds(error);

    if (seconds !== null) {
      wait.start(seconds);
    }
  }
}
