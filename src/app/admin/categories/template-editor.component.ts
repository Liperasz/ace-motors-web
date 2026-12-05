import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { map, startWith, switchMap } from 'rxjs';

export const TEMPLATE_MAX_ROWS = 30;
export const TEMPLATE_LABEL_MAX = 60;

/** Cria uma linha do modelo de ficha técnica, vazia ou com um rótulo existente. */
export function createTemplateRow(label = ''): FormControl<string> {
  return new FormControl(label, {
    nonNullable: true,
    validators: Validators.maxLength(TEMPLATE_LABEL_MAX),
  });
}

/** Editor do modelo de ficha da categoria: só rótulos, em ordem, com botões e arrastar. */
@Component({
  selector: 'am-template-editor',
  imports: [ReactiveFormsModule, CdkDropList, CdkDrag, CdkDragHandle],
  templateUrl: './template-editor.component.html',
  styleUrl: './template-editor.component.scss',
})
export class TemplateEditorComponent {
  readonly formArray = input.required<FormArray<FormControl<string>>>();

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

  protected readonly maxRows = TEMPLATE_MAX_ROWS;
  protected readonly labelMax = TEMPLATE_LABEL_MAX;

  protected add(): void {
    const rows = this.formArray();

    if (rows.length >= TEMPLATE_MAX_ROWS) {
      return;
    }

    rows.push(createTemplateRow());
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

    // a mesma instância do controle muda de lugar, então o que foi digitado acompanha
    const row = rows.at(from);

    rows.removeAt(from);
    rows.insert(to, row);
    rows.markAsDirty();
  }
}
