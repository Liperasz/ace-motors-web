import { NgTemplateOutlet } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ConfirmService } from '../core/confirm/confirm.service';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { FieldErrorComponent } from '../shared/field-error/field-error.component';
import { phoneNumber } from '../shared/validators';
import { Phone } from './account.models';
import { PhoneService } from './phone.service';
import { PageHeadingComponent } from '../shared/page-heading/page-heading.component';

const PAGE_SIZE = 10;

/** Mostra só os dígitos como `(11) 98765-4321`; devolve o texto original se o tamanho for estranho. */
export function formatPhone(number: string): string {
  const digits = number.replace(/\D/g, '');

  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }

  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }

  return number;
}

@Component({
  selector: 'am-phones-page',
  imports: [NgTemplateOutlet, ReactiveFormsModule, FieldErrorComponent, PageHeadingComponent],
  templateUrl: './phones.page.html',
  styleUrl: './phones.page.scss',
})
export class PhonesPage implements OnInit {
  private readonly phoneService = inject(PhoneService);
  private readonly confirmService = inject(ConfirmService);
  private readonly errorHandler = inject(ErrorHandlerService);

  protected readonly numberControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, phoneNumber],
  });
  protected readonly numberForm = new FormGroup({ number: this.numberControl });
  protected readonly phones = signal<Phone[]>([]);
  protected readonly loaded = signal(false);
  protected readonly saving = signal(false);
  protected readonly removing = signal(false);
  protected readonly hasMore = signal(false);
  protected readonly loading = signal(false);
  protected readonly messages = signal<string[]>([]);

  // `'new'` abre o formulário de criação; um número abre a edição daquele telefone
  protected readonly editing = signal<'new' | number | null>(null);

  protected readonly format = formatPhone;

  private nextPage = 0;

  ngOnInit(): void {
    this.loadMore();
  }

  protected loadMore(): void {
    if (this.loading()) {
      return;
    }

    this.loading.set(true);

    this.phoneService.list(this.nextPage, PAGE_SIZE).subscribe({
      next: (page) => {
        // ignora o que já está na tela (um telefone criado com a lista incompleta)
        this.phones.update((current) => [
          ...current,
          ...page.content.filter((phone) => !current.some((entry) => entry.id === phone.id)),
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

  protected startNew(): void {
    this.open('new', '');
  }

  protected startEdit(phone: Phone): void {
    this.open(phone.id, formatPhone(phone.number));
  }

  protected cancel(): void {
    this.editing.set(null);
  }

  protected async save(): Promise<void> {
    if (this.saving()) {
      return;
    }

    if (this.numberControl.invalid) {
      this.numberControl.markAsTouched();

      return;
    }

    // só os dígitos vão para a api
    const body = { number: this.numberControl.value.replace(/\D/g, '') };
    const current = this.editing();
    const request =
      typeof current === 'number'
        ? this.phoneService.update(current, body)
        : this.phoneService.create(body);

    this.saving.set(true);
    this.messages.set([]);

    try {
      const saved = await firstValueFrom(request);

      this.phones.update((phones) =>
        phones.some((phone) => phone.id === saved.id)
          ? phones.map((phone) => (phone.id === saved.id ? saved : phone))
          : this.hasMore()
            ? phones // entra na ordem certa quando a página dele for carregada
            : [...phones, saved],
      );
      this.editing.set(null);
    } catch (error) {
      this.messages.set(this.errorHandler.messages(error));
    } finally {
      this.saving.set(false);
    }
  }

  protected async remove(phone: Phone): Promise<void> {
    if (this.removing()) {
      return;
    }

    const confirmed = await this.confirmService.ask({
      title: 'Excluir telefone',
      message: `Excluir o telefone ${formatPhone(phone.number)}?`,
      confirmLabel: 'Excluir',
      danger: true,
    });

    if (!confirmed) {
      return;
    }

    this.removing.set(true);

    try {
      await firstValueFrom(this.phoneService.remove(phone.id));

      if (this.hasMore()) {
        // sem isso os itens depois da remoção deslocam e a próxima página pularia um
        this.phones.set([]);
        this.nextPage = 0;
        this.loading.set(false);
        this.loadMore();
      } else {
        this.phones.update((phones) => phones.filter((entry) => entry.id !== phone.id));
      }
    } catch (error) {
      this.errorHandler.handle(error);
    } finally {
      this.removing.set(false);
    }
  }

  private open(target: 'new' | number, value: string): void {
    this.numberControl.reset(value);
    this.messages.set([]);
    this.editing.set(target);
  }
}
