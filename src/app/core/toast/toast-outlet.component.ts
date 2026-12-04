import { Component, DestroyRef, effect, inject } from '@angular/core';
import { ToastService } from './toast.service';

const AUTO_DISMISS_MS = 5000;

@Component({
  selector: 'am-toast-outlet',
  host: { '[style.--toast-duration]': "autoDismissMs + 'ms'" },
  template: `
    <div class="toast-outlet" role="status" aria-live="polite">
      @for (toast of toastService.toasts(); track toast.id) {
        <p
          class="toast"
          [class.toast--error]="toast.kind === 'error'"
          animate.leave="toast--leaving"
        >
          {{ toast.message }}
        </p>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    .toast-outlet {
      position: fixed;
      right: var(--gutter);
      bottom: var(--gutter);
      z-index: 1100;
      display: flex;
      flex-direction: column;
      gap: var(--space-xs);
      width: min(24rem, calc(100vw - 2 * var(--gutter)));
    }

    // entra pela direita; o filete de baixo encolhe enquanto o aviso está na tela
    .toast {
      position: relative;
      margin: 0;
      padding: var(--space-s) var(--space-m);
      overflow: hidden;
      border: 1px solid var(--hairline);
      border-left: 1px solid var(--gold-line);
      background: rgb(23 23 23 / 0.92);
      backdrop-filter: blur(12px);
      box-shadow: 0 1.5rem 3rem rgb(0 0 0 / 0.45);
      color: var(--paper);
      font-family: var(--font-text);
      font-size: var(--step-0);
      line-height: 1.45;
      letter-spacing: 0.01em;
      animation: toast-in var(--dur-3) var(--ease-out) both;

      &::after {
        content: '';
        position: absolute;
        inset: auto 0 0;
        height: 1px;
        background: var(--gold-line);
        transform-origin: left center;
        animation: toast-timer var(--toast-duration) linear both;
      }
    }

    .toast--error {
      border-left-color: var(--danger);

      &::after {
        background: var(--danger);
      }
    }

    .toast--leaving {
      animation: toast-out var(--dur-2) var(--ease-in) both;
    }

    @keyframes toast-in {
      from {
        opacity: 0;
        transform: translateX(2rem);
      }
    }

    @keyframes toast-out {
      to {
        opacity: 0;
        transform: translateX(1rem);
      }
    }

    @keyframes toast-timer {
      to {
        transform: scaleX(0);
      }
    }
  `,
})
export class ToastOutletComponent {
  protected readonly toastService = inject(ToastService);
  protected readonly autoDismissMs = AUTO_DISMISS_MS;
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
