import { formatPhone } from './phone';

describe('formatPhone', () => {
  it('formats mobile and landline numbers with the area code', () => {
    expect(formatPhone('11987654321')).toBe('(11) 98765-4321');
    expect(formatPhone('1133334444')).toBe('(11) 3333-4444');
  });

  it('keeps a number of unexpected length as it came', () => {
    expect(formatPhone('123')).toBe('123');
  });
});
