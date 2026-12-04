import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom, map, startWith } from 'rxjs';
import { AuthService } from '../core/auth/auth.service';
import { ConfirmService } from '../core/confirm/confirm.service';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { ToastService } from '../core/toast/toast.service';
import { FieldErrorComponent } from '../shared/field-error/field-error.component';
import { matchField, PASSWORD_MESSAGES, PASSWORD_VALIDATORS } from '../shared/validators';
import { ProfileService } from './profile.service';
import { PageHeadingComponent } from '../shared/page-heading/page-heading.component';

@Component({
  selector: 'am-profile-page',
  imports: [ReactiveFormsModule, FieldErrorComponent, PageHeadingComponent],
  templateUrl: './profile.page.html',
  styleUrl: './profile.page.scss',
})
export class ProfilePage {
  private readonly profileService = inject(ProfileService);
  private readonly authService = inject(AuthService);
  private readonly confirmService = inject(ConfirmService);
  private readonly toastService = inject(ToastService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder).nonNullable;

  private readonly profile = this.authService.profile;

  protected readonly dataForm = this.formBuilder.group({
    name: [
      this.profile()?.name ?? '',
      [Validators.required, Validators.minLength(2), Validators.maxLength(150)],
    ],
    email: [
      this.profile()?.email ?? '',
      [Validators.required, Validators.email, Validators.maxLength(255)],
    ],
    currentPassword: [''],
  });
  protected readonly passwordForm = this.formBuilder.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', PASSWORD_VALIDATORS],
    confirmPassword: ['', [Validators.required, matchField('newPassword')]],
  });
  protected readonly passwordMessages = Object.entries(PASSWORD_MESSAGES).map(([error, text]) => ({
    error,
    text,
  }));

  protected readonly isClient = computed(() => this.profile()?.userType === 'CLIENT');
  protected readonly emailChanged = toSignal(
    this.dataForm.controls.email.valueChanges.pipe(
      startWith(this.dataForm.controls.email.value),
      map((email) => email.trim() !== this.profile()?.email),
    ),
    { initialValue: false },
  );

  protected readonly savingData = signal(false);
  protected readonly savingPassword = signal(false);
  protected readonly deactivating = signal(false);
  protected readonly dataError = signal<string | null>(null);
  protected readonly passwordError = signal<string | null>(null);
  protected readonly deactivateError = signal<string | null>(null);

  constructor() {
    // a senha atual só é exigida quando o e-mail muda
    this.dataForm.controls.email.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      const control = this.dataForm.controls.currentPassword;

      control.setValidators(this.emailChanged() ? Validators.required : null);
      control.updateValueAndValidity();
    });

    // o matchField só roda quando o próprio campo muda, então revalida a confirmação junto
    this.passwordForm.controls.newPassword.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.passwordForm.controls.confirmPassword.updateValueAndValidity());
  }

  protected async saveData(): Promise<void> {
    if (this.savingData()) {
      return;
    }

    if (this.dataForm.invalid) {
      this.dataForm.markAllAsTouched();

      return;
    }

    const { name, email, currentPassword } = this.dataForm.getRawValue();
    const emailChanged = this.emailChanged();

    this.savingData.set(true);
    this.dataError.set(null);

    try {
      await firstValueFrom(
        this.profileService.update(
          emailChanged ? { name, email, currentPassword } : { name, email },
        ),
      );

      if (emailChanged) {
        await this.endSession('/entrar', 'E-mail alterado. Entre de novo com o endereço novo.');

        return;
      }

      await this.authService.loadProfile();
      this.toastService.show('Dados atualizados.');
    } catch (error) {
      this.dataError.set(this.errorHandler.messages(error)[0]);
    } finally {
      this.savingData.set(false);
    }
  }

  protected async savePassword(): Promise<void> {
    if (this.savingPassword()) {
      return;
    }

    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();

      return;
    }

    const { currentPassword, newPassword } = this.passwordForm.getRawValue();

    this.savingPassword.set(true);
    this.passwordError.set(null);

    try {
      await firstValueFrom(this.profileService.changePassword({ currentPassword, newPassword }));
      await this.endSession('/entrar', 'Senha alterada. Entre de novo com a senha nova.');
    } catch (error) {
      this.passwordError.set(this.errorHandler.messages(error)[0]);
    } finally {
      this.savingPassword.set(false);
    }
  }

  protected async deactivate(): Promise<void> {
    if (this.deactivating()) {
      return;
    }

    const confirmed = await this.confirmService.ask({
      title: 'Desativar conta',
      message:
        'Você terá 30 dias para mudar de ideia. Depois disso, seus dados pessoais são apagados.',
      confirmLabel: 'Desativar conta',
      danger: true,
    });

    if (!confirmed) {
      return;
    }

    this.deactivating.set(true);
    this.deactivateError.set(null);

    try {
      await firstValueFrom(this.profileService.deactivate());
      await this.endSession('/', 'Conta desativada. Sentiremos sua falta.');
    } catch (error) {
      // o 400 (pedido pago ou a caminho) traz a mensagem pronta da api
      this.deactivateError.set(this.errorHandler.messages(error)[0]);
    } finally {
      this.deactivating.set(false);
    }
  }

  private async endSession(path: string, message: string): Promise<void> {
    try {
      await this.authService.logout();
    } catch {
      // a revogação falhou, mas a sessão local precisa acabar de qualquer jeito
      this.authService.clearSession();
    }

    await this.router.navigate([path]);
    this.toastService.show(message);
  }
}
