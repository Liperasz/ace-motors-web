import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ErrorHandlerService } from '../../core/errors/error-handler.service';
import { FieldErrorComponent } from '../../shared/field-error/field-error.component';

export interface StatusDialogData {
  title: string;
  options: { value: string; label: string }[];
  current?: string;
  /** Envia a mudança; o diálogo fecha no primeiro valor emitido e continua aberto, com a mensagem, se houver erro. */
  submit?: (result: StatusDialogResult) => Observable<unknown>;
}

export interface StatusDialogResult {
  status: string;
  notes: string;
}

const NOTES_MAX_LENGTH = 255;

/** Diálogo de troca de status com observação obrigatória; fecha com `undefined` ao cancelar. */
@Component({
  selector: 'am-status-dialog',
  imports: [ReactiveFormsModule, FieldErrorComponent],
  template: `
    <h2 class="status-dialog__title">{{ data.title }}</h2>

    <div class="field">
      <label for="status-dialog-status">Novo status</label>
      <select id="status-dialog-status" class="input" [formControl]="status">
        @for (option of data.options; track option.value) {
          <option [value]="option.value">{{ option.label }}</option>
        }
      </select>
    </div>

    <div class="field">
      <label for="status-dialog-notes">Observação</label>
      <textarea
        id="status-dialog-notes"
        class="input"
        rows="3"
        [maxlength]="notesMaxLength"
        [formControl]="notes"
      ></textarea>
      <am-field-error [control]="notes" error="required" text="Informe a observação." />
    </div>

    @if (error()) {
      <p class="status-dialog__error" role="alert">{{ error() }}</p>
    }

    <div class="status-dialog__actions">
      <button
        class="button button--ghost"
        type="button"
        [disabled]="busy()"
        (click)="dialogRef.close()"
      >
        Voltar
      </button>
      <button class="button" type="button" data-submit [disabled]="busy()" (click)="submit()">
        Confirmar
      </button>
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--space-s);
      width: min(30rem, 100vw - 2rem);
      padding: var(--space-l);
      border: 1px solid var(--hairline);
      border-top-color: var(--gold-line);
      background: var(--ink-raised);
      color: var(--paper);
      box-shadow: 0 2rem 4rem rgb(0 0 0 / 0.5);
      animation: status-dialog-fade var(--dur-1) var(--ease-out) both;
    }

    @keyframes status-dialog-fade {
      from {
        opacity: 0;
      }
    }

    .status-dialog__title {
      margin: 0;
      font-size: var(--step-2);
    }

    .status-dialog__error {
      margin: 0;
      color: var(--danger-text);
      font-size: var(--step--1);
    }

    .status-dialog__actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-s);
      justify-content: flex-end;
    }
  `,
})
export class StatusDialogComponent {
  protected readonly data = inject<StatusDialogData>(DIALOG_DATA);
  protected readonly dialogRef =
    inject<DialogRef<StatusDialogResult | undefined, StatusDialogComponent>>(DialogRef);

  protected readonly notesMaxLength = NOTES_MAX_LENGTH;
  private readonly errorHandler = inject(ErrorHandlerService);

  protected readonly error = signal('');
  protected readonly busy = signal(false);
  protected readonly status = new FormControl(this.initialStatus(), { nonNullable: true });
  protected readonly notes = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(NOTES_MAX_LENGTH)],
  });

  /** Mostra no diálogo a mensagem de erro devolvida pela API. */
  setError(message: string): void {
    this.error.set(message);
  }

  protected submit(): void {
    if (this.busy() || this.notes.invalid || this.notes.value.trim() === '') {
      this.notes.markAsTouched();

      return;
    }

    const result = { status: this.status.value, notes: this.notes.value.trim() };

    if (!this.data.submit) {
      this.dialogRef.close(result);

      return;
    }

    this.error.set('');
    this.busy.set(true);

    this.data.submit(result).subscribe({
      next: () => this.dialogRef.close(result),
      error: (failure) => {
        this.busy.set(false);
        this.error.set(this.errorHandler.messages(failure).join(' '));
      },
    });
  }

  private initialStatus(): string {
    const { current, options } = this.data;

    // o primeiro destino diferente do status atual evita enviar a mesma transição
    return options.find((option) => option.value !== current)?.value ?? options[0]?.value ?? '';
  }
}
