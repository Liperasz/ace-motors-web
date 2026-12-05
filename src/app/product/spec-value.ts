/** Valor de uma especificação separado em número (quando começa com um) e o resto do texto. */
export interface SpecValue {
  number: string | null;
  amount: number | null;
  decimals: number;
  unit: string;
  longUnit: boolean;
}

// número no formato brasileiro no começo do valor, como "2.150", "1,7" ou "15.000"
const LEADING_NUMBER = /^(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?)(?![\d.])\s*(.*)$/;

// unidades curtas ficam ao lado do número; textos maiores descem para baixo dele
const SHORT_UNIT_LENGTH = 6;

export function parseSpecValue(value: string): SpecValue {
  const match = value.trim().match(LEADING_NUMBER);

  if (!match) {
    return { number: null, amount: null, decimals: 0, unit: value.trim(), longUnit: false };
  }

  const [, number, unit] = match;
  const decimals = number.includes(',') ? number.split(',')[1].length : 0;
  const amount = Number(number.replaceAll('.', '').replace(',', '.'));

  return { number, amount, decimals, unit, longUnit: unit.length > SHORT_UNIT_LENGTH };
}

/** Escreve o número no formato brasileiro com as mesmas casas decimais do original. */
export function formatSpecNumber(amount: number, decimals: number, grouped: boolean): string {
  return amount.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: grouped,
  });
}
