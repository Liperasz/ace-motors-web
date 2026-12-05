import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Page } from '../core/api/api.models';
import { ConfirmService } from '../core/confirm/confirm.service';
import { Phone } from './account.models';
import { PhoneService } from './phone.service';
import { formatPhone, PhonesPage } from './phones.page';

const PHONE: Phone = { id: 5, number: '11987654321', createdAt: '2026-01-01T00:00:00Z' };

function page(content: Phone[], number = 0, totalPages = 1): Page<Phone> {
  return { content, page: { size: 10, number, totalElements: content.length, totalPages } };
}

describe('PhonesPage', () => {
  const phoneService = { list: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() };
  const confirmService = { ask: vi.fn() };
  let element: HTMLElement;

  beforeEach(() => {
    vi.resetAllMocks();
    phoneService.list.mockReturnValue(of(page([PHONE])));
    phoneService.remove.mockReturnValue(of(undefined));

    TestBed.configureTestingModule({
      providers: [
        { provide: PhoneService, useValue: phoneService },
        { provide: ConfirmService, useValue: confirmService },
      ],
    });
  });

  async function render(): Promise<void> {
    const fixture = TestBed.createComponent(PhonesPage);

    fixture.detectChanges();
    await fixture.whenStable();
    element = fixture.nativeElement;
  }

  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
  }

  it('formats the phone as (11) 98765-4321', async () => {
    await render();

    expect(element.querySelector('[data-phone]')?.textContent).toContain('(11) 98765-4321');
    expect(formatPhone('1133334444')).toBe('(11) 3333-4444');
  });

  it('shows the empty state', async () => {
    phoneService.list.mockReturnValue(of(page([])));
    await render();

    expect(element.textContent).toContain('Nenhum telefone salvo ainda.');
  });

  it('sends digits only when adding', async () => {
    phoneService.create.mockReturnValue(of({ ...PHONE, id: 6 }));
    await render();

    (element.querySelector('[data-add]') as HTMLButtonElement).click();
    TestBed.tick();
    const input = element.querySelector('#phone-number') as HTMLInputElement;

    input.value = '(11) 98765-4321';
    input.dispatchEvent(new Event('input'));
    (element.querySelector('[data-phone-form]') as HTMLFormElement).dispatchEvent(
      new Event('submit'),
    );
    await settle();

    expect(phoneService.create).toHaveBeenCalledWith({ number: '11987654321' });
  });

  it('does not send an invalid phone', async () => {
    await render();

    (element.querySelector('[data-add]') as HTMLButtonElement).click();
    TestBed.tick();
    const input = element.querySelector('#phone-number') as HTMLInputElement;

    input.value = '123';
    input.dispatchEvent(new Event('input'));
    (element.querySelector('[data-phone-form]') as HTMLFormElement).dispatchEvent(
      new Event('submit'),
    );
    await settle();

    expect(phoneService.create).not.toHaveBeenCalled();
  });

  it('asks for confirmation before deleting', async () => {
    confirmService.ask.mockResolvedValue(false);
    await render();

    (element.querySelector('[data-remove]') as HTMLButtonElement).click();
    await settle();

    expect(confirmService.ask).toHaveBeenCalled();
    expect(phoneService.remove).not.toHaveBeenCalled();
  });

  it('deletes after the confirmation', async () => {
    confirmService.ask.mockResolvedValue(true);
    await render();

    (element.querySelector('[data-remove]') as HTMLButtonElement).click();
    await settle();

    expect(phoneService.remove).toHaveBeenCalledWith(5);
    expect(element.querySelector('[data-phone]')).toBeNull();
  });

  it('loads the next page on "Carregar mais"', async () => {
    const other = { ...PHONE, id: 6 };

    phoneService.list.mockReturnValueOnce(of(page([PHONE], 0, 2)));
    phoneService.list.mockReturnValueOnce(of(page([other], 1, 2)));
    await render();

    (element.querySelector('[data-more]') as HTMLButtonElement).click();
    TestBed.tick();

    expect(phoneService.list).toHaveBeenLastCalledWith(1, 10);
    expect(element.querySelectorAll('[data-phone]').length).toBe(2);
    expect(element.querySelector('[data-more]')).toBeNull();
  });

  it('reloads from the first page after deleting with more pages', async () => {
    confirmService.ask.mockResolvedValue(true);
    phoneService.list.mockReturnValueOnce(of(page([PHONE], 0, 2)));
    phoneService.list.mockReturnValueOnce(of(page([PHONE], 0, 1)));
    await render();

    (element.querySelector('[data-remove]') as HTMLButtonElement).click();
    await settle();

    expect(phoneService.list).toHaveBeenLastCalledWith(0, 10);
  });
});
