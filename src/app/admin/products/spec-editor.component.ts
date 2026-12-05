import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { map, startWith, switchMap } from 'rxjs';
import { ProductSpec } from '../../catalog/catalog.models';
import { FieldErrorComponent } from '../../shared/field-error/field-error.component';

export const SPEC_MAX_ROWS = 30;
export const SPEC_LABEL_MAX = 60;
export const SPEC_VALUE_MAX = 100;

export type SpecRowGroup = FormGroup<{
  label: FormControl<string>;
  value: FormControl<string>;
}>;

// linha pela metade (só rótulo ou só valor) não vale; linha toda vazia é ignorada ao salvar
function completeRow(row: AbstractControl): ValidationErrors | null {
  const label = String(row.get('label')?.value ?? '').trim();
  const value = String(row.get('value')?.value ?? '').trim();

  return (label === '') === (value === '') ? null : { incomplete: true };
}

/** Cria uma linha da ficha técnica, vazia ou a partir de um item existente. */
export function createSpecRow(spec: Partial<ProductSpec> = {}): SpecRowGroup {
  return new FormGroup(
    {
      label: new FormControl(spec.label ?? '', {
        nonNullable: true,
        validators: Validators.maxLength(SPEC_LABEL_MAX),
      }),
      value: new FormControl(spec.value ?? '', {
        nonNullable: true,
        validators: Validators.maxLength(SPEC_VALUE_MAX),
      }),
    },
    { validators: completeRow },
  );
}

/** Editor das linhas da ficha técnica: adicionar, remover, reordenar por botões ou arrastando. */
@Component({
  selector: 'am-spec-editor',
  imports: [ReactiveFormsModule, CdkDropList, CdkDrag, CdkDragHandle, FieldErrorComponent],
  templateUrl: './spec-editor.component.html',
  styleUrl: './spec-editor.component.scss',
})
export class SpecEditorComponent {
  readonly formArray = input.required<FormArray<SpecRowGroup>>();

  // o FormArray não é um signal, então a lista de linhas acompanha os eventos dele
  protected readonly rows = toSignal(
    toObservable(this.formArray).pipe(
      switchMap((array) =>
        array.valueChanges.pipe(
          startWith(null),
          map(() => [...array.controls]),
        ),
      ),
    ),
    { initialValue: [] },
  );

  protected readonly maxRows = SPEC_MAX_ROWS;
  protected readonly labelMax = SPEC_LABEL_MAX;
  protected readonly valueMax = SPEC_VALUE_MAX;

  protected add(): void {
    const rows = this.formArray();

    if (rows.length >= SPEC_MAX_ROWS) {
      return;
    }

    rows.push(createSpecRow());
    rows.markAsDirty();
  }

  protected remove(index: number): void {
    const rows = this.formArray();

    rows.removeAt(index);
    rows.markAsDirty();
  }

  protected move(index: number, offset: number): void {
    this.relocate(index, index + offset);
  }

  protected drop(event: CdkDragDrop<unknown>): void {
    this.relocate(event.previousIndex, event.currentIndex);
  }

  private relocate(from: number, to: number): void {
    const rows = this.formArray();

    if (to < 0 || to >= rows.length || from === to) {
      return;
    }

    // a mesma instância do grupo muda de lugar, então o que foi digitado acompanha
    const row = rows.at(from);

    rows.removeAt(from);
    rows.insert(to, row);
    rows.markAsDirty();
  }
}
