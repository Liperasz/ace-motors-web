import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../core/api/api-url';
import { AuthService } from '../core/auth/auth.service';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { PageHeadingComponent } from '../shared/page-heading/page-heading.component';
import { AuthLayoutComponent } from './auth-layout.component';
import { FieldErrorComponent } from '../shared/field-error/field-error.component';
import { matchField, PASSWORD_MESSAGES, PASSWORD_VALIDATORS } from '../shared/validators';

@Component({
  selector: 'am-register-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    FieldErrorComponent,
    AuthLayoutComponent,
    PageHeadingComponent,
  ],
  templateUrl: './register.page.html',
})
export class RegisterPage {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    password: ['', PASSWORD_VALIDATORS],
    confirmPassword: ['', [Validators.required, matchField('password')]],
  });
  protected readonly passwordMessages = Object.entries(PASSWORD_MESSAGES).map(([error, text]) => ({
    error,
    text,
  }));
  protected readonly submitting = signal(false);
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

    const { name, email, password } = this.form.getRawValue();

    this.submitting.set(true);
    this.errorMessage.set(null);

    try {
      await firstValueFrom(
        this.http.post<void>(apiUrl('/auth/register'), { name, email, password }),
      );
    } catch (error) {
      // o 409 (e-mail já cadastrado) traz a mensagem pronta da api
      this.errorMessage.set(this.errorHandler.messages(error)[0]);
      this.submitting.set(false);

      return;
    }

    try {
      await this.authService.login(email, password);
      await this.router.navigateByUrl(this.route.snapshot.queryParamMap.get('redirect') ?? '/');
    } catch {
      // a conta já existe; só o login automático falhou
      await this.router.navigate(['/entrar'], { queryParamsHandling: 'preserve' });
    } finally {
      this.submitting.set(false);
    }
  }
}
