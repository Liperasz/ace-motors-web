import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { HeaderComponent } from './header.component';

@Component({ template: '' })
class StubPage {}

describe('HeaderComponent', () => {
  const compact = new BehaviorSubject({ matches: true, breakpoints: {} });
  const profile = signal<{ name: string } | null>(null);
  let fixture: ComponentFixture<HeaderComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    profile.set(null);

    await TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'colecao', component: StubPage }]),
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
});
