import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, debounceTime, EMPTY, merge, switchMap, tap } from 'rxjs';
import { Page } from '../../core/api/api.models';
import { ErrorHandlerService } from '../../core/errors/error-handler.service';
import { CLIENT_STATUS_LABELS, Client, ClientStatus } from '../admin.models';
import { readListQuery, writeListQuery } from '../shared/admin-filters';
import { CellDirective } from '../shared/cell.directive';
import { Column, DataTableComponent } from '../shared/data-table.component';
import { PaginatorComponent } from '../shared/paginator.component';
import { ClientAdminService } from './client-admin.service';

const TEXT_DEBOUNCE_MS = 300;

const STATUSES = Object.keys(CLIENT_STATUS_LABELS) as ClientStatus[];

/** Listagem de clientes do painel, com filtros na URL. */
@Component({
  selector: 'am-clients-page',
  imports: [ReactiveFormsModule, DatePipe, DataTableComponent, CellDirective, PaginatorComponent],
  templateUrl: './clients.page.html',
  styleUrl: './clients.page.scss',
})
export class ClientsPage implements OnInit {
  private readonly clientService = inject(ClientAdminService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly statusLabels = CLIENT_STATUS_LABELS;
  protected readonly statuses = STATUSES;

  protected readonly clients = signal<Client[]>([]);
  protected readonly page = signal<Page<Client>['page'] | null>(null);
  protected readonly loading = signal(false);

  protected readonly columns: Column<Client>[] = [
    { key: 'name', header: 'Nome', cell: (client) => client.name },
    { key: 'email', header: 'E-mail', cell: (client) => client.email },
    { key: 'status', header: 'Status', cell: (client) => CLIENT_STATUS_LABELS[client.status] },
    { key: 'createdAt', header: 'Cliente desde', cell: () => '' },
  ];

  protected readonly filters = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
    email: new FormControl('', { nonNullable: true }),
    status: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    // os textos esperam o fim da digitação; o status vale na hora
    const { name, email, status } = this.filters.controls;

    merge(
      name.valueChanges.pipe(debounceTime(TEXT_DEBOUNCE_MS)),
      email.valueChanges.pipe(debounceTime(TEXT_DEBOUNCE_MS)),
      status.valueChanges,
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.applyFilters());

    // a URL manda: voltar no navegador refaz a lista com os filtros anteriores
    this.route.queryParamMap
      .pipe(
        tap(() => this.syncFilters()),
        switchMap(() => this.fetch()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((page) => {
        this.clients.set(page.content);
        this.page.set(page.page);
        this.loading.set(false);
      });
  }

  protected goToPage(page: number): void {
    void writeListQuery(this.router, { ...readListQuery(this.route), page });
  }

  protected labelOf(status: ClientStatus): string {
    return CLIENT_STATUS_LABELS[status];
  }

  protected open(client: Client): void {
    void this.router.navigate(['/admin/clientes', client.id]);
  }

  private applyFilters(): void {
    const { name, email, status } = this.filters.getRawValue();

    void writeListQuery(this.router, { page: 0, name: name.trim(), email: email.trim(), status });
  }

  // espelha a URL nos campos sem disparar nova busca
  private syncFilters(): void {
    const query = readListQuery(this.route);

    this.filters.setValue(
      {
        name: String(query['name'] ?? ''),
        email: String(query['email'] ?? ''),
        status: String(query['status'] ?? ''),
      },
      { emitEvent: false },
    );
  }

  private fetch() {
    const query = readListQuery(this.route);

    this.loading.set(true);

    return this.clientService
      .search(
        {
          name: query['name'] as string | undefined,
          email: query['email'] as string | undefined,
          status: query['status'] as ClientStatus | undefined,
        },
        query.page,
      )
      .pipe(
        catchError((error) => {
          this.loading.set(false);
          this.errorHandler.handle(error);

          return EMPTY;
        }),
      );
  }
}
