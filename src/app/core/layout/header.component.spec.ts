import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { CartService } from '../../cart/cart.service';
import { MotionService } from '../motion/motion.service';
import { ToastService } from '../toast/toast.service';
import { AuthService } from '../auth/auth.service';
import { HeaderComponent } from './header.component';

@Component({ template: '' })
class StubPage {}

describe('HeaderComponent', () => {
  const compact = new BehaviorSubject({ matches: true, breakpoints: {} });
  const cartCount = signal(0);
  const logout = vi.fn();
  const clearSession = vi.fn();
  const lockScroll = vi.fn();
  const profile = signal<{ name: string; userType: string } | null>(null);
  let fixture: ComponentFixture<HeaderComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    profile.set(null);
    cartCount.set(0);
    logout.mockReset().mockResolvedValue(undefined);
    clearSession.mockReset();
    lockScroll.mockReset();

    await TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'colecao', component: StubPage }]),
        { provide: CartService, useValue: { count: cartCount } },
        { provide: BreakpointObserver, useValue: { observe: () => compact } },
        { provide: MotionService, useValue: { reduced: () => true, lockScroll } },
        {
          provide: AuthService,
          useValue: { profile, isLoggedIn: () => profile() !== null, logout, clearSession },
        },
      ],
    }).compileComponents();
  });

  async function render(isCompact: boolean): Promise<void> {
    compact.next({ matches: isCompact, breakpoints: {} });

    fixture = TestBed.createComponent(HeaderComponent);
    element = fixture.nativeElement;
    await fixture.whenStable();
  }

  function menuButton(): HTMLButtonElement | null {
    return element.querySelector('.menu-trigger');
  }

  it('hides the links behind the menu trigger below the breakpoint', async () => {
    await render(true);

    expect(menuButton()?.textContent).toContain('Abrir menu');
    expect(element.querySelector('.header__nav')).toBeNull();
    expect(element.querySelector('.menu')).toBeNull();
  });

  it('opens a stacked list of links when Menu is clicked and closes it with Escape', async () => {
    await render(true);

    menuButton()!.click();
    await fixture.whenStable();

    const overlay = element.querySelector('.menu')!;

    expect(overlay.textContent).toContain('Coleção');
    expect(overlay.textContent).toContain('Concierge');
    expect(overlay.textContent).toContain('Carrinho');
    expect(overlay.textContent).toContain('Entrar');
    expect(overlay.textContent).toContain('Fechar menu');
    expect(lockScroll).toHaveBeenCalledWith(true);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();

    expect(element.querySelector('.menu')).toBeNull();
    expect(lockScroll).toHaveBeenLastCalledWith(false);
  });

  it('closes the overlay when a link is followed', async () => {
    await render(true);

    menuButton()!.click();
    await fixture.whenStable();

    element.querySelector<HTMLAnchorElement>('.menu a[href="/colecao"]')!.click();
    await fixture.whenStable();

    expect(element.querySelector('.menu')).toBeNull();
  });

  it('leaves the cart out for an administrator, inline and in the overlay', async () => {
    profile.set({ name: 'Administrador', userType: 'ADMINISTRATOR' });
    await render(false);

    expect(element.querySelector('a[href="/carrinho"]')).toBeNull();

    profile.set({ name: 'Ana', userType: 'CLIENT' });
    await fixture.whenStable();

    expect(element.querySelector('a[href="/carrinho"]')).toBeTruthy();
  });

  it('keeps the inline navigation above the breakpoint', async () => {
    await render(false);

    expect(menuButton()).toBeNull();
    expect(element.querySelector('.header__nav')?.textContent).toContain('Coleção');
  });

  it('shows the cart count in the inline navigation only when there are items', async () => {
    await render(false);

    const cartLink = () => element.querySelector('.header__nav--end a[href="/carrinho"]')!;

    expect(cartLink().getAttribute('aria-label')).toBe('Carrinho');
    expect(element.querySelector('.header__count')).toBeNull();

    cartCount.set(3);
    await fixture.whenStable();

    expect(cartLink().getAttribute('aria-label')).toBe('Carrinho (3)');
    expect(element.querySelector('.header__count')?.textContent).toContain('3');
  });

  it('shows the cart count in the compact overlay', async () => {
    cartCount.set(2);
    await render(true);

    menuButton()!.click();
    await fixture.whenStable();

    const cartLink = element.querySelector('.menu a[href="/carrinho"]')!;

    expect(cartLink.getAttribute('aria-label')).toBe('Carrinho (2)');
    expect(cartLink.textContent).toContain('2');
  });

  describe('user menu', () => {
    function openUserMenu(): HTMLElement {
      element.querySelector<HTMLButtonElement>('.header__user')!.click();
      fixture.detectChanges();

      return document.querySelector<HTMLElement>('.header__menu')!;
    }

    it('lists Minha conta, Pedidos and Sair for a client', async () => {
      profile.set({ name: 'Ana Souza', userType: 'CLIENT' });
      await render(false);

      const menu = openUserMenu();

      expect(menu.textContent).toContain('Minha conta');
      expect(menu.textContent).toContain('Pedidos');
      expect(menu.textContent).toContain('Sair');
    });

    it('leaves Pedidos out for an administrator', async () => {
      profile.set({ name: 'Admin Root', userType: 'ADMINISTRATOR' });
      await render(false);

      const menu = openUserMenu();

      expect(menu.textContent).toContain('Minha conta');
      expect(menu.textContent).not.toContain('Pedidos');
    });

    it('offers the Painel link only to an administrator', async () => {
      profile.set({ name: 'Admin Root', userType: 'ADMINISTRATOR' });
      await render(false);

      expect(openUserMenu().querySelector('a[href="/admin"]')?.textContent).toContain('Painel');
    });

    it('leaves the Painel link out for a client', async () => {
      profile.set({ name: 'Ana Souza', userType: 'CLIENT' });
      await render(false);

      expect(openUserMenu().querySelector('a[href="/admin"]')).toBeNull();
    });

    it('lists the same links in the compact overlay', async () => {
      profile.set({ name: 'Ana Souza', userType: 'CLIENT' });
      await render(true);

      menuButton()!.click();
      await fixture.whenStable();

      const overlay = element.querySelector('.menu')!;

      expect(overlay.textContent).toContain('Minha conta');
      expect(overlay.textContent).toContain('Pedidos');
    });

    it('goes home with a farewell toast after logging out from the menu', async () => {
      profile.set({ name: 'Ana Souza', userType: 'CLIENT' });
      await render(false);
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
      const show = vi.spyOn(TestBed.inject(ToastService), 'show');

      const menu = openUserMenu();
      Array.from(menu.querySelectorAll<HTMLElement>('button'))
        .find((button) => button.textContent?.includes('Sair'))!
        .click();
      await fixture.whenStable();

      expect(logout).toHaveBeenCalled();
      expect(navigate).toHaveBeenCalledWith('/');
      expect(show).toHaveBeenCalledWith('Até breve.');
    });

    it('clears the session and still goes home when the logout request fails', async () => {
      profile.set({ name: 'Ana Souza', userType: 'CLIENT' });
      logout.mockRejectedValue(new Error('offline'));
      await render(true);
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

      menuButton()!.click();
      await fixture.whenStable();
      element.querySelector<HTMLButtonElement>('.menu__logout')!.click();
      await fixture.whenStable();

      expect(clearSession).toHaveBeenCalled();
      expect(navigate).toHaveBeenCalledWith('/');
    });
  });
});
