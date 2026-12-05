import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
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

  it('cannot be submitted without notes', async () => {
    submitButton().click();
    TestBed.tick();

    let closed = false;
    ref.closed.subscribe(() => (closed = true));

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
});
