import { DatePipe } from '@angular/common';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';

export interface StatusHistoryChange {
  previousStatus: string | null;
  newStatus: string;
  changedByName: string | null;
  notes: string | null;
  updateTime: string;
}

export interface StatusHistoryDialogData {
  title: string;
  changes: StatusHistoryChange[];
  /** Rótulos de cada status, na língua da tela. */
  labels: Record<string, string>;
}

/** Linha do tempo das mudanças de status, da mais recente para a mais antiga. */
@Component({
  selector: 'am-status-history-dialog',
  imports: [DatePipe],
  template: `
    <h2 class="history__title">{{ data.title }}</h2>

    @if (changes.length > 0) {
      <ol class="history__list">
        @for (change of changes; track change.updateTime) {
          <li class="history__item">
            <p class="history__change">{{ describe(change) }}</p>
            <p class="history__meta">
              {{ change.updateTime | date: 'dd/MM/yyyy HH:mm' }}
              @if (change.changedByName) {
                · por {{ change.changedByName }}
              }
            </p>
            @if (change.notes) {
              <p class="history__notes">{{ change.notes }}</p>
            }
          </li>
        }
      </ol>
    } @else {
      <p class="history__empty">Nenhuma mudança registrada.</p>
    }

    <div class="history__actions">
      <button
        class="button button--ghost"
        type="button"
        cdkFocusInitial
        (click)="dialogRef.close()"
      >
        Fechar
      </button>
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--space-s);
      width: min(34rem, 100vw - 2rem);
      max-height: 85vh;
      padding: var(--space-l);
      border: 1px solid var(--hairline);
      border-top-color: var(--gold-line);
      background: var(--ink-raised);
      color: var(--paper);
      box-shadow: 0 2rem 4rem rgb(0 0 0 / 0.5);
      animation: history-fade var(--dur-1) var(--ease-out) both;
    }

    @keyframes history-fade {
      from {
        opacity: 0;
      }
    }

    p {
      margin: 0;
    }

    .history__title {
      margin: 0;
      font-size: var(--step-2);
    }

    .history__list {
      display: flex;
      flex-direction: column;
      gap: var(--space-xs);
      margin: 0;
      padding: 0;
      overflow-y: auto;
      list-style: none;
    }

    .history__item {
      padding-left: var(--space-s);
      border-left: 1px solid var(--gold-line);
    }

    .history__meta,
    .history__empty {
      color: var(--paper-muted);
      font-size: var(--step--1);
    }

    .history__notes {
      font-size: var(--step--1);
    }

    .history__actions {
      display: flex;
      justify-content: flex-end;
    }
  `,
})
export class StatusHistoryDialogComponent {
  protected readonly data = inject<StatusHistoryDialogData>(DIALOG_DATA);
  protected readonly dialogRef = inject<DialogRef<void, StatusHistoryDialogComponent>>(DialogRef);

  // ordenando sem alterar a lista recebida
  protected readonly changes = [...this.data.changes].sort(
    (a, b) => Date.parse(b.updateTime) - Date.parse(a.updateTime),
  );

  protected describe(change: StatusHistoryChange): string {
    const next = this.label(change.newStatus);

    if (!change.previousStatus) {
      return next;
    }

    return `${this.label(change.previousStatus)} → ${next}`;
  }

  private label(status: string): string {
    return this.data.labels[status] ?? status;
  }
}
