import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
}

@Component({
  selector: 'am-confirm-dialog',
  template: `
    <h2 class="confirm__title">{{ options.title }}</h2>
    <p class="confirm__message">{{ options.message }}</p>

    <div class="confirm__actions">
      <button
        class="button button--ghost"
        type="button"
        data-cancel
        (click)="dialogRef.close(false)"
      >
        {{ options.cancelLabel ?? 'Voltar' }}
      </button>
      <button
        class="button"
        [class.confirm__danger]="options.danger"
        type="button"
        data-confirm
        cdkFocusInitial
        (click)="dialogRef.close(true)"
      >
        {{ options.confirmLabel }}
      </button>
    </div>
  `,
  styles: `
    :host {
      display: block;
      width: min(26rem, 100vw - 3rem);
      padding: 2rem;
      border: 1px solid var(--gold-line);
      background: #161616;
      color: var(--paper);
    }

    .confirm__title {
      margin: 0 0 1rem;
      font-family: var(--font-display);
      font-size: var(--step-2);
      font-weight: 400;
    }

    .confirm__message {
      margin: 0 0 2rem;
      opacity: 0.8;
    }

    .confirm__actions {
      display: flex;
      justify-content: flex-end;
      gap: 1rem;
    }

    .confirm__danger {
      background: var(--danger);
      color: var(--paper);
    }
  `,
})
export class ConfirmDialogComponent {
  protected readonly options = inject<ConfirmOptions>(DIALOG_DATA);
  protected readonly dialogRef = inject<DialogRef<boolean>>(DialogRef);
}
