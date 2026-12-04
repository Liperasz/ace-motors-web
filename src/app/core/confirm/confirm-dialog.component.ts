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
        [class.button--danger]="options.danger"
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
    // diálogo que sobe com um feixe fraco na borda de cima
    :host {
      display: block;
      width: min(28rem, 100vw - 2rem);
      padding: var(--space-l);
      border: 1px solid var(--hairline);
      border-top-color: var(--gold-line);
      background:
        radial-gradient(70% 60% at 50% 0%, var(--beam), transparent 70%), var(--ink-raised);
      color: var(--paper);
      box-shadow: 0 2rem 4rem rgb(0 0 0 / 0.5);
      animation: confirm-rise var(--dur-3) var(--ease-out) both;
    }

    @keyframes confirm-rise {
      from {
        opacity: 0;
        transform: translateY(1.5rem);
      }
    }

    .confirm__title {
      margin: 0 0 var(--space-s);
      font-size: var(--step-3);
    }

    .confirm__message {
      margin: 0 0 var(--space-l);
      color: var(--paper-muted);
    }

    .confirm__actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: var(--space-s);
    }

    @media (max-width: 479px) {
      .confirm__actions .button {
        flex: 1 1 100%;
      }
    }
  `,
})
export class ConfirmDialogComponent {
  protected readonly options = inject<ConfirmOptions>(DIALOG_DATA);
  protected readonly dialogRef = inject<DialogRef<boolean>>(DialogRef);
}
