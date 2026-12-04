import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Address } from '../../account/account.models';
import { apiUrl } from '../../core/api/api-url';
import { AddressFormComponent } from './address-form.component';

const ADDRESS: Address = {
  id: 9,
  street: 'Rua das Flores',
  number: '10',
  complement: null,
  neighborhood: 'Centro',
  city: 'Curitiba',
  state: 'PR',
  zipCode: '80000-000',
  createdAt: '2026-12-01T10:00:00Z',
};

describe('AddressFormComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function render(address: Address | null = null) {
    const fixture = TestBed.createComponent(AddressFormComponent);

    fixture.componentRef.setInput('address', address);
    fixture.detectChanges();

    return fixture;
  }

  function fill(root: HTMLElement, values: Record<string, string>): void {
    for (const [name, value] of Object.entries(values)) {
      const control = root.querySelector<HTMLInputElement>(`[formControlName="${name}"]`)!;

      control.value = value;
      control.dispatchEvent(new Event(control.tagName === 'SELECT' ? 'change' : 'input'));
    }
  }

  it('offers the 27 states', () => {
    const fixture = render();
    const options = fixture.nativeElement.querySelectorAll('select option:not([value=""])');

    expect(options.length).toBe(27);
  });

  it('rejects a malformed zip code and sends nothing', async () => {
    const fixture = render();
    const root: HTMLElement = fixture.nativeElement;

    fill(root, {
      street: 'Rua A',
      number: '1',
      neighborhood: 'Centro',
      city: 'Curitiba',
      state: 'PR',
      zipCode: '0131-100',
    });
    root.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(root.textContent).toContain('CEP');
    http.expectNone(apiUrl('/me/addresses'));
  });

  it('creates the address and emits it', () => {
    const fixture = render();
    const root: HTMLElement = fixture.nativeElement;
    const saved = vi.fn();

    fixture.componentInstance.saved.subscribe(saved);
    fill(root, {
      street: 'Rua A',
      number: '1',
      neighborhood: 'Centro',
      city: 'Curitiba',
      state: 'PR',
      zipCode: '80000-000',
    });
    root.querySelector('form')!.dispatchEvent(new Event('submit'));

    const request = http.expectOne(apiUrl('/me/addresses'));

    expect(request.request.method).toBe('POST');
    expect(request.request.body.complement).toBeNull();

    request.flush(ADDRESS);

    expect(saved).toHaveBeenCalledWith(ADDRESS);
  });

  it('updates an existing address', () => {
    const fixture = render(ADDRESS);

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));

    const request = http.expectOne(apiUrl('/me/addresses/9'));

    expect(request.request.method).toBe('PUT');
    expect(request.request.body.street).toBe('Rua das Flores');

    request.flush(ADDRESS);
  });
});
