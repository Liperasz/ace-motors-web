/** Letra de um título que sobe da máscara, com a sua posição no título inteiro. */
export interface Letter {
  char: string;
  order: number;
}

/**
 * Quebra o texto em palavras e letras numeradas em sequência, para escalonar a subida letra a letra.
 * O espaço entre as palavras vai no fim de cada palavra (menos a última), para o texto continuar legível.
 */
export function splitLetters(text: string): Letter[][] {
  const words = text
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);
  let order = 0;

  return words.map((word, index) => {
    const chars = Array.from(index < words.length - 1 ? `${word} ` : word);

    return chars.map((char) => ({ char, order: char === ' ' ? order : order++ }));
  });
}
