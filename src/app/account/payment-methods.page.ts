import { Component, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ConfirmService } from '../core/confirm/confirm.service';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { FieldErrorComponent } from '../shared/field-error/field-error.component';
import { cardNumber } from '../shared/validators';
import { PaymentMethod, SavedPaymentMethod } from './account.models';
import { PaymentMethodService } from './payment-method.service';
import { PageHeadingComponent } from '../shared/page-heading/page-heading.component';

const PAGE_SIZE = 10;

const TYPE_LABELS: Record<PaymentMethod, string> = {
  CREDIT_CARD: 'Cartão de crédito',
  DEBIT_CARD: 'Cartão de débito',
  PIX: 'PIX',
};

@Component({
  selector: 'am-payment-methods-page',
  imports: [ReactiveFormsModule, FieldErrorComponent, PageHeadingComponent],
  templateUrl: './payment-methods.page.html',
  styleUrl: './payment-methods.page.scss',
})
export class PaymentMethodsPage implements OnInit {
  private readonly paymentMethodService = inject(PaymentMethodService);
  private readonly confirmService = inject(ConfirmService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly formBuilder = inject(FormBuilder).nonNullable;

  protected readonly types = Object.entries(TYPE_LABELS).map(([value, label]) => ({
    value: value as PaymentMethod,
    label,
  }));
  protected readonly form = this.formBuilder.group({
    type: ['CREDIT_CARD' as PaymentMethod],
    nickname: ['', [Validators.required, Validators.maxLength(50)]],
    data: ['', [Validators.required, cardNumber]],
  });
  protected readonly renameControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(50)],
  });
  protected readonly renameForm = new FormGroup({ nickname: this.renameControl });

  protected readonly methods = signal<SavedPaymentMethod[]>([]);
  protected readonly loaded = signal(false);
  protected readonly hasMore = signal(false);
  protected readonly loading = signal(false);
  protected readonly adding = signal(false);
  protected readonly renamingId = signal<number | null>(null);
  protected readonly saving = signal(false);
  protected readonly removing = signal(false);
  protected readonly messages = signal<string[]>([]);

  private nextPage = 0;

  constructor() {
    // cartão valida o número (Luhn); a chave PIX só tem limite de tamanho
    this.form.controls.type.valueChanges.pipe(takeUntilDestroyed()).subscribe((type) => {
      const data = this.form.controls.data;

      data.setValidators(
        type === 'PIX'
          ? [Validators.required, Validators.maxLength(100)]
          : [Validators.required, cardNumber],
      );
      data.updateValueAndValidity();
    });
  }

  ngOnInit(): void {
    this.loadMore();
  }

  protected loadMore(): void {
    if (this.loading()) {
      return;
    }

    this.loading.set(true);

    this.paymentMethodService.listPage(this.nextPage, PAGE_SIZE).subscribe({
      next: (page) => {
        // uma forma salva agora pode já estar na lista: não duplica
        this.methods.update((current) => [
          ...current,
          ...page.content.filter((method) => !current.some((entry) => entry.id === method.id)),
        ]);
        this.hasMore.set(page.page.number + 1 < page.page.totalPages);
        this.nextPage++;
        this.loaded.set(true);
        this.loading.set(false);
      },
      error: (error) => {
        this.loaded.set(true);
        this.loading.set(false);
        this.errorHandler.handle(error);
      },
    });
  }

  protected label(method: SavedPaymentMethod): string {
    return `${TYPE_LABELS[method.type]} · ${method.nickname} · ${method.maskedData}`;
  }

  protected isPix(): boolean {
    return this.form.controls.type.value === 'PIX';
  }

  protected startAdd(): void {
    this.form.reset({ type: 'CREDIT_CARD', nickname: '', data: '' });
    this.messages.set([]);
    this.renamingId.set(null);
    this.adding.set(true);
  }

  protected startRename(method: SavedPaymentMethod): void {
    this.renameControl.reset(method.nickname);
    this.messages.set([]);
    this.adding.set(false);
    this.renamingId.set(method.id);
  }

  protected cancel(): void {
    this.adding.set(false);
    this.renamingId.set(null);
  }

  protected async create(): Promise<void> {
    if (this.saving()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();

      return;
    }

    const { type, nickname, data } = this.form.getRawValue();
    const body = {
      type,
      nickname: nickname.trim(),
      data: type === 'PIX' ? data.trim() : data.replace(/ /g, ''),
    };

    this.saving.set(true);
    this.messages.set([]);

    try {
      const created = await firstValueFrom(this.paymentMethodService.create(body));

      this.methods.update((methods) => [...methods, created]);
      this.adding.set(false);
    } catch (error) {
      this.messages.set(this.errorHandler.messages(error));
    } finally {
      this.saving.set(false);
    }
  }

  protected async rename(method: SavedPaymentMethod): Promise<void> {
    if (this.saving()) {
      return;
    }

    if (this.renameControl.invalid) {
      this.renameControl.markAsTouched();

      return;
    }

    this.saving.set(true);
    this.messages.set([]);

    try {
      const renamed = await firstValueFrom(
        this.paymentMethodService.rename(method.id, this.renameControl.value.trim()),
      );

      this.methods.update((methods) =>
        methods.map((entry) => (entry.id === renamed.id ? renamed : entry)),
      );
      this.renamingId.set(null);
    } catch (error) {
      this.messages.set(this.errorHandler.messages(error));
    } finally {
      this.saving.set(false);
    }
  }

  protected async remove(method: SavedPaymentMethod): Promise<void> {
    if (this.removing()) {
      return;
    }

    const confirmed = await this.confirmService.ask({
      title: 'Excluir forma de pagamento',
      message: `Excluir "${method.nickname}"?`,
      confirmLabel: 'Excluir',
      danger: true,
    });

    if (!confirmed) {
      return;
    }

    this.removing.set(true);

    try {
      await firstValueFrom(this.paymentMethodService.remove(method.id));

      if (this.hasMore()) {
        // os itens seguintes deslocam uma posição: recarrega para a próxima página não pular um
        this.methods.set([]);
        this.nextPage = 0;
        this.loadMore();
      } else {
        this.methods.update((methods) => methods.filter((entry) => entry.id !== method.id));
      }
    } catch (error) {
      this.errorHandler.handle(error);
    } finally {
      this.removing.set(false);
    }
  }
}
