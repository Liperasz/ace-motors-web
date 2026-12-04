import { Component, inject, OnInit, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ConfirmService } from '../core/confirm/confirm.service';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { AddressFormComponent } from '../shared/address-form/address-form.component';
import { Address } from './account.models';
import { AddressService } from './address.service';
import { PageHeadingComponent } from '../shared/page-heading/page-heading.component';

@Component({
  selector: 'am-addresses-page',
  imports: [AddressFormComponent, PageHeadingComponent],
  templateUrl: './addresses.page.html',
  styleUrl: './addresses.page.scss',
})
export class AddressesPage implements OnInit {
  private readonly addressService = inject(AddressService);
  private readonly confirmService = inject(ConfirmService);
  private readonly errorHandler = inject(ErrorHandlerService);

  protected readonly addresses = signal<Address[]>([]);
  protected readonly loaded = signal(false);
  protected readonly removing = signal(false);

  // `'new'` abre o formulário de criação; um número abre a edição daquele endereço
  protected readonly editing = signal<'new' | number | null>(null);

  ngOnInit(): void {
    this.addressService.list().subscribe({
      next: (addresses) => {
        this.addresses.set(addresses);
        this.loaded.set(true);
      },
      error: (error) => {
        this.loaded.set(true);
        this.errorHandler.handle(error);
      },
    });
  }

  protected onSaved(saved: Address): void {
    this.addresses.update((addresses) => {
      const exists = addresses.some((address) => address.id === saved.id);

      return exists
        ? addresses.map((address) => (address.id === saved.id ? saved : address))
        : [...addresses, saved];
    });
    this.editing.set(null);
  }

  protected async remove(address: Address): Promise<void> {
    if (this.removing()) {
      return;
    }

    const confirmed = await this.confirmService.ask({
      title: 'Excluir endereço',
      message: `Excluir o endereço ${address.street}, ${address.number}?`,
      confirmLabel: 'Excluir',
      danger: true,
    });

    if (!confirmed) {
      return;
    }

    this.removing.set(true);

    try {
      await firstValueFrom(this.addressService.remove(address.id));
      this.addresses.update((addresses) => addresses.filter((entry) => entry.id !== address.id));
    } catch (error) {
      this.errorHandler.handle(error);
    } finally {
      this.removing.set(false);
    }
  }
}
