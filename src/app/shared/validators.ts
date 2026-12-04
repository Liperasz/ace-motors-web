import { AbstractControl, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';

const encoder = new TextEncoder();

/** Limita o tamanho em bytes UTF-8 (o bcrypt do backend corta a senha em 72 bytes). */
export function maxBytes(max: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const actual = encoder.encode(String(control.value ?? '')).length;

    return actual > max ? { maxBytes: { max, actual } } : null;
  };
}

export const zipCode: ValidatorFn = (control) => {
  const value = String(control.value ?? '');

  return !value || /^\d{5}-?\d{3}$/.test(value) ? null : { zipCode: true };
};

export const phoneNumber: ValidatorFn = (control) => {
  const value = String(control.value ?? '');
  const digitCount = value.replace(/\D/g, '').length;

  return !value || (digitCount >= 10 && digitCount <= 11) ? null : { phoneNumber: true };
};

export const cardNumber: ValidatorFn = (control) => {
  const value = String(control.value ?? '');

  if (!value) {
    return null;
  }

  if (!/^[\d ]+$/.test(value)) {
    return { cardNumber: true };
  }

  const digits = value.replace(/ /g, '');

  if (digits.length < 12 || digits.length > 19) {
    return { cardNumber: true };
  }

  // algoritmo de Luhn: dobra um dígito sim, um não, a partir da direita
  let sum = 0;

  for (let index = 0; index < digits.length; index++) {
    let digit = Number(digits[digits.length - 1 - index]);

    if (index % 2 === 1) {
      digit *= 2;

      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
  }

  return sum % 10 === 0 ? null : { cardNumber: true };
};

/** Exige que o valor seja igual ao do campo irmão informado. */
export function matchField(field: string): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const sibling = control.parent?.get(field);

    return sibling && sibling.value !== control.value ? { mismatch: true } : null;
  };
}

export const PASSWORD_VALIDATORS = [Validators.required, Validators.minLength(8), maxBytes(72)];

export const PASSWORD_MESSAGES = {
  required: 'Informe a senha.',
  minlength: 'A senha precisa ter pelo menos 8 caracteres.',
  maxBytes: 'A senha pode ter no máximo 72 bytes (letras acentuadas contam 2).',
};
