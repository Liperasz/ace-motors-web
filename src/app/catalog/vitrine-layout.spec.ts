import { isDoubleTile } from './vitrine-layout';

describe('isDoubleTile', () => {
  it('is true for the first and last tile of each group of four', () => {
    expect([0, 3, 4, 7, 8, 11].every((index) => isDoubleTile(index))).toBe(true);
  });

  it('is false for the two middle tiles of each group of four', () => {
    expect([1, 2, 5, 6, 9, 10].some((index) => isDoubleTile(index))).toBe(false);
  });
});
