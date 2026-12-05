import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Category } from '../../catalog/catalog.models';
import { Page } from '../../core/api/api.models';
import { AuthService } from '../../core/auth/auth.service';
import { ConfirmService } from '../../core/confirm/confirm.service';
import { ErrorHandlerService } from '../../core/errors/error-handler.service';
import { ToastService } from '../../core/toast/toast.service';
import { CellDirective } from '../shared/cell.directive';
import { readListQuery, writeListQuery } from '../shared/admin-filters';
import { Column, DataTableComponent } from '../shared/data-table.component';
import { PaginatorComponent } from '../shared/paginator.component';
import { CategoryAdminService } from './category-admin.service';

/** Listagem de categorias do painel, separada em tipos de veículo e tecnologias. */
@Component({
  selector: 'am-categories-page',
  imports: [RouterLink, NgTemplateOutlet, DataTableComponent, CellDirective, PaginatorComponent],
  templateUrl: './categories.page.html',
  styleUrl: './categories.page.scss',
})
export class CategoriesPage implements OnInit {
  private readonly categoryService = inject(CategoryAdminService);
  private readonly authService = inject(AuthService);
  private readonly confirmService = inject(ConfirmService);
  private readonly toastService = inject(ToastService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly canRegister = computed(() =>
    this.authService.hasPermission('ROLE_REGISTER_CATEGORY'),
  );
  protected readonly canRemove = computed(() =>
    this.authService.hasPermission('ROLE_REMOVE_CATEGORY'),
  );

  protected readonly categories = signal<Category[]>([]);
  protected readonly page = signal<Page<Category>['page'] | null>(null);
  protected readonly loading = signal(false);
  protected readonly busyId = signal<number | null>(null);

  protected readonly types = computed(() =>
    this.categories().filter((category) => category.group === 'VEHICLE_TYPE'),
  );
  protected readonly technologies = computed(() =>
    this.categories().filter((category) => category.group === 'TECHNOLOGY'),
  );

  protected readonly columns: Column<Category>[] = [
    { key: 'name', header: 'Nome', cell: (category) => category.name },
    {
      key: 'displayOrder',
      header: 'Ordem',
      cell: (category) => (category.displayOrder === null ? '—' : String(category.displayOrder)),
      align: 'end',
    },
    { key: 'description', header: 'Descrição', cell: (category) => category.description || '—' },
    { key: 'actions', header: '', cell: () => '', align: 'end' },
  ];

  ngOnInit(): void {
    this.load();
  }

  protected goToPage(page: number): void {
    void writeListQuery(this.router, { page }).then(() => this.load());
  }

  protected edit(category: Category): void {
    if (!this.canRegister()) {
      return;
    }

    void this.router.navigate(['/admin/categorias', category.id]);
  }

  protected async remove(category: Category): Promise<void> {
    if (this.busyId() !== null) {
      return;
    }

    const confirmed = await this.confirmService.ask({
      title: 'Excluir categoria',
      message: `A categoria ${category.name} será excluída. Isso não pode ser desfeito.`,
      confirmLabel: 'Excluir categoria',
      danger: true,
    });

    if (!confirmed) {
      return;
    }

    this.busyId.set(category.id);

    this.categoryService.remove(category.id).subscribe({
      next: () => {
        this.busyId.set(null);
        this.toastService.show('Categoria excluída.');
        this.load();
      },
      error: (error) => {
        this.busyId.set(null);
        this.errorHandler.handle(error);
      },
    });
  }

  private load(): void {
    this.loading.set(true);

    this.categoryService.list(readListQuery(this.route).page).subscribe({
      next: (response) => {
        this.categories.set(response.content);
        this.page.set(response.page);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.errorHandler.handle(error);
      },
    });
  }
}
