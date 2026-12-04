import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { ToastService } from '../core/toast/toast.service';
import { LoginPage } from './login.page';
import { ResetPasswordPage } from './reset-password.page';

describe('ResetPasswordPage', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'reset-password', component: ResetPasswordPage },
          { path: 'entrar', component: LoginPage },
        ]),
      ],
    });

    http = TestBed.inject(HttpTestingController);
  });

  async function open(
    url: string,
  ): Promise<{ harness: RouterTestingHarness; element: HTMLElement }> {
    const harness = await RouterTestingHarness.create(url);

    return { harness, element: harness.routeNativeElement as HTMLElement };
  }

  function submit(element: HTMLElement): void {
    const [password, confirm] = Array.from(element.querySelectorAll('input'));

    password.value = 'senha12345';
    password.dispatchEvent(new Event('input'));
    confirm.value = 'senha12345';
    confirm.dispatchEvent(new Event('input'));
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
  }

  it('shows the invalid link message when there is no token', async () => {
    const { element } = await open('/reset-password');

    expect(element.textContent).toContain('Este link não é válido.');
    expect(element.querySelector('a[href="/esqueci-a-senha"]')).not.toBeNull();
    expect(element.querySelector('form')).toBeNull();
  });

  it('sends the new password, toasts and goes to the login on 204', async () => {
    const { harness, element } = await open('/reset-password?token=abc');

    submit(element);

    const request = http.expectOne((candidate) => candidate.url.endsWith('/auth/password-reset'));

    expect(request.request.body).toEqual({ token: 'abc', newPassword: 'senha12345' });
    request.flush(null, { status: 204, statusText: 'No Content' });
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/entrar');
    expect(TestBed.inject(ToastService).toasts()[0].message).toBe(
      'Senha criada. Agora é só entrar.',
    );
  });

  it('shows the expired link message with the link on 400', async () => {
    const { harness, element } = await open('/reset-password?token=abc');

    submit(element);
    http
      .expectOne((candidate) => candidate.url.endsWith('/auth/password-reset'))
      .flush([{ userMessage: 'x' }], { status: 400, statusText: 'Bad Request' });
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(element.textContent).toContain('Este link venceu ou já foi usado. Peça um novo.');
    expect(element.querySelector('a[href="/esqueci-a-senha"]')).not.toBeNull();
  });
});
