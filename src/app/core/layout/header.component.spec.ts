import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { CartService } from '../../cart/cart.service';
import { AuthService } from '../auth/auth.service';
import { HeaderComponent } from './header.component';

@Component({ template: '' })
class StubPage {}

describe('HeaderComponent', () => {
  const compact = new BehaviorSubject({ matches: true, breakpoints: {} });
  const cartCount = signal(0);
  const profile = signal<{ name: string; userType: string } | null>(null);
  let fixture: ComponentFixture<HeaderComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    profile.set(null);
    cartCount.set(0);

    await TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'colecao', component: StubPage }]),
        { provide: CartService, useValue: { count: cartCount } },
        { provide: BreakpointObserver, useValue: { observe: () => compact } },
        {
          provide: AuthService,
          useValue: { profile, isLoggedIn: () => profile() !== null, logout: vi.fn() },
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
    return element.querySelector('.header__menu-toggle');
  }

  it('hides the links behind a Menu button below the breakpoint', async () => {
    await render(true);

    expect(menuButton()?.textContent).toContain('Menu');
    expect(element.querySelector('.header__nav')).toBeNull();
    expect(element.querySelector('.header__overlay')).toBeNull();
  });

  it('opens a stacked list of links when Menu is clicked and closes it with Escape', async () => {
    await render(true);

    menuButton()!.click();
    await fixture.whenStable();

    const overlay = element.querySelector('.header__overlay')!;

    expect(overlay.textContent).toContain('Coleção');
    expect(overlay.textContent).toContain('Concierge');
    expect(overlay.textContent).toContain('Carrinho');
    expect(overlay.textContent).toContain('Entrar');
    expect(overlay.textContent).toContain('Fechar');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();

    expect(element.querySelector('.header__overlay')).toBeNull();
  });

  it('closes the overlay when a link is followed', async () => {
    await render(true);

    menuButton()!.click();
    await fixture.whenStable();

    element.querySelector<HTMLAnchorElement>('.header__overlay a[href="/colecao"]')!.click();
    await fixture.whenStable();

    expect(element.querySelector('.header__overlay')).toBeNull();
  });

  it('keeps the inline navigation above the breakpoint', async () => {
    await render(false);

    expect(menuButton()).toBeNull();
    expect(element.querySelector('.header__nav')?.textContent).toContain('Coleção');
  });

  it('shows the cart count in the inline navigation only when there are items', async () => {
    await render(false);

    expect(element.querySelector('.header__nav')?.textContent).not.toContain('Carrinho (');

    cartCount.set(3);
    await fixture.whenStable();

    expect(element.querySelector('.header__nav')?.textContent).toContain('Carrinho (3)');
  });

  it('shows the cart count in the compact overlay', async () => {
    cartCount.set(2);
    await render(true);

    menuButton()!.click();
    await fixture.whenStable();

    expect(element.querySelector('.header__overlay')?.textContent).toContain('Carrinho (2)');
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

    it('lists the same links in the compact overlay', async () => {
      profile.set({ name: 'Ana Souza', userType: 'CLIENT' });
      await render(true);

      menuButton()!.click();
      await fixture.whenStable();

      const overlay = element.querySelector('.header__overlay')!;

      expect(overlay.textContent).toContain('Minha conta');
      expect(overlay.textContent).toContain('Pedidos');
    });
  });
});
