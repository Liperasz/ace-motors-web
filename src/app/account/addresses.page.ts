import { Component, inject, OnInit, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ConfirmService } from '../core/confirm/confirm.service';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { AddressFormComponent } from '../shared/address-form/address-form.component';
import { Address } from './account.models';
import { AddressService } from './address.service';
import { PageHeadingComponent } from '../shared/page-heading/page-heading.component';

const PAGE_SIZE = 10;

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
  protected readonly hasMore = signal(false);
  protected readonly loading = signal(false);

  private nextPage = 0;

  // `'new'` abre o formulário de criação; um número abre a edição daquele endereço
  protected readonly editing = signal<'new' | number | null>(null);

  ngOnInit(): void {
    this.loadMore();
  }

  protected loadMore(): void {
    if (this.loading()) {
      return;
    }

    this.loading.set(true);

    this.addressService.list(this.nextPage, PAGE_SIZE).subscribe({
      next: (page) => {
        // um endereço salvo agora pode já estar na lista: não duplica
        this.addresses.update((current) => [
          ...current,
          ...page.content.filter((address) => !current.some((entry) => entry.id === address.id)),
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

      if (this.hasMore()) {
        // os itens seguintes deslocam uma posição: recarrega para a próxima página não pular um
        this.addresses.set([]);
        this.nextPage = 0;
        this.loadMore();
      } else {
        this.addresses.update((addresses) => addresses.filter((entry) => entry.id !== address.id));
      }
    } catch (error) {
      this.errorHandler.handle(error);
    } finally {
      this.removing.set(false);
    }
  }
}
