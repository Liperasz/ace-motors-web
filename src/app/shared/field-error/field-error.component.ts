import { Component, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl } from '@angular/forms';
import { map, merge, of, switchMap } from 'rxjs';

/** Mostra o texto de um erro de validação, apenas depois que o campo foi tocado ou editado. */
@Component({
  selector: 'am-field-error',
  template: `
    @if (visible()) {
      <p class="field-error" role="alert">{{ text() }}</p>
    }
  `,
  styles: `
    .field-error {
      margin: 0.375rem 0 0;
      font-size: var(--step--1);
      color: #e08a82;
    }
  `,
})
export class FieldErrorComponent {
  readonly control = input.required<AbstractControl>();
  readonly error = input.required<string>();
  readonly text = input.required<string>();

  protected readonly visible = toSignal(
    toObservable(this.control).pipe(
      switchMap((control) =>
        // o evento inicial garante o estado correto antes de qualquer interação
        merge(of(null), control.events).pipe(
          map(() => (control.touched || control.dirty) && control.hasError(this.error())),
        ),
      ),
    ),
    { initialValue: false },
  );
}
