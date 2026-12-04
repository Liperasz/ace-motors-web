/** Indica se a vitrine ocupa duas colunas (padrão fixo: primeira e última de cada grupo de quatro). */
export function isDoubleTile(index: number): boolean {
  return index % 4 === 0 || index % 4 === 3;
}
