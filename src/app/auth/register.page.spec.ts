import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { RegisterPage } from './register.page';
import { VerifyEmailPage } from './verify-email.page';

describe('RegisterPage', () => {
  let harness: RouterTestingHarness;
  let element: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'cadastro', component: RegisterPage },
          { path: 'verificar-email', component: VerifyEmailPage },
          { path: 'colecao', children: [] },
          { path: '', children: [] },
        ]),
      ],
    });

    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create('/cadastro?redirect=%2Fcolecao');
    element = harness.routeNativeElement as HTMLElement;
  });

  function fill(values: string[]): void {
    const inputs = Array.from(element.querySelectorAll('input'));

    values.forEach((value, index) => {
      inputs[index].value = value;
      inputs[index].dispatchEvent(new Event('input'));
    });

    element.querySelector('form')!.dispatchEvent(new Event('submit'));
  }

  const valid = ['Ana Souza', 'ana@email.com', 'senha12345', 'senha12345'];

  it('sends the code and hands off to verification keeping the redirect param', async () => {
    fill(valid);

    const register = http.expectOne((request) => request.url.endsWith('/auth/register'));

    expect(register.request.body).toEqual({
      name: 'Ana Souza',
      email: 'ana@email.com',
      password: 'senha12345',
    });
    register.flush(null, { status: 201, statusText: 'Created' });

    await vi.waitFor(() =>
      expect(TestBed.inject(Router).url).toBe(
        '/verificar-email?email=ana@email.com&redirect=%2Fcolecao',
      ),
    );

    // sem login automático: a conta ainda não está confirmada
    http.expectNone((request) => request.url.endsWith('/oauth/token'));
  });

  it('shows the api message on 409', async () => {
    fill(valid);

    http
      .expectOne((request) => request.url.endsWith('/auth/register'))
      .flush([{ userMessage: 'Já existe uma conta com este e-mail.' }], {
        status: 409,
        statusText: 'Conflict',
      });
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(element.textContent).toContain('Já existe uma conta com este e-mail.');
    expect(TestBed.inject(Router).url).toBe('/cadastro?redirect=%2Fcolecao');
  });

  it('does not submit when the passwords differ', () => {
    fill(['Ana Souza', 'ana@email.com', 'senha12345', 'outra-senha']);
    harness.detectChanges();

    http.expectNone((request) => request.url.endsWith('/auth/register'));

    expect(element.textContent).toContain('As senhas não são iguais.');
  });
});
