import { Dialog } from '@angular/cdk/dialog';
import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Address, Phone } from '../../account/account.models';
import { AuthService } from '../../core/auth/auth.service';
import { ErrorHandlerService } from '../../core/errors/error-handler.service';
import { CLIENT_STATUS_LABELS, Client, ClientStatus, ClientStatusChange } from '../admin.models';
import { StatusDialogComponent, StatusDialogData } from '../shared/status-dialog.component';
import { ClientAdminService } from './client-admin.service';

// tamanho máximo de página da API: traz a lista inteira de uma vez
const LIST_SIZE = 2000;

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
  protected readonly canBlock = computed(() => this.authService.hasPermission('ROLE_BLOCK_CLIENT'));

  protected readonly client = signal<Client | null>(null);
  protected readonly addresses = signal<Address[]>([]);
  protected readonly phones = signal<Phone[]>([]);
  protected readonly history = signal<ClientStatusChange[]>([]);

  ngOnInit(): void {
    this.loadClient();
    this.loadHistory();

    this.clientService.addresses(this.id, 0, LIST_SIZE).subscribe({
      next: (page) => this.addresses.set(page.content),
      error: (error) => this.errorHandler.handle(error),
    });

    this.clientService.phones(this.id, 0, LIST_SIZE).subscribe({
      next: (page) => this.phones.set(page.content),
      error: (error) => this.errorHandler.handle(error),
    });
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
    this.clientService.history(this.id, 0, LIST_SIZE).subscribe({
      // mais recente primeiro
      next: (page) =>
        this.history.set(
          [...page.content].sort((a, b) => Date.parse(b.updateTime) - Date.parse(a.updateTime)),
        ),
      error: (error) => this.errorHandler.handle(error),
    });
  }
}
