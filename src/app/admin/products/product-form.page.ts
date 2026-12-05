import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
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
import { firstValueFrom } from 'rxjs';
import { Category, Product, ProductImage } from '../../catalog/catalog.models';
import { CategoryService } from '../../catalog/category.service';
import { AuthService } from '../../core/auth/auth.service';
import { ConfirmService } from '../../core/confirm/confirm.service';
import { ErrorHandlerService } from '../../core/errors/error-handler.service';
import { ToastService } from '../../core/toast/toast.service';
import { FieldErrorComponent } from '../../shared/field-error/field-error.component';
import { ProductRequest } from '../admin.models';
import { CategoryAdminService } from '../categories/category-admin.service';
import { HasUnsavedChanges } from '../shared/unsaved-changes.guard';
import { AdminProductService } from './admin-product.service';
import { GalleryManagerComponent } from './gallery-manager.component';
import { createSpecRow, SPEC_MAX_ROWS, SpecEditorComponent } from './spec-editor.component';

const NAME_MAX = 150;
const DESCRIPTION_MAX = 255;
const LONG_DESCRIPTION_MAX = 5000;

// aceita no máximo duas casas decimais, como o preço no banco
function twoDecimals(control: AbstractControl): ValidationErrors | null {
  const value = control.value;

  if (value === null || value === '') {
    return null;
  }

  return Math.abs(Math.round(value * 100) - value * 100) < 1e-6 ? null : { decimals: true };
}

function wholeNumber(control: AbstractControl): ValidationErrors | null {
  const value = control.value;

  return value === null || value === '' || Number.isInteger(value) ? null : { whole: true };
}

