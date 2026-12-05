import { Component, computed, inject, OnInit, signal } from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of, switchMap } from 'rxjs';
import { Category, CategoryGroup } from '../../catalog/catalog.models';
import { AuthService } from '../../core/auth/auth.service';
import { ConfirmService } from '../../core/confirm/confirm.service';
import { ErrorHandlerService } from '../../core/errors/error-handler.service';
import { ToastService } from '../../core/toast/toast.service';
import { FieldErrorComponent } from '../../shared/field-error/field-error.component';
import { CategoryRequest } from '../admin.models';
import { HasUnsavedChanges } from '../shared/unsaved-changes.guard';
import { CategoryAdminService } from './category-admin.service';
import { createTemplateRow, TemplateEditorComponent } from './template-editor.component';

const NAME_MAX = 100;
const DESCRIPTION_MAX = 255;

function wholeNumber(control: AbstractControl): ValidationErrors | null {
  const value = control.value;

  return value === null || value === '' || Number.isInteger(value) ? null : { whole: true };
}

/** Formulário de categoria do painel: dados, grupo e, para tipos de veículo, o modelo de ficha. */
@Component({
  selector: 'am-category-form-page',
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent, TemplateEditorComponent],
  templateUrl: './category-form.page.html',
  styleUrl: './category-form.page.scss',
})
export class CategoryFormPage implements OnInit, HasUnsavedChanges {
  private readonly categoryService = inject(CategoryAdminService);
  private readonly authService = inject(AuthService);
  private readonly confirmService = inject(ConfirmService);
  private readonly toastService = inject(ToastService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly nameMax = NAME_MAX;
  protected readonly descriptionMax = DESCRIPTION_MAX;

  protected readonly categoryId = Number(this.route.snapshot.paramMap.get('id')) || null;
  protected readonly loading = signal(false);
  protected readonly loadFailed = signal(false);
  protected readonly busy = signal(false);
  protected readonly errors = signal<string[]>([]);
  protected readonly canRemove = computed(() =>
    this.authService.hasPermission('ROLE_REMOVE_CATEGORY'),
  );

  protected readonly template = new FormArray<FormControl<string>>([]);

  protected readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2), Validators.maxLength(NAME_MAX)],
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: Validators.maxLength(DESCRIPTION_MAX),
    }),
    group: new FormControl<CategoryGroup | null>(null, Validators.required),
    displayOrder: new FormControl<number | null>(null, [Validators.min(0), wholeNumber]),
    template: this.template,
  });

  // só tipos de veículo têm modelo de ficha técnica
  protected readonly showTemplate = signal(false);

  ngOnInit(): void {
    this.form.controls.group.valueChanges.subscribe((group) =>
      this.showTemplate.set(group === 'VEHICLE_TYPE'),
    );

    if (this.categoryId !== null) {
      this.form.controls.group.disable({ emitEvent: false });
      this.load(this.categoryId);
    }
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }

  protected save(): void {
    this.form.markAllAsTouched();

    if (this.form.invalid || this.busy() || this.loading() || this.loadFailed()) {
      return;
    }

    this.busy.set(true);
    this.errors.set([]);

    const body = this.buildRequest();
    const request =
      this.categoryId === null
        ? this.categoryService.create(body)
        : this.categoryService.update(this.categoryId, body);

    request.subscribe({
      next: (category) => {
        this.busy.set(false);
        this.toastService.show('Categoria salva.');

        // salvo, então sair não deve perguntar
        this.form.markAsPristine();

        if (this.categoryId === null) {
          void this.router.navigate(['/admin/categorias', category.id]);
        }
      },
      error: (error) => this.fail(error),
    });
  }

  protected async remove(): Promise<void> {
    if (this.categoryId === null || this.busy()) {
      return;
    }

    const confirmed = await this.confirmService.ask({
      title: 'Excluir categoria',
      message: 'A categoria será excluída. Isso não pode ser desfeito.',
      confirmLabel: 'Excluir categoria',
      danger: true,
    });

    if (!confirmed) {
      return;
    }

    this.busy.set(true);
    this.errors.set([]);

    this.categoryService.remove(this.categoryId).subscribe({
      next: () => {
        this.busy.set(false);
        this.toastService.show('Categoria excluída.');
        this.form.markAsPristine();
        void this.router.navigate(['/admin/categorias']);
      },
      error: (error) => this.fail(error),
    });
  }

  private load(id: number): void {
    this.loading.set(true);

    // a categoria não traz o modelo; ele vem de uma chamada à parte, só para tipos de veículo
    this.categoryService
      .get(id)
      .pipe(
        switchMap((category) =>
          forkJoin([
            of(category),
            category.group === 'VEHICLE_TYPE'
              ? this.categoryService.specTemplate(category.id)
              : of<string[]>([]),
          ]),
        ),
      )
      .subscribe({
        next: ([category, labels]) => {
          this.fill(category, labels);
          this.loading.set(false);
        },
        error: (error) => {
          this.loading.set(false);
          this.loadFailed.set(true);
          this.errorHandler.handle(error);
        },
      });
  }

  private fill(category: Category, labels: string[]): void {
    this.template.clear();

    for (const label of labels) {
      this.template.push(createTemplateRow(label));
    }

    this.form.patchValue(
      {
        name: category.name,
        description: category.description ?? '',
        group: category.group,
        displayOrder: category.displayOrder,
      },
      { emitEvent: false },
    );
    this.showTemplate.set(category.group === 'VEHICLE_TYPE');
    this.form.markAsPristine();
  }

  private buildRequest(): CategoryRequest {
    const { name, description, group, displayOrder } = this.form.getRawValue();
    const body: CategoryRequest = {
      name: name.trim(),
      description: description.trim() || undefined,
      group: group!,
      displayOrder: displayOrder ?? null,
    };

    // tecnologias não têm modelo, então o campo nem viaja
    if (group === 'VEHICLE_TYPE') {
      body.specTemplate = this.template
        .getRawValue()
        .map((label) => label.trim())
        .filter((label) => label !== '');
    }

    return body;
  }

  private fail(error: unknown): void {
    this.busy.set(false);
    this.errors.set(this.errorHandler.messages(error));
    this.errorHandler.handle(error);
  }
}
