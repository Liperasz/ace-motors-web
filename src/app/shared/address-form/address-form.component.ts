import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Address, AddressRequest } from '../../account/account.models';
import { AddressService } from '../../account/address.service';
import { ErrorHandlerService } from '../../core/errors/error-handler.service';
import { FieldErrorComponent } from '../field-error/field-error.component';
import { zipCode } from '../validators';

const STATES = [
  'AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MG', 'MS', 'MT', 'PA', 'PB',
  'PE', 'PI', 'PR', 'RJ', 'RN', 'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO',
]; // prettier-ignore

/** Formulário de endereço: cria um novo ou edita o informado, e emite o resultado salvo. */
@Component({
  selector: 'am-address-form',
  imports: [ReactiveFormsModule, FieldErrorComponent],
  templateUrl: './address-form.component.html',
  styles: `
    // grade de 12 colunas: rua e número na mesma linha, cidade, estado e CEP juntos
    .address-form {
      display: grid;
      grid-template-columns: repeat(12, minmax(0, 1fr));
      gap: var(--space-m) var(--space-m);

      > * {
        grid-column: 1 / -1;
      }
    }

    @media (min-width: 600px) {
      @each $span in (2, 3, 4, 6, 9) {
        .address-form__span-#{$span} {
          grid-column: span $span;
        }
      }
    }
  `,
})
export class AddressFormComponent {
  private readonly addressService = inject(AddressService);
  private readonly errorHandler = inject(ErrorHandlerService);

  readonly address = input<Address | null>(null);

  readonly saved = output<Address>();
  readonly cancelled = output<void>();

  protected readonly states = STATES;
  protected readonly form = inject(FormBuilder).nonNullable.group({
    street: ['', [Validators.required, Validators.maxLength(150)]],
    number: ['', [Validators.required, Validators.maxLength(10)]],
    complement: ['', [Validators.maxLength(100)]],
    neighborhood: ['', [Validators.required, Validators.maxLength(100)]],
    city: ['', [Validators.required, Validators.maxLength(100)]],
    state: ['', [Validators.required]],
    zipCode: ['', [Validators.required, zipCode]],
  });
  protected readonly submitting = signal(false);
  protected readonly messages = signal<string[]>([]);

  constructor() {
    // preenche os campos quando um endereço existente é informado
    effect(() => {
      const address = this.address();

      if (address) {
        this.form.reset({ ...address, complement: address.complement ?? '' });
      }
    });
  }

  protected submit(): void {
    if (this.submitting()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();

      return;
    }

    const value = this.form.getRawValue();
    const body: AddressRequest = { ...value, complement: value.complement.trim() || null };
    const current = this.address();
    const request = current
      ? this.addressService.update(current.id, body)
      : this.addressService.create(body);

    this.submitting.set(true);
    this.messages.set([]);

    request.subscribe({
      next: (address) => {
        this.submitting.set(false);
        this.saved.emit(address);
      },
      error: (error) => {
        this.submitting.set(false);
        this.messages.set(this.errorHandler.messages(error));
      },
    });
  }
}
