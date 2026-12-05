import { Component, computed, inject, OnInit, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ConfirmService } from '../../core/confirm/confirm.service';
import { ErrorHandlerService } from '../../core/errors/error-handler.service';
import { ToastService } from '../../core/toast/toast.service';
import { FieldErrorComponent } from '../../shared/field-error/field-error.component';
import { COUPON_TYPE_LABELS, Coupon, CouponRequest, CouponType } from '../admin.models';
import { HasUnsavedChanges } from '../shared/unsaved-changes.guard';
import { CouponAdminService } from './coupon-admin.service';

const CODE_PATTERN = /^[A-Za-z0-9_-]{3,30}$/;
const PERCENTAGE_MAX = 100;

function positive(control: AbstractControl): ValidationErrors | null {
  const value = control.value;

  return value === null || value > 0 ? null : { positive: true };
}

// percentual acima de 100 daria desconto maior que o pedido
function percentageLimit(control: AbstractControl): ValidationErrors | null {
  const type = control.parent?.get('type')?.value;

  return type === 'PERCENTAGE' && control.value > PERCENTAGE_MAX ? { percentageMax: true } : null;
}

// as datas chegam como `yyyy-MM-dd`, que ordena igual ao calendário como texto
function expirationAfterStart(control: AbstractControl): ValidationErrors | null {
  const start = control.parent?.get('startDate')?.value;

  return start && control.value && control.value < start ? { beforeStart: true } : null;
}

/** Formulário de cupom do painel: criação, edição e exclusão. */
@Component({
  selector: 'am-coupon-form-page',
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent],
  templateUrl: './coupon-form.page.html',
  styleUrl: './coupon-form.page.scss',
})
export class CouponFormPage implements OnInit, HasUnsavedChanges {
  private readonly couponService = inject(CouponAdminService);
  private readonly authService = inject(AuthService);
  private readonly confirmService = inject(ConfirmService);
  private readonly toastService = inject(ToastService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly typeLabels = COUPON_TYPE_LABELS;
  protected readonly types = Object.keys(COUPON_TYPE_LABELS) as CouponType[];

  protected readonly couponId = Number(this.route.snapshot.paramMap.get('id')) || null;
  protected readonly loading = signal(false);
  protected readonly loadFailed = signal(false);
  protected readonly busy = signal(false);
  protected readonly errors = signal<string[]>([]);
  protected readonly canRemove = computed(() =>
    this.authService.hasPermission('ROLE_REMOVE_COUPON'),
  );

  protected readonly form = new FormGroup({
    code: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(CODE_PATTERN)],
    }),
    type: new FormControl<CouponType>('PERCENTAGE', { nonNullable: true }),
    value: new FormControl<number | null>(null, [Validators.required, positive, percentageLimit]),
    startDate: new FormControl('', { nonNullable: true, validators: Validators.required }),
    expirationDate: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, expirationAfterStart],
    }),
    maxUsage: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
  });

  ngOnInit(): void {
    const { type, value, startDate, expirationDate } = this.form.controls;

    // os limites dependem de outros campos, então são revalidados quando eles mudam
    type.valueChanges.subscribe(() => value.updateValueAndValidity());
    startDate.valueChanges.subscribe(() => expirationDate.updateValueAndValidity());

    if (this.couponId !== null) {
      this.load(this.couponId);
    }
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }

  protected uppercaseCode(): void {
    const { code } = this.form.controls;

    code.setValue(code.value.trim().toUpperCase());
  }

  protected save(): void {
    this.form.markAllAsTouched();

    if (this.form.invalid || this.busy() || this.loading() || this.loadFailed()) {
      return;
    }

    this.busy.set(true);
    this.errors.set([]);

    const body = this.buildRequest();
    const request =
      this.couponId === null
        ? this.couponService.create(body)
        : this.couponService.update(this.couponId, body);

    request.subscribe({
      next: (coupon) => {
        this.busy.set(false);
        this.toastService.show('Cupom salvo.');

        // salvo, então sair não deve perguntar
        this.form.markAsPristine();

        if (this.couponId === null) {
          void this.router.navigate(['/admin/cupons', coupon.id]);
        }
      },
      error: (error) => this.fail(error),
    });
  }

  protected async remove(): Promise<void> {
    if (this.couponId === null || this.busy()) {
      return;
    }

    const confirmed = await this.confirmService.ask({
      title: 'Excluir cupom',
      message: 'O cupom será excluído. Isso não pode ser desfeito.',
      confirmLabel: 'Excluir cupom',
      danger: true,
    });

    if (!confirmed) {
      return;
    }

    this.busy.set(true);
    this.errors.set([]);

    this.couponService.remove(this.couponId).subscribe({
      next: () => {
        this.busy.set(false);
        this.toastService.show('Cupom excluído.');
        this.form.markAsPristine();
        void this.router.navigate(['/admin/cupons']);
      },
      error: (error) => this.fail(error),
    });
  }

  private load(id: number): void {
    this.loading.set(true);

    this.couponService.get(id).subscribe({
      next: (coupon) => {
        this.fill(coupon);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.loadFailed.set(true);
        this.errorHandler.handle(error);
      },
    });
  }

  private fill(coupon: Coupon): void {
    this.form.patchValue({
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      startDate: coupon.startDate,
      expirationDate: coupon.expirationDate,
      maxUsage: coupon.maxUsage,
    });
    this.form.markAsPristine();
  }

  private buildRequest(): CouponRequest {
    const { code, type, value, startDate, expirationDate, maxUsage } = this.form.getRawValue();

    return {
      code: code.trim().toUpperCase(),
      type,
      value: value!,
      startDate,
      expirationDate,
      maxUsage: maxUsage!,
    };
  }

  private fail(error: unknown): void {
    this.busy.set(false);
    this.errors.set(this.errorHandler.messages(error));
    this.errorHandler.handle(error);
  }
}
