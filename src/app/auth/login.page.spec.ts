import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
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
          { path: 'verificar-email', children: [] },
          { path: '', children: [] },
        ]),
        { provide: AuthService, useValue: { login } },
      ],
    });

    harness = await RouterTestingHarness.create('/entrar?redirect=/colecao');
    element = harness.routeNativeElement as HTMLElement;
  });

  async function submit(
    email = 'ana@email.com',
    password = 'senha12345',
    settle = () => harness.fixture.whenStable(),
  ): Promise<void> {
    const [emailInput, passwordInput] = Array.from(element.querySelectorAll('input'));

    emailInput.value = email;
    emailInput.dispatchEvent(new Event('input'));
    passwordInput.value = password;
    passwordInput.dispatchEvent(new Event('input'));

    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await settle();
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

  it('shows the api message of a list body on 400', async () => {
    login.mockRejectedValue(
      new HttpErrorResponse({
        status: 400,
        error: [{ userMessage: 'Conta bloqueada. Entre em contato com o atendimento' }],
      }),
    );

    await submit();

    expect(element.textContent).toContain('Conta bloqueada. Entre em contato com o atendimento');
  });

  it('locks the form with a countdown on 429 and unlocks when it ends', async () => {
    vi.useFakeTimers();

    try {
      login.mockRejectedValue(
        new HttpErrorResponse({ status: 429, headers: new HttpHeaders({ 'Retry-After': '60' }) }),
      );

      // com timers falsos o whenStable não resolve; basta esvaziar as microtarefas
      await submit('ana@email.com', 'senha12345', () => vi.advanceTimersByTimeAsync(0));

      const button = element.querySelector<HTMLButtonElement>('button[type="submit"]')!;

      expect(element.textContent).toContain('Muitas tentativas. Tente de novo em 1:00.');
      expect(button.disabled).toBe(true);

      await vi.advanceTimersByTimeAsync(1000);
      harness.detectChanges();

      expect(element.textContent).toContain('Tente de novo em 0:59.');

      await vi.advanceTimersByTimeAsync(59_000);
      harness.detectChanges();

      expect(element.textContent).not.toContain('Muitas tentativas');
      expect(button.disabled).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('sends an unverified account to the code screen with the same email', async () => {
    login.mockRejectedValue(
      new HttpErrorResponse({
        status: 403,
        error: [
          { userMessage: 'Confirme o seu e-mail antes de entrar. Enviamos um código para ele.' },
        ],
      }),
    );

    await submit();

    expect(TestBed.inject(Router).url).toBe(
      '/verificar-email?email=ana@email.com&redirect=%2Fcolecao',
    );
  });

  it('sends to the code screen when the api tags the 403 as an unconfirmed email', async () => {
    login.mockRejectedValue(
      new HttpErrorResponse({
        status: 403,
        error: [{ code: 'auth.email-not-confirmed', userMessage: 'Confirme o seu e-mail.' }],
      }),
    );

    await submit();

    expect(TestBed.inject(Router).url).toBe(
      '/verificar-email?email=ana@email.com&redirect=%2Fcolecao',
    );
  });

  it('shows the api message of a 403 tagged with another code', async () => {
    login.mockRejectedValue(
      new HttpErrorResponse({
        status: 403,
        error: [{ code: 'auth.account-suspended', userMessage: 'Conta suspensa.' }],
      }),
    );

    await submit();

    expect(element.textContent).toContain('Conta suspensa.');
    expect(TestBed.inject(Router).url).toBe('/entrar?redirect=%2Fcolecao');
  });

  it('does not submit an invalid form', async () => {
    await submit('', '');

    expect(login).not.toHaveBeenCalled();
  });
});
