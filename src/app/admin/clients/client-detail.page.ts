import { Dialog } from '@angular/cdk/dialog';
import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal, WritableSignal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom, Observable } from 'rxjs';
import { Page } from '../../core/api/api.models';
import { Address, Phone } from '../../account/account.models';
import { AuthService } from '../../core/auth/auth.service';
import { ErrorHandlerService } from '../../core/errors/error-handler.service';
import { CLIENT_STATUS_LABELS, Client, ClientStatus, ClientStatusChange } from '../admin.models';
import { StatusDialogComponent, StatusDialogData } from '../shared/status-dialog.component';
import { formatPhone } from '../../shared/phone';
import { ClientAdminService } from './client-admin.service';

const PAGE_SIZE = 20;

/** Lista paginada na tela: o conteúdo já carregado e o que falta pedir. */
interface PagedList<T> {
  items: T[];
  next: number;
  hasMore: boolean;
  loading: boolean;
}

function emptyList<T>(): PagedList<T> {
  return { items: [], next: 0, hasMore: false, loading: false };
}

/** Detalhe do cliente no painel: dados, endereços, telefones, histórico e bloqueio. */
@Component({
  selector: 'am-client-detail-page',
  imports: [DatePipe, RouterLink],
  templateUrl: './client-detail.page.html',
  styleUrl: './client-detail.page.scss',
})
export class ClientDetailPage implements OnInit {
  private readonly clientService = inject(ClientAdminService);
  private readonly authService = inject(AuthService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly dialog = inject(Dialog);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  protected readonly statusLabels = CLIENT_STATUS_LABELS;
  protected readonly format = formatPhone;
  protected readonly canBlock = computed(() => this.authService.hasPermission('ROLE_BLOCK_CLIENT'));

  protected readonly client = signal<Client | null>(null);
  protected readonly addresses = signal<PagedList<Address>>(emptyList());
  protected readonly phones = signal<PagedList<Phone>>(emptyList());
  protected readonly history = signal<PagedList<ClientStatusChange>>(emptyList());

  ngOnInit(): void {
    this.loadClient();
    this.loadHistory();

    this.loadMoreAddresses();
    this.loadMorePhones();
  }

  protected loadMoreAddresses(): void {
    this.loadMore(this.addresses, (page) => this.clientService.addresses(this.id, page, PAGE_SIZE));
  }

  protected loadMorePhones(): void {
    this.loadMore(this.phones, (page) => this.clientService.phones(this.id, page, PAGE_SIZE));
  }

  protected loadMoreHistory(): void {
    this.loadMore(this.history, (page) => this.clientService.history(this.id, page, PAGE_SIZE));
  }

  protected blockLabel(client: Client): string {
    return client.status === 'ACTIVE' ? 'Bloquear cliente' : 'Desbloquear cliente';
  }

  protected async changeStatus(client: Client): Promise<void> {
    // bloqueado volta a ativo e ativo vira bloqueado; desativado não muda
    const target: ClientStatus = client.status === 'ACTIVE' ? 'BLOCKED' : 'ACTIVE';

    const data: StatusDialogData = {
      title: this.blockLabel(client),
      current: client.status,
      options: [{ value: target, label: CLIENT_STATUS_LABELS[target] }],
      submit: (result) =>
        this.clientService.changeStatus(client.id, {
          status: result.status as ClientStatus,
          notes: result.notes,
        }),
    };

    const ref = this.dialog.open(StatusDialogComponent, { data });
    const result = await firstValueFrom(ref.closed);

    if (result) {
      this.loadClient();
      this.loadHistory();
    }
  }

  protected describe(change: ClientStatusChange): string {
    const next = CLIENT_STATUS_LABELS[change.newStatus];

    if (!change.previousStatus) {
      return next;
    }

    return `${CLIENT_STATUS_LABELS[change.previousStatus]} → ${next}`;
  }

  private loadClient(): void {
    this.clientService.get(this.id).subscribe({
      next: (client) => this.client.set(client),
      error: (error) => this.errorHandler.handle(error),
    });
  }

  private loadHistory(): void {
    this.history.set(emptyList());
    this.loadMoreHistory();
  }

  // pede a próxima página e acrescenta ao que já está na tela
  private loadMore<T>(
    list: WritableSignal<PagedList<T>>,
    fetchPage: (page: number) => Observable<Page<T>>,
  ): void {
    const current = list();

    if (current.loading) {
      return;
    }

    list.set({ ...current, loading: true });

    fetchPage(current.next).subscribe({
      next: (page) =>
        list.update((state) => ({
          items: [...state.items, ...page.content],
          next: page.page.number + 1,
          hasMore: page.page.number + 1 < page.page.totalPages,
          loading: false,
        })),
      error: (error) => {
        list.update((state) => ({ ...state, loading: false }));
        this.errorHandler.handle(error);
      },
    });
  }
}
