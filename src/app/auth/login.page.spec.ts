import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthService } from '../core/auth/auth.service';
import { LoginPage } from './login.page';

describe('LoginPage', () => {
  let login: ReturnType<typeof vi.fn>;
  let harness: RouterTestingHarness;
  let element: HTMLElement;

  beforeEach(async () => {
    login = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'entrar', component: LoginPage },
          { path: 'colecao', children: [] },
          { path: '', children: [] },
        ]),
        { provide: AuthService, useValue: { login } },
      ],
    });

    harness = await RouterTestingHarness.create('/entrar?redirect=/colecao');
    element = harness.routeNativeElement as HTMLElement;
  });

  async function submit(email = 'ana@email.com', password = 'senha12345'): Promise<void> {
    const [emailInput, passwordInput] = Array.from(element.querySelectorAll('input'));

    emailInput.value = email;
    emailInput.dispatchEvent(new Event('input'));
    passwordInput.value = password;
    passwordInput.dispatchEvent(new Event('input'));

    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  it('logs in with the form values and follows the redirect param', async () => {
    login.mockResolvedValue({});

    await submit();

    expect(login).toHaveBeenCalledWith('ana@email.com', 'senha12345');
    expect(TestBed.inject(Router).url).toBe('/colecao');
  });

  it('shows the inline message on invalid credentials', async () => {
    login.mockRejectedValue(
      new HttpErrorResponse({ status: 400, error: { error: 'invalid_grant' } }),
    );

    await submit();

    expect(element.textContent).toContain('E-mail ou senha incorretos.');
  });

  it('shows the server message when rate limited', async () => {
    login.mockRejectedValue(
      new HttpErrorResponse({ status: 429, error: [{ userMessage: 'Muitas tentativas.' }] }),
    );

    await submit();

    expect(element.textContent).toContain('Muitas tentativas.');
  });

  it('does not submit an invalid form', async () => {
    await submit('', '');

    expect(login).not.toHaveBeenCalled();
  });
});
