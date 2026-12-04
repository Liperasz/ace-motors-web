import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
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
import { matchField, PASSWORD_MESSAGES, PASSWORD_VALIDATORS } from '../shared/validators';

@Component({
  selector: 'am-reset-password-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    FieldErrorComponent,
    AuthLayoutComponent,
    PageHeadingComponent,
  ],
  templateUrl: './reset-password.page.html',
})
export class ResetPasswordPage {
  private readonly http = inject(HttpClient);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token');
  protected readonly expiredMessage = 'Este link venceu ou já foi usado. Peça um novo.';
  protected readonly form = inject(FormBuilder).nonNullable.group({
    password: ['', PASSWORD_VALIDATORS],
    confirmPassword: ['', [Validators.required, matchField('password')]],
  });
  protected readonly passwordMessages = Object.entries(PASSWORD_MESSAGES).map(([error, text]) => ({
    error,
    text,
  }));
  protected readonly submitting = signal(false);
  protected readonly invalidLink = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  constructor() {
    // o matchField só roda quando o próprio campo muda, então revalida a confirmação junto
    this.form.controls.password.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.form.controls.confirmPassword.updateValueAndValidity());
  }

  protected async submit(): Promise<void> {
    if (this.submitting()) {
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
        this.http.post<void>(apiUrl('/auth/password-reset'), {
          token: this.token,
          newPassword: this.form.controls.password.value,
        }),
      );

      this.toastService.show('Senha criada. Agora é só entrar.');
      await this.router.navigate(['/entrar']);
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 400) {
        this.invalidLink.set(true);
      } else {
        this.errorMessage.set(this.errorHandler.messages(error)[0]);
      }
    } finally {
      this.submitting.set(false);
    }
  }
}
