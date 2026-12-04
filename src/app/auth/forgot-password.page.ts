import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../core/api/api-url';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { PageHeadingComponent } from '../shared/page-heading/page-heading.component';
import { AuthLayoutComponent } from './auth-layout.component';
import { FieldErrorComponent } from '../shared/field-error/field-error.component';

@Component({
  selector: 'am-forgot-password-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    FieldErrorComponent,
    AuthLayoutComponent,
    PageHeadingComponent,
  ],
  templateUrl: './forgot-password.page.html',
})
export class ForgotPasswordPage {
  private readonly http = inject(HttpClient);
  private readonly errorHandler = inject(ErrorHandlerService);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });
  protected readonly submitting = signal(false);
  protected readonly sent = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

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
        this.http.post<void>(apiUrl('/auth/password-recovery'), this.form.getRawValue()),
      );
      this.sent.set(true);
    } catch (error) {
      // qualquer 4xx recebe a mesma resposta, para nunca revelar se o e-mail existe
      if (error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500) {
        this.sent.set(true);
      } else {
        this.errorMessage.set(this.errorHandler.messages(error)[0]);
      }
    } finally {
      this.submitting.set(false);
    }
  }
}
