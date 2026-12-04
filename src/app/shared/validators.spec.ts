import { FormControl, FormGroup } from '@angular/forms';
import { cardNumber, matchField, maxBytes, phoneNumber, zipCode } from './validators';

describe('validators', () => {
  it('maxBytes counts UTF-8 bytes', () => {
    expect(maxBytes(72)(new FormControl('a'.repeat(72)))).toBeNull();
    expect(maxBytes(72)(new FormControl('ç'.repeat(37)))).toEqual({ maxBytes: expect.anything() });
  });

  it('cardNumber applies Luhn and length', () => {
    expect(cardNumber(new FormControl('4111 1111 1111 1111'))).toBeNull();
    expect(cardNumber(new FormControl('4111 1111 1111 1112'))).toEqual({ cardNumber: true });
    expect(cardNumber(new FormControl('0000'))).toEqual({ cardNumber: true });
  });

  it('zipCode accepts 8 digits with optional hyphen', () => {
    expect(zipCode(new FormControl('01310-100'))).toBeNull();
    expect(zipCode(new FormControl('01310100'))).toBeNull();
    expect(zipCode(new FormControl('0131-100'))).toEqual({ zipCode: true });
  });

  it('phoneNumber accepts 10 or 11 digits', () => {
    expect(phoneNumber(new FormControl('(11) 98765-4321'))).toBeNull();
    expect(phoneNumber(new FormControl('12345'))).toEqual({ phoneNumber: true });
  });

  it('matchField compares with the sibling control', () => {
    const group = new FormGroup({
      password: new FormControl('abc'),
      confirm: new FormControl('abd', matchField('password')),
    });

    // o validador roda antes de o controle ter pai, então revalida
    group.controls.confirm.updateValueAndValidity();

    expect(group.controls.confirm.errors).toEqual({ mismatch: true });

    group.controls.confirm.setValue('abc');

    expect(group.controls.confirm.errors).toBeNull();
  });
});
