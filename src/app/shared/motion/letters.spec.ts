import { splitLetters } from './letters';

describe('splitLetters', () => {
  it('numbers the letters across the words, skipping the spaces', () => {
    const words = splitLetters(' Altitude  600 ');

    expect(words.map((word) => word.map((letter) => letter.char).join(''))).toEqual([
      'Altitude ',
      '600',
    ]);
    expect(words[1][0]).toEqual({ char: '6', order: 8 });
  });

  it('returns no words for an empty text', () => {
    expect(splitLetters('  ')).toEqual([]);
  });
});
