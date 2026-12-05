import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { ErrorHandlerService } from '../../core/errors/error-handler.service';
import { FieldErrorComponent } from '../../shared/field-error/field-error.component';

export interface ReasonDialogData {
  title: string;
  confirmLabel: string;
  /** Envia o motivo; o diálogo só fecha se o `Observable` completar sem erro. */
  submit: (reason: string) => Observable<unknown>;
}

const REASON_MAX_LENGTH = 255;

/** Diálogo com um motivo obrigatório; fecha com o motivo ao enviar e com `undefined` ao cancelar. */
@Component({
  selector: 'am-reason-dialog',
  imports: [ReactiveFormsModule, FieldErrorComponent],
  template: `
    <h2 class="reason-dialog__title">{{ data.title }}</h2>

    <div class="field">
      <label for="reason-dialog-reason">Motivo</label>
      <textarea
        id="reason-dialog-reason"
        class="input"
        rows="3"
        [maxlength]="reasonMaxLength"
        [formControl]="reason"
      ></textarea>
      <am-field-error [control]="reason" error="required" text="Informe o motivo." />
    </div>

    @if (error()) {
      <p class="reason-dialog__error" role="alert">{{ error() }}</p>
    }

    <div class="reason-dialog__actions">
      <button
        class="button button--ghost"
        type="button"
        [disabled]="busy()"
        (click)="dialogRef.close()"
      >
        Voltar
      </button>
      <button class="button" type="button" data-submit [disabled]="busy()" (click)="submit()">
        {{ data.confirmLabel }}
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
      animation: reason-dialog-fade var(--dur-1) var(--ease-out) both;
    }

    @keyframes reason-dialog-fade {
      from {
        opacity: 0;
      }
    }

    .reason-dialog__title {
      margin: 0;
      font-size: var(--step-2);
    }

    .reason-dialog__error {
      margin: 0;
      color: var(--danger-text);
      font-size: var(--step--1);
    }

    .reason-dialog__actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-s);
      justify-content: flex-end;
    }
  `,
})
export class ReasonDialogComponent {
  protected readonly data = inject<ReasonDialogData>(DIALOG_DATA);
  protected readonly dialogRef =
    inject<DialogRef<string | undefined, ReasonDialogComponent>>(DialogRef);

  protected readonly reasonMaxLength = REASON_MAX_LENGTH;
  private readonly errorHandler = inject(ErrorHandlerService);

  protected readonly error = signal('');
  protected readonly busy = signal(false);
  protected readonly reason = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(REASON_MAX_LENGTH)],
  });

  protected submit(): void {
    const reason = this.reason.value.trim();

    if (this.busy() || reason === '') {
      this.reason.markAsTouched();

      return;
    }

    this.error.set('');
    this.busy.set(true);

    this.data.submit(reason).subscribe({
      next: () => this.dialogRef.close(reason),
      error: (failure) => {
        this.busy.set(false);
        this.error.set(this.errorHandler.messages(failure).join(' '));
      },
    });
  }
}
