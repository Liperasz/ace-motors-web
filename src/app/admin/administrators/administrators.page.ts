import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, EMPTY, Observable, switchMap } from 'rxjs';
import { Page } from '../../core/api/api.models';
import { AuthService } from '../../core/auth/auth.service';
import { ConfirmService } from '../../core/confirm/confirm.service';
import { ErrorHandlerService } from '../../core/errors/error-handler.service';
import { Administrator } from '../admin.models';
import { readListQuery, writeListQuery } from '../shared/admin-filters';
import { CellDirective } from '../shared/cell.directive';
import { Column, DataTableComponent } from '../shared/data-table.component';
import { PaginatorComponent } from '../shared/paginator.component';
import { AdministratorService } from './administrator.service';

/** Listagem de administradores; só quem é super e tem o papel de cadastro ou remoção altera. */
@Component({
  selector: 'am-administrators-page',
  imports: [RouterLink, DataTableComponent, CellDirective, PaginatorComponent],
  templateUrl: './administrators.page.html',
  styleUrl: './administrators.page.scss',
})
export class AdministratorsPage implements OnInit {
  private readonly administratorService = inject(AdministratorService);
  private readonly authService = inject(AuthService);
  private readonly confirmService = inject(ConfirmService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  // o `hasPermission` aceita qualquer um dos papéis, então cada papel é checado à parte
  protected readonly canRegister = computed(
    () =>
      this.authService.hasPermission('ROLE_SUPER_ADMINISTRATOR') &&
      this.authService.hasPermission('ROLE_REGISTER_ADMINISTRATOR'),
  );
  protected readonly canRemove = computed(
    () =>
      this.authService.hasPermission('ROLE_SUPER_ADMINISTRATOR') &&
      this.authService.hasPermission('ROLE_REMOVE_ADMINISTRATOR'),
  );

  protected readonly administrators = signal<Administrator[]>([]);
  protected readonly page = signal<Page<Administrator>['page'] | null>(null);
  protected readonly loading = signal(false);
  protected readonly busyIds = signal<number[]>([]);
  protected readonly errors = signal<string[]>([]);

  protected readonly columns: Column<Administrator>[] = [
    { key: 'name', header: 'Nome', cell: (administrator) => administrator.name },
    { key: 'email', header: 'E-mail', cell: (administrator) => administrator.email },
    {
      key: 'role',
      header: 'Perfil',
      cell: (administrator) => (administrator.superAdmin ? 'Super administrador' : 'Administrador'),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (administrator) => (administrator.status === 'ACTIVE' ? 'Ativo' : 'Desativado'),
    },
    { key: 'actions', header: '', cell: () => '', align: 'end' },
  ];

  ngOnInit(): void {
    // a URL manda: voltar no navegador refaz a lista na página anterior
    this.route.queryParamMap
      .pipe(
        switchMap(() => this.fetch()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((page) => {
        this.administrators.set(page.content);
        this.page.set(page.page);
        this.loading.set(false);
      });
  }

  protected goToPage(page: number): void {
    void writeListQuery(this.router, { ...readListQuery(this.route), page });
  }

  protected open(administrator: Administrator): void {
    void this.router.navigate(['/admin/administradores', administrator.id]);
  }

  // o administrador logado nunca se desativa, para não se trancar fora do painel
  protected canDeactivate(administrator: Administrator): boolean {
    return (
      this.canRemove() &&
      administrator.status === 'ACTIVE' &&
      administrator.id !== this.authService.profile()?.id
    );
  }

  protected isBusy(administrator: Administrator): boolean {
    return this.busyIds().includes(administrator.id);
  }

  protected async deactivate(administrator: Administrator): Promise<void> {
    if (this.isBusy(administrator)) {
      return;
    }

    const confirmed = await this.confirmService.ask({
      title: 'Desativar administrador',
      message: `${administrator.name} perde o acesso ao painel.`,
      confirmLabel: 'Desativar administrador',
      danger: true,
    });

    if (!confirmed) {
      return;
    }

    this.run(administrator, this.administratorService.deactivate(administrator.id));
  }

  protected reactivate(administrator: Administrator): void {
    if (this.isBusy(administrator)) {
      return;
    }

    this.run(administrator, this.administratorService.reactivate(administrator.id));
  }

  private run(administrator: Administrator, request: Observable<unknown>): void {
    this.errors.set([]);
    this.busyIds.update((ids) => [...ids, administrator.id]);

    request.subscribe({
      next: () => {
        this.finish(administrator.id);
        this.reload();
      },
      error: (error) => {
        this.finish(administrator.id);
        this.errors.set(this.errorHandler.messages(error));
        this.errorHandler.handle(error);
      },
    });
  }

  private finish(id: number): void {
    this.busyIds.update((ids) => ids.filter((item) => item !== id));
  }

  private reload(): void {
    this.fetch().subscribe((page) => {
      this.administrators.set(page.content);
      this.page.set(page.page);
      this.loading.set(false);

      // desativou o último da página e ela ficou vazia, então volta uma página
      if (page.content.length === 0 && page.page.number > 0) {
        this.goToPage(page.page.number - 1);
      }
    });
  }

  private fetch() {
    this.loading.set(true);

    return this.administratorService.search(readListQuery(this.route).page).pipe(
      catchError((error) => {
        this.loading.set(false);
        this.errorHandler.handle(error);

        return EMPTY;
      }),
    );
  }
}
