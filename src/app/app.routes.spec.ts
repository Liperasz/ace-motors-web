import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Title } from '@angular/platform-browser';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, TitleStrategy } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { PageTitleStrategy } from './core/title/page-title.strategy';

describe('app routes', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(routes),
        { provide: TitleStrategy, useClass: PageTitleStrategy },
      ],
    });
  });

  it('redirects unknown urls to the not-found page', async () => {
    await RouterTestingHarness.create('/nada');

    expect(TestBed.inject(Router).url).toBe('/pagina-nao-encontrada');
  });

  it('titles the not-found page', async () => {
    await RouterTestingHarness.create('/nada');

    expect(TestBed.inject(Title).getTitle()).toBe('Página não encontrada | Ace Motors');
  });

  it('shows the not-authorized copy', async () => {
    const harness = await RouterTestingHarness.create('/nao-autorizado');

    expect(harness.routeNativeElement?.textContent).toContain('Esta área é reservada.');
  });
});
