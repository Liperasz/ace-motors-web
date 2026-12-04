import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { ForgotPasswordPage } from './forgot-password.page';

const SENTENCE =
  'Se o e-mail estiver cadastrado, você vai receber um link para criar uma senha nova.';

describe('ForgotPasswordPage', () => {
  let harness: RouterTestingHarness;
  let element: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'esqueci-a-senha', component: ForgotPasswordPage }]),
      ],
    });

    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create('/esqueci-a-senha');
    element = harness.routeNativeElement as HTMLElement;
  });

  async function submit(status: number, body: object | null = null): Promise<void> {
    const input = element.querySelector('input')!;

    input.value = 'ana@email.com';
    input.dispatchEvent(new Event('input'));
    element.querySelector('form')!.dispatchEvent(new Event('submit'));

    const request = http.expectOne((candidate) =>
      candidate.url.endsWith('/auth/password-recovery'),
    );

    expect(request.request.body).toEqual({ email: 'ana@email.com' });
    request.flush(body, { status, statusText: 'x' });
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  it('shows the neutral sentence on 204', async () => {
    await submit(204);

    expect(element.textContent).toContain(SENTENCE);
  });

  it('shows the same sentence on 404', async () => {
    await submit(404, [{ userMessage: 'Usuário não encontrado' }]);

    expect(element.textContent).toContain(SENTENCE);
    expect(element.textContent).not.toContain('não encontrado');
  });

  it('shows the user message on 503', async () => {
    await submit(503, [{ userMessage: 'Não foi possível enviar o e-mail agora.' }]);

    expect(element.textContent).toContain('Não foi possível enviar o e-mail agora.');
    expect(element.textContent).not.toContain(SENTENCE);
  });
});
