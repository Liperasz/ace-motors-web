import { formatSpecNumber, parseSpecValue } from './spec-value';

describe('parseSpecValue', () => {
  it('splits a grouped number from a short unit', () => {
    expect(parseSpecValue('2.150 cv')).toEqual({
      number: '2.150',
      amount: 2150,
      decimals: 0,
      unit: 'cv',
      longUnit: false,
    });
  });

  it('keeps the decimals of a comma number', () => {
    const value = parseSpecValue('1,7 s');

    expect(value.amount).toBe(1.7);
    expect(value.decimals).toBe(1);
  });

  it('marks a long rest of text as a long unit', () => {
    const value = parseSpecValue('1.000 km/h (Mach 0,935)');

    expect(value.number).toBe('1.000');
    expect(value.longUnit).toBe(true);
  });

  it('treats a value that does not start with a number as text', () => {
    expect(parseSpecValue('V12 6.5 aspirado').number).toBeNull();
    expect(parseSpecValue('6.5 litros').number).toBeNull();
  });
});

describe('formatSpecNumber', () => {
  it('writes the number in the Brazilian format', () => {
    expect(formatSpecNumber(15000, 0, true)).toBe('15.000');
    expect(formatSpecNumber(1.7, 1, false)).toBe('1,7');
  });
});
