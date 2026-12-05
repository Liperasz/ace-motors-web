import { HttpClient } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../core/api/api-url';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { ToastService } from '../core/toast/toast.service';
import { PageHeadingComponent } from '../shared/page-heading/page-heading.component';
import { AuthLayoutComponent } from './auth-layout.component';
import { FieldErrorComponent } from '../shared/field-error/field-error.component';

// intervalo entre reenvios para a pessoa não clicar sem parar; a api não informa prazo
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
  protected readonly remainingSeconds = signal(0);
  protected readonly cooling = computed(() => this.remainingSeconds() > 0);
  protected readonly resendLabel = computed(() => {
    const seconds = this.remainingSeconds();
    const rest = String(seconds % 60).padStart(2, '0');

    return seconds > 0
      ? `Reenviar código em ${Math.floor(seconds / 60)}:${rest}`
      : 'Reenviar código';
  });

  private timer: ReturnType<typeof setInterval> | undefined;

  constructor() {
    this.destroyRef.onDestroy(() => clearInterval(this.timer));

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
    if (this.submitting() || !this.email) {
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
    } finally {
      this.submitting.set(false);
    }
  }

  protected async resend(): Promise<void> {
    if (this.cooling() || this.resending() || !this.email) {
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
      this.startCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      this.errorMessage.set(this.errorHandler.messages(error)[0]);
    } finally {
      this.resending.set(false);
    }
  }

  // conta os segundos uma vez por segundo, igual ao bloqueio da tela de login
  private startCooldown(seconds: number): void {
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
