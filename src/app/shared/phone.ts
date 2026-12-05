/** Mostra só os dígitos como `(11) 98765-4321`; devolve o texto original se o tamanho for estranho. */
export function formatPhone(number: string): string {
  const digits = number.replace(/\D/g, '');

  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }

  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }

  return number;
}
