import { Injectable, signal } from '@angular/core';

export type ToastKind = 'info' | 'error';

export interface Toast {
  id: number;
  message: string;
  kind: ToastKind;
}

/** Queues short feedback messages for the `<am-toast-outlet>` to render. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly toastList = signal<Toast[]>([]);
  private nextId = 1;

  readonly toasts = this.toastList.asReadonly();

  show(message: string, kind: ToastKind = 'info'): void {
    const toast: Toast = { id: this.nextId++, message, kind };

    this.toastList.update((toasts) => [...toasts, toast]);
  }

  dismiss(id: number): void {
    this.toastList.update((toasts) => toasts.filter((toast) => toast.id !== id));
  }
}
