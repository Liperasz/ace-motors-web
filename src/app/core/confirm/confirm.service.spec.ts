import { TestBed } from '@angular/core/testing';
import { ConfirmService } from './confirm.service';

describe('ConfirmService', () => {
  const options = {
    title: 'Cancelar pedido',
    message: 'Tem certeza?',
    confirmLabel: 'Cancelar pedido',
  };

  let service: ConfirmService;

  beforeEach(() => {
    service = TestBed.inject(ConfirmService);
  });

  afterEach(() => {
    document
      .querySelectorAll('.cdk-overlay-container')
      .forEach((container) => (container.innerHTML = ''));
  });

  it('resolves true on the confirm button', async () => {
    const result = service.ask(options);

    document.querySelector<HTMLButtonElement>('[data-confirm]')!.click();

    expect(await result).toBe(true);
  });

  it('resolves false on the cancel button with the default label', async () => {
    const result = service.ask(options);
    TestBed.tick();

    const cancel = document.querySelector<HTMLButtonElement>('[data-cancel]')!;

    expect(cancel.textContent).toContain('Voltar');

    cancel.click();

    expect(await result).toBe(false);
  });

  it('resolves false on Escape', async () => {
    const result = service.ask(options);

    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }),
    );
    document
      .querySelector('.cdk-dialog-container')
      ?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }),
      );

    expect(await result).toBe(false);
  });
});
