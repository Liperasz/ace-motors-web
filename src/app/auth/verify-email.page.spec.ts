import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { VerifyEmailPage } from './verify-email.page';

describe('VerifyEmailPage', () => {
  let harness: RouterTestingHarness;
  let element: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'verificar-email', component: VerifyEmailPage },
          { path: 'entrar', children: [] },
          { path: 'cadastro', children: [] },
        ]),
      ],
    });

    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create(
      '/verificar-email?email=ana@email.com&redirect=%2Fcolecao',
    );
    element = harness.routeNativeElement as HTMLElement;
  });

  function typeCode(code: string): void {
    const input = element.querySelector<HTMLInputElement>('#verify-code')!;

    input.value = code;
    input.dispatchEvent(new Event('input'));
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
  }

  it('confirms the code and sends the user to login keeping the redirect', async () => {
    typeCode('123456');

    const verify = http.expectOne((request) => request.url.endsWith('/auth/email-confirmation'));

    expect(verify.request.body).toEqual({ email: 'ana@email.com', code: '123456' });
    verify.flush(null, { status: 204, statusText: 'No Content' });

    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/entrar?redirect=%2Fcolecao'));
  });

  it('shows the api message when the code is wrong or expired', async () => {
    typeCode('123456');

    http
      .expectOne((request) => request.url.endsWith('/auth/email-confirmation'))
      .flush([{ userMessage: 'Código inválido ou vencido. Peça um novo.' }], {
        status: 400,
        statusText: 'Bad Request',
      });
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(element.textContent).toContain('Código inválido ou vencido. Peça um novo.');
    expect(TestBed.inject(Router).url).toBe(
      '/verificar-email?email=ana@email.com&redirect=%2Fcolecao',
    );
  });

  it('keeps only the digits of a pasted code', () => {
    typeCode('123 - 456');

    const verify = http.expectOne((request) => request.url.endsWith('/auth/email-confirmation'));

    expect(verify.request.body).toEqual({ email: 'ana@email.com', code: '123456' });
  });

  it('holds the confirm button for the Retry-After time after too many wrong codes', async () => {
    typeCode('123456');

    http
      .expectOne((request) => request.url.endsWith('/auth/email-confirmation'))
      .flush(
        [{ code: 'email-confirmation.too-many-attempts', userMessage: 'Muitas tentativas.' }],
        { status: 429, statusText: 'Too Many Requests', headers: { 'Retry-After': '90' } },
      );
    await harness.fixture.whenStable();
    harness.detectChanges();

    const confirm = element.querySelector<HTMLButtonElement>('button[type=submit]')!;

    expect(element.textContent).toContain('Muitas tentativas.');
    expect(confirm.disabled).toBe(true);
    expect(confirm.textContent).toContain('Tente de novo em 1:30');
  });

  it('holds the resend button for the Retry-After time after too many resends', async () => {
    element.querySelector<HTMLButtonElement>('.resend')!.click();

    http
      .expectOne((request) => request.url.endsWith('/auth/email-confirmation/resend'))
      .flush([{ code: 'email-confirmation.too-many-resends', userMessage: 'Muitos reenvios.' }], {
        status: 429,
        statusText: 'Too Many Requests',
        headers: { 'Retry-After': '300' },
      });
    await harness.fixture.whenStable();
    harness.detectChanges();

    const resend = element.querySelector<HTMLButtonElement>('.resend')!;

    expect(element.textContent).toContain('Muitos reenvios.');
    expect(resend.disabled).toBe(true);
    expect(resend.textContent).toContain('Reenviar código em 5:00');
  });

  it('does not submit a code that is not 6 digits', () => {
    typeCode('12a');
    harness.detectChanges();

    http.expectNone((request) => request.url.endsWith('/auth/email-confirmation'));

    expect(element.textContent).toContain('O código tem 6 números.');
  });

  it('asks for a new code and blocks resending until the cooldown ends', async () => {
    vi.useFakeTimers();

    try {
      element.querySelector<HTMLButtonElement>('.resend')!.click();

      http
        .expectOne((request) => request.url.endsWith('/auth/email-confirmation/resend'))
        .flush(null, {
          status: 204,
          statusText: 'No Content',
        });
      await vi.advanceTimersByTimeAsync(0);
      harness.detectChanges();

      const button = element.querySelector<HTMLButtonElement>('.resend')!;

      expect(button.disabled).toBe(true);
      expect(button.textContent).toContain('Reenviar código em 1:00');

      await vi.advanceTimersByTimeAsync(60_000);
      harness.detectChanges();

      expect(button.disabled).toBe(false);
      expect(button.textContent).toContain('Reenviar código');
    } finally {
      vi.useRealTimers();
    }
  });
});
