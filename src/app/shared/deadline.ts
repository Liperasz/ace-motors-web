const PAYMENT_WINDOW_MS = 60 * 60 * 1000;

/** Limite para pagar um pedido: uma hora depois de criado. */
export function paymentDeadline(createdAt: string): Date {
  return new Date(Date.parse(createdAt) + PAYMENT_WINDOW_MS);
}

/** Milissegundos que faltam para o prazo de pagamento, nunca negativo. */
export function remainingMs(createdAt: string, now = Date.now()): number {
  return Math.max(0, paymentDeadline(createdAt).getTime() - now);
}
