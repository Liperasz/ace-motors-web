import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ErrorHandlerService } from '../../core/errors/error-handler.service';
import { ToastService } from '../../core/toast/toast.service';
import { FieldErrorComponent } from '../../shared/field-error/field-error.component';
import { PASSWORD_MESSAGES, PASSWORD_VALIDATORS } from '../../shared/validators';
import { Administrator } from '../admin.models';
import { HasUnsavedChanges } from '../shared/unsaved-changes.guard';
import { AdministratorService } from './administrator.service';

/** Formulário de administrador do painel; a senha só existe na criação. */
@Component({
  selector: 'am-administrator-form-page',
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent],
  templateUrl: './administrator-form.page.html',
  styleUrl: './administrator-form.page.scss',
})
export class AdministratorFormPage implements OnInit, HasUnsavedChanges {
  private readonly administratorService = inject(AdministratorService);
  private readonly toastService = inject(ToastService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly passwordMessages = Object.entries(PASSWORD_MESSAGES).map(([error, text]) => ({
    error,
    text,
  }));

  protected readonly administratorId = Number(this.route.snapshot.paramMap.get('id')) || null;
  protected readonly loading = signal(false);
  protected readonly loadFailed = signal(false);
  protected readonly busy = signal(false);
  protected readonly errors = signal<string[]>([]);

  protected readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2), Validators.maxLength(150)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(255)],
    }),
    password: new FormControl('', { nonNullable: true, validators: PASSWORD_VALIDATORS }),
    superAdmin: new FormControl(false, { nonNullable: true }),
  });

  ngOnInit(): void {
    if (this.administratorId === null) {
      return;
    }

    // na edição a senha não muda, então o controle desligado deixa de entrar na validação
    this.form.controls.password.disable();
    this.load(this.administratorId);
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }

  protected save(): void {
    this.form.markAllAsTouched();

    if (this.form.invalid || this.busy() || this.loading() || this.loadFailed()) {
      return;
    }

    this.busy.set(true);
    this.errors.set([]);

    const { name, email, superAdmin } = this.form.getRawValue();
    const request =
      this.administratorId === null
        ? this.administratorService.create({
            name: name.trim(),
            email: email.trim(),
            password: this.form.controls.password.value,
            superAdmin,
          })
        : this.administratorService.update(this.administratorId, {
            name: name.trim(),
            email: email.trim(),
            superAdmin,
          });

    request.subscribe({
      next: (administrator) => {
        this.busy.set(false);
        this.toastService.show('Administrador salvo.');

        // salvo, então sair não deve perguntar
        this.form.markAsPristine();

        if (this.administratorId === null) {
          void this.router.navigate(['/admin/administradores', administrator.id]);
        }
      },
      error: (error) => {
        this.busy.set(false);
        this.errors.set(this.errorHandler.messages(error));
        this.errorHandler.handle(error);
      },
    });
  }

  private load(id: number): void {
    this.loading.set(true);

    this.administratorService.get(id).subscribe({
      next: (administrator) => {
        this.fill(administrator);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.loadFailed.set(true);
        this.errorHandler.handle(error);
      },
    });
  }

  private fill(administrator: Administrator): void {
    this.form.patchValue({
      name: administrator.name,
      email: administrator.email,
      superAdmin: administrator.superAdmin,
    });
    this.form.markAsPristine();
  }
}
