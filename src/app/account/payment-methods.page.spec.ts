import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ConfirmService } from '../core/confirm/confirm.service';
import { SavedPaymentMethod } from './account.models';
import { PaymentMethodsPage } from './payment-methods.page';
import { PaymentMethodService } from './payment-method.service';

const METHOD: SavedPaymentMethod = {
  id: 3,
  type: 'CREDIT_CARD',
  nickname: 'Meu Visa',
  maskedData: '**** 1111',
  createdAt: '2026-01-01T00:00:00Z',
};

function pageOf(content: SavedPaymentMethod[], number: number, totalPages: number) {
  return { content, page: { size: 10, number, totalElements: 11, totalPages } };
}

describe('PaymentMethodsPage', () => {
  const service = { listPage: vi.fn(), create: vi.fn(), rename: vi.fn(), remove: vi.fn() };
  const confirmService = { ask: vi.fn() };
  let element: HTMLElement;

  beforeEach(() => {
    vi.resetAllMocks();
    service.listPage.mockReturnValue(of(pageOf([METHOD], 0, 1)));
    service.remove.mockReturnValue(of(undefined));

    TestBed.configureTestingModule({
      providers: [
        { provide: PaymentMethodService, useValue: service },
        { provide: ConfirmService, useValue: confirmService },
      ],
    });
  });

  async function render(): Promise<void> {
    const fixture = TestBed.createComponent(PaymentMethodsPage);

    fixture.detectChanges();
    await fixture.whenStable();
    element = fixture.nativeElement;
  }

  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
  }

  function type(selector: string, value: string): void {
    const input = element.querySelector(selector) as HTMLInputElement;

    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  function submit(selector: string): void {
    (element.querySelector(selector) as HTMLFormElement).dispatchEvent(new Event('submit'));
  }

  it('lists the saved method with type, nickname and masked data', async () => {
    await render();

    expect(element.querySelector('[data-method]')?.textContent).toContain(
      'Cartão de crédito · Meu Visa · **** 1111',
    );
  });

  it('creates a credit card sending the digits only', async () => {
    service.create.mockReturnValue(of({ ...METHOD, id: 4 }));
    await render();

    (element.querySelector('[data-add]') as HTMLButtonElement).click();
    TestBed.tick();
    type('#method-nickname', 'Meu Visa');
    type('#method-data', '4111 1111 1111 1111');
    submit('[data-create-form]');
    await settle();

    expect(service.create).toHaveBeenCalledWith({
      type: 'CREDIT_CARD',
      nickname: 'Meu Visa',
      data: '4111111111111111',
    });
  });

  it('rejects a card number that fails the Luhn check', async () => {
    await render();

    (element.querySelector('[data-add]') as HTMLButtonElement).click();
    TestBed.tick();
    type('#method-nickname', 'Meu Visa');
    type('#method-data', '4111 1111 1111 1112');
    submit('[data-create-form]');
    await settle();

    expect(service.create).not.toHaveBeenCalled();
  });

  it('renames inline', async () => {
    service.rename.mockReturnValue(of({ ...METHOD, nickname: 'Visa do trabalho' }));
    await render();

    (element.querySelector('[data-rename]') as HTMLButtonElement).click();
    TestBed.tick();
    type('#method-rename', 'Visa do trabalho');
    submit('[data-rename-form]');
    await settle();

    expect(service.rename).toHaveBeenCalledWith(3, 'Visa do trabalho');
  });

  it('asks for confirmation before deleting', async () => {
    confirmService.ask.mockResolvedValue(false);
    await render();

    (element.querySelector('[data-remove]') as HTMLButtonElement).click();
    await settle();

    expect(confirmService.ask).toHaveBeenCalled();
    expect(service.remove).not.toHaveBeenCalled();
  });

  it('pages with "Carregar mais"', async () => {
    service.listPage
      .mockReturnValueOnce(of(pageOf([METHOD], 0, 2)))
      .mockReturnValueOnce(of(pageOf([{ ...METHOD, id: 4, nickname: 'Segundo' }], 1, 2)));
    await render();

    expect(service.listPage).toHaveBeenLastCalledWith(0, 10);

    (element.querySelector('[data-more]') as HTMLButtonElement).click();
    TestBed.tick();

    expect(service.listPage).toHaveBeenLastCalledWith(1, 10);
    expect(element.querySelectorAll('[data-method]').length).toBe(2);
    expect(element.querySelector('[data-more]')).toBeNull();
  });

  it('reloads from the first page after deleting while more pages remain', async () => {
    const second = { ...METHOD, id: 4, nickname: 'Segundo' };

    confirmService.ask.mockResolvedValue(true);
    service.listPage
      .mockReturnValueOnce(of(pageOf([METHOD], 0, 2)))
      .mockReturnValueOnce(of(pageOf([second], 0, 1)));
    await render();

    (element.querySelector('[data-remove]') as HTMLButtonElement).click();
    await settle();

    // sem recarregar, a página 1 começaria depois do item que subiu e o pularia
    expect(service.remove).toHaveBeenCalledWith(3);
    expect(service.listPage).toHaveBeenLastCalledWith(0, 10);
    expect(element.querySelectorAll('[data-method]').length).toBe(1);
    expect(element.querySelector('[data-more]')).toBeNull();
  });
});
