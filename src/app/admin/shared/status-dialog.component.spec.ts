import type { Mock } from 'vitest';
import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, of, throwError } from 'rxjs';
import {
  StatusDialogComponent,
  StatusDialogData,
  StatusDialogResult,
} from './status-dialog.component';

describe('StatusDialogComponent', () => {
  const data: StatusDialogData = {
    title: 'Alterar status',
    options: [
      { value: 'PAID', label: 'Pago' },
      { value: 'CANCELLED', label: 'Cancelado' },
    ],
    current: 'PAID',
  };

  let ref: DialogRef<StatusDialogResult | undefined, StatusDialogComponent>;

  beforeEach(() => {
    ref = TestBed.inject(Dialog).open<
      StatusDialogResult | undefined,
      StatusDialogData,
      StatusDialogComponent
    >(StatusDialogComponent, { data });
    TestBed.tick();
  });

  afterEach(() => {
    ref.close();
    document
      .querySelectorAll('.cdk-overlay-container')
      .forEach((container) => (container.innerHTML = ''));
  });

  function submitButton(): HTMLButtonElement {
    return document.querySelector<HTMLButtonElement>('[data-submit]')!;
  }

  function type(value: string): void {
    const textarea = document.querySelector<HTMLTextAreaElement>('textarea')!;

    textarea.value = value;
    textarea.dispatchEvent(new Event('input'));
    TestBed.tick();
  }

  it('cannot be submitted without notes', () => {
    let closed = false;
    ref.closed.subscribe(() => (closed = true));

    submitButton().click();
    TestBed.tick();

    expect(closed).toBe(false);
    expect(document.querySelector('.cdk-dialog-container')).not.toBeNull();
  });

  it('returns the chosen status and the notes', async () => {
    const result = firstValueFrom(ref.closed);

    document.querySelector<HTMLSelectElement>('select')!.value = 'CANCELLED';
    document.querySelector('select')!.dispatchEvent(new Event('change'));
    type('Pedido duplicado');
    submitButton().click();

    expect(await result).toEqual({ status: 'CANCELLED', notes: 'Pedido duplicado' });
  });

  it('shows the error handed back by the caller', () => {
    ref.componentInstance!.setError('Transição inválida.');
    TestBed.tick();

    expect(document.querySelector('[role="alert"]')?.textContent).toContain('Transição inválida.');
  });

  describe('with a submit callback', () => {
    let submit: Mock<NonNullable<StatusDialogData['submit']>>;

    beforeEach(() => {
      ref.close();
      submit = vi.fn<NonNullable<StatusDialogData['submit']>>();
      ref = TestBed.inject(Dialog).open<
        StatusDialogResult | undefined,
        StatusDialogData,
        StatusDialogComponent
      >(StatusDialogComponent, { data: { ...data, submit } });
      TestBed.tick();
    });

    it('stays open and shows the API message when the request fails', () => {
      submit.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({ status: 400, error: [{ userMessage: 'Transição inválida.' }] }),
        ),
      );
      let closed = false;
      ref.closed.subscribe(() => (closed = true));

      type('Motivo');
      submitButton().click();
      TestBed.tick();

      expect(closed).toBe(false);
      expect(document.querySelector('[role="alert"]')?.textContent).toContain(
        'Transição inválida.',
      );
      expect(submitButton().disabled).toBe(false);
    });

    it('closes with the result once the request succeeds', async () => {
      submit.mockReturnValue(of(null));
      const result = firstValueFrom(ref.closed);

      type('Motivo');
      submitButton().click();

      expect(await result).toEqual({ status: 'CANCELLED', notes: 'Motivo' });
    });
  });
});
