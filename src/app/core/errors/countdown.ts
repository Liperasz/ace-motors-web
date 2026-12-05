import { HttpErrorResponse } from '@angular/common/http';
import { computed, DestroyRef, signal } from '@angular/core';

/** Espera usada quando a api limita com 429 sem dizer o prazo no Retry-After. */
export const DEFAULT_RETRY_SECONDS = 60;

/** Segundos que a api pede para esperar num 429, ou `null` quando o erro não é de limite. */
export function retryAfterSeconds(error: unknown): number | null {
  if (!(error instanceof HttpErrorResponse) || error.status !== 429) {
    return null;
  }

  const header = Number(error.headers.get('Retry-After'));

  return Number.isFinite(header) && header > 0 ? Math.ceil(header) : DEFAULT_RETRY_SECONDS;
}

/** Tempo no formato m:ss, para os botões e avisos de espera. */
export function formatClock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Contagem regressiva de segundos que trava um botão; o timer para sozinho quando a tela fecha. */
export class Countdown {
  readonly remaining = signal(0);
  readonly active = computed(() => this.remaining() > 0);

  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(destroyRef: DestroyRef) {
    destroyRef.onDestroy(() => clearInterval(this.timer));
  }

  // conta uma vez por segundo até zerar; começar de novo reinicia a contagem
  start(seconds: number): void {
    clearInterval(this.timer);
    this.remaining.set(seconds);

    this.timer = setInterval(() => {
      this.remaining.update((current) => current - 1);

      if (this.remaining() <= 0) {
        clearInterval(this.timer);
      }
    }, 1000);
  }
}