/** Formulário de produto do painel: dados, categorias e ficha técnica (cadastro e edição). */
@Component({
  selector: 'am-product-form-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    FieldErrorComponent,
    SpecEditorComponent,
    GalleryManagerComponent,
  ],
  templateUrl: './product-form.page.html',
  styleUrl: './product-form.page.scss',
})
export class ProductFormPage implements OnInit, HasUnsavedChanges {
  private readonly productService = inject(AdminProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly categoryAdminService = inject(CategoryAdminService);
  private readonly authService = inject(AuthService);
  private readonly confirmService = inject(ConfirmService);
  private readonly toastService = inject(ToastService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly nameMax = NAME_MAX;
  protected readonly descriptionMax = DESCRIPTION_MAX;
  protected readonly longDescriptionMax = LONG_DESCRIPTION_MAX;

  // id presente mas inválido (texto ou zero) não pode cair no modo de cadastro
  private readonly rawId = this.route.snapshot.paramMap.get('id');
  private readonly invalidId =
    this.rawId !== null && !(Number.isInteger(Number(this.rawId)) && Number(this.rawId) > 0);

  protected readonly productId = this.rawId !== null ? Number(this.rawId) || null : null;
  protected readonly types = signal<Category[]>([]);
  protected readonly technologies = signal<Category[]>([]);
  protected readonly loading = signal(false);
  protected readonly loadFailed = signal(false);
  protected readonly product = signal<Product | null>(null);
  protected readonly busy = signal(false);
  protected readonly canRemove = computed(() =>
    this.authService.hasPermission('ROLE_REMOVE_PRODUCT'),
  );

  protected readonly specs = new FormArray<ReturnType<typeof createSpecRow>>([]);

  protected readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2), Validators.maxLength(NAME_MAX)],
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: Validators.maxLength(DESCRIPTION_MAX),
    }),
    longDescription: new FormControl('', {
      nonNullable: true,
      validators: Validators.maxLength(LONG_DESCRIPTION_MAX),
    }),
    price: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(0.01),
      twoDecimals,
    ]),
    stockQuantity: new FormControl<number | null>(null, [Validators.min(0), wholeNumber]),
    // o select trabalha com texto; a conversão para número fica no envio
    typeId: new FormControl('', { nonNullable: true, validators: Validators.required }),
    technologyIds: new FormControl<number[]>([], { nonNullable: true }),
    specs: this.specs,
  });

  ngOnInit(): void {
    if (this.invalidId) {
      void this.router.navigate(['/pagina-nao-encontrada'], { replaceUrl: true });

      return;
    }

    this.categoryService.types().subscribe((types) => this.types.set(types));
    this.categoryService
      .technologies()
      .subscribe((technologies) => this.technologies.set(technologies));

    // só mudanças feitas pela pessoa chegam aqui; o preenchimento inicial não emite
    this.form.controls.typeId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((typeId) => void this.applyTemplate(Number(typeId) || null));

    if (this.productId !== null) {
      this.load(this.productId);
    }
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }

  protected isChecked(id: number): boolean {
    return this.form.controls.technologyIds.value.includes(id);
  }

  protected toggleTechnology(id: number, checked: boolean): void {
    const control = this.form.controls.technologyIds;
    const rest = control.value.filter((current) => current !== id);

    control.setValue(checked ? [...rest, id] : rest);
    control.markAsDirty();
  }

  protected save(): void {
    this.form.markAllAsTouched();

    if (this.form.invalid || this.busy() || this.loading() || this.loadFailed()) {
      return;
    }

    this.busy.set(true);

    const body = this.buildRequest();
    const request =
      this.productId === null
        ? this.productService.create(body)
        : this.productService.update(this.productId, body);

    request.subscribe({
      next: (product) => {
        this.busy.set(false);
        this.toastService.show('Produto salvo.');

        // salvo, então sair não deve perguntar
        this.form.markAsPristine();

        if (this.productId === null) {
          void this.router.navigate(['/admin/produtos', product.id]);
        }
      },
      error: (error) => {
        this.busy.set(false);
        this.errorHandler.handle(error);
      },
    });
  }

  protected async remove(): Promise<void> {
    if (this.productId === null || this.busy()) {
      return;
    }

    const confirmed = await this.confirmService.ask({
      title: 'Excluir produto',
      message: 'O produto será excluído. Isso não pode ser desfeito.',
      confirmLabel: 'Excluir produto',
      danger: true,
    });

    if (!confirmed) {
      return;
    }

    this.busy.set(true);

    this.productService.remove(this.productId).subscribe({
      next: () => {
        this.busy.set(false);
        this.toastService.show('Produto excluído.');
        this.form.markAsPristine();
        void this.router.navigate(['/admin/produtos']);
      },
      error: (error) => {
        this.busy.set(false);
        this.errorHandler.handle(error);
      },
    });
  }

  private load(id: number): void {
    this.loading.set(true);

    this.productService.get(id).subscribe({
      next: (product) => {
        this.fill(product);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.loadFailed.set(true);
        this.errorHandler.handle(error);
      },
    });
  }

  protected updateImages(images: ProductImage[]): void {
    this.product.update((current) => (current ? { ...current, images } : current));
  }

  private fill(product: Product): void {
    this.product.set(product);

    const type = product.categories.find((category) => category.group === 'VEHICLE_TYPE');
    const technologyIds = product.categories
      .filter((category) => category.group === 'TECHNOLOGY')
      .map((category) => category.id);

    this.specs.clear();

    for (const spec of product.specs) {
      this.specs.push(createSpecRow(spec));
    }

    // sem emitir, para a troca de tipo não disparar o modelo da ficha
    this.form.patchValue(
      {
        name: product.name,
        description: product.description ?? '',
        longDescription: product.longDescription ?? '',
        price: product.price,
        stockQuantity: product.stockQuantity,
        typeId: type ? String(type.id) : '',
        technologyIds,
      },
      { emitEvent: false },
    );
    this.form.markAsPristine();
  }

  private buildRequest(): ProductRequest {
    const { name, description, longDescription, price, stockQuantity, typeId, technologyIds } =
      this.form.getRawValue();

    // linhas totalmente vazias (sobras do modelo) não vão para a API
    const specs = this.specs
      .getRawValue()
      .map((row) => ({ label: row.label.trim(), value: row.value.trim() }))
      .filter((row) => row.label !== '' || row.value !== '');

    return {
      name: name.trim(),
      description: description.trim() || undefined,
      longDescription: longDescription.trim() || undefined,
      price: price!,
      categoryIds: [Number(typeId), ...technologyIds],
      stockQuantity: stockQuantity ?? null,
      specs,
    };
  }

  private async applyTemplate(typeId: number | null): Promise<void> {
    if (typeId === null) {
      return;
    }

    const hasContent = this.specs.getRawValue().some((row) => row.label || row.value);

    if (hasContent) {
      const typeName = this.types().find((type) => type.id === typeId)?.name ?? '';
      const replace = await this.confirmService.ask({
        title: 'Trocar a ficha?',
        message: `Trocar a ficha pelo modelo de ${typeName}?`,
        confirmLabel: 'Trocar a ficha',
        cancelLabel: 'Manter a ficha',
      });

      if (!replace) {
        return;
      }
    }

    try {
      const labels = await firstValueFrom(this.categoryAdminService.specTemplate(typeId));

      this.specs.clear();

      for (const label of labels.slice(0, SPEC_MAX_ROWS)) {
        this.specs.push(createSpecRow({ label }));
      }

      this.specs.markAsDirty();
    } catch (error) {
      this.errorHandler.handle(error);
    }
  }
}
