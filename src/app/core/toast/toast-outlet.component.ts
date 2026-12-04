import { Component, DestroyRef, effect, inject } from '@angular/core';
import { ToastService } from './toast.service';

const AUTO_DISMISS_MS = 5000;

@Component({
  selector: 'am-toast-outlet',
  template: `
    <div class="toast-outlet" role="status" aria-live="polite">
      @for (toast of toastService.toasts(); track toast.id) {
        <p class="toast" [class.toast--error]="toast.kind === 'error'">{{ toast.message }}</p>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    .toast-outlet {
      position: fixed;
      right: 1.5rem;
      bottom: 1.5rem;
      z-index: 1000;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      max-width: min(360px, calc(100vw - 3rem));
    }

    .toast {
      margin: 0;
      padding: 0.875rem 1.125rem;
      background: var(--ink);
      color: var(--paper);
      border: 1px solid var(--gold-line);
      border-radius: 2px;
      font-family: var(--font-text);
      font-size: var(--step-0);
      line-height: 1.4;
      letter-spacing: 0.02em;
    }

    .toast--error {
      border-color: var(--danger);
    }
  `,
})
export class ToastOutletComponent {
  protected readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly scheduledIds = new Set<number>();

  constructor() {
    effect(() => {
      for (const toast of this.toastService.toasts()) {
        this.scheduleDismiss(toast.id);
      }
    });
  }

  private scheduleDismiss(toastId: number): void {
    if (this.scheduledIds.has(toastId)) {
      return;
    }

    this.scheduledIds.add(toastId);

    const timerId = setTimeout(() => this.toastService.dismiss(toastId), AUTO_DISMISS_MS);

    this.destroyRef.onDestroy(() => clearTimeout(timerId));
  }
}
