import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ConfirmService } from '../core/confirm/confirm.service';
import { Address } from './account.models';
import { AddressService } from './address.service';
import { AddressesPage } from './addresses.page';

const ADDRESS: Address = {
  id: 8,
  street: 'Rua das Flores',
  number: '100',
  complement: null,
  neighborhood: 'Centro',
  city: 'Curitiba',
  state: 'PR',
  zipCode: '80000-000',
  createdAt: '2026-01-01T00:00:00Z',
};

function pageOf(content: Address[], number = 0, totalPages = 1) {
  return { content, page: { size: 10, number, totalElements: content.length, totalPages } };
}

describe('AddressesPage', () => {
  const addressService = { list: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() };
  const confirmService = { ask: vi.fn() };
  let element: HTMLElement;

  beforeEach(() => {
    vi.resetAllMocks();
    addressService.list.mockReturnValue(of(pageOf([ADDRESS])));
    addressService.remove.mockReturnValue(of(undefined));

    TestBed.configureTestingModule({
      providers: [
        { provide: AddressService, useValue: addressService },
        { provide: ConfirmService, useValue: confirmService },
      ],
    });
  });

  async function render(): Promise<void> {
    const fixture = TestBed.createComponent(AddressesPage);

    fixture.detectChanges();
    await fixture.whenStable();
    element = fixture.nativeElement;
  }

  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
  }

  it('lists the addresses', async () => {
    await render();

    expect(element.querySelector('[data-address]')?.textContent).toContain('Rua das Flores, 100');
  });

  it('loads the next page when "Carregar mais" is clicked', async () => {
    const second = { ...ADDRESS, id: 9, street: 'Rua Nova' };

    addressService.list.mockReturnValueOnce(of(pageOf([ADDRESS], 0, 2)));
    addressService.list.mockReturnValueOnce(of(pageOf([second], 1, 2)));
    await render();

    (element.querySelector('[data-more]') as HTMLButtonElement).click();
    TestBed.tick();

    expect(addressService.list).toHaveBeenLastCalledWith(1, 10);
    expect(element.querySelectorAll('[data-address]').length).toBe(2);
    expect(element.querySelector('[data-more]')).toBeNull();
  });

  it('shows the empty state', async () => {
    addressService.list.mockReturnValue(of(pageOf([])));
    await render();

    expect(element.textContent).toContain('Nenhum endereço salvo ainda.');
  });

  it('opens the form in place when editing', async () => {
    await render();

    (element.querySelector('[data-edit]') as HTMLButtonElement).click();
    TestBed.tick();

    expect(element.querySelector('am-address-form')).not.toBeNull();
    expect((element.querySelector('#address-street') as HTMLInputElement).value).toBe(
      'Rua das Flores',
    );
  });

  it('asks for confirmation before deleting and removes the address', async () => {
    confirmService.ask.mockResolvedValue(true);
    await render();

    (element.querySelector('[data-remove]') as HTMLButtonElement).click();
    await settle();

    expect(confirmService.ask).toHaveBeenCalled();
    expect(addressService.remove).toHaveBeenCalledWith(8);
    expect(element.querySelector('[data-address]')).toBeNull();
  });

  it('reloads from the first page after deleting while more pages remain', async () => {
    const second = { ...ADDRESS, id: 9, street: 'Rua Nova' };

    confirmService.ask.mockResolvedValue(true);
    addressService.list.mockReturnValueOnce(of(pageOf([ADDRESS], 0, 2)));
    addressService.list.mockReturnValueOnce(of(pageOf([second], 0, 1)));
    await render();

    (element.querySelector('[data-remove]') as HTMLButtonElement).click();
    await settle();

    // sem recarregar, a página 1 começaria depois do item que subiu e o pularia
    expect(addressService.list).toHaveBeenLastCalledWith(0, 10);
    expect(element.querySelector('[data-address]')?.textContent).toContain('Rua Nova');
    expect(element.querySelector('[data-more]')).toBeNull();
  });
});
