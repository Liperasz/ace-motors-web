import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { AdminShellComponent } from './admin-shell.component';
import { adminHomeRedirect } from './admin.routes';

describe('admin shell', () => {
  const authorities = signal<string[]>([]);

  beforeEach(() => {
    authorities.set(['ROLE_SEARCH_ORDER']);

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            hasPermission: (...roles: string[]) =>
              roles.some((role) => authorities().includes(role)),
          },
        },
      ],
    });
  });

  it('lists only the sections the administrator can see', async () => {
    const fixture = TestBed.createComponent(AdminShellComponent);
    await fixture.whenStable();

    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Pedidos');
    expect(text).toContain('Produtos');
    expect(text).toContain('Categorias');
    expect(text).toContain('Avaliações');
    expect(text).not.toContain('Painel');
    expect(text).not.toContain('Clientes');
    expect(text).not.toContain('Cupons');
    expect(text).not.toContain('Administradores');
  });

  it('redirects /admin to the first visible section', () => {
    const redirect = () => TestBed.runInInjectionContext(() => adminHomeRedirect());

    expect(redirect()).toBe('/admin/pedidos');

    authorities.set(['ROLE_VIEW_REPORTS', 'ROLE_SEARCH_ORDER']);

    expect(redirect()).toBe('/admin/painel');
  });

  it('falls back to the products section for an admin with no listing permission', () => {
    authorities.set([]);

    expect(TestBed.runInInjectionContext(() => adminHomeRedirect())).toBe('/admin/produtos');
  });
});
