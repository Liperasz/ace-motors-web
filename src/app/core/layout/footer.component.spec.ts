import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { MotionService } from '../motion/motion.service';
import { FooterComponent } from './footer.component';

describe('FooterComponent', () => {
  const scrollTo = vi.fn();
  const profile = signal<{ userType: string } | null>(null);

  async function render(): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: MotionService, useValue: { reduced: () => true, scrollTo } },
        { provide: AuthService, useValue: { profile, isLoggedIn: () => profile() !== null } },
      ],
    });

    const fixture = TestBed.createComponent(FooterComponent);

    await fixture.whenStable();

    return fixture.nativeElement;
  }

  beforeEach(() => {
    scrollTo.mockReset();
    profile.set(null);
  });

  it('offers the concierge e-mail and the sign-in links to a visitor', async () => {
    const element = await render();

    expect(element.querySelector('a[href="mailto:concierge@acemotors.example"]')).toBeTruthy();
    expect(element.querySelector('a[href="/entrar"]')).toBeTruthy();
    expect(element.querySelector('a[href="/pedidos"]')).toBeNull();
  });

  it('swaps the sign-in links for the account links of a client', async () => {
    profile.set({ userType: 'CLIENT' });
    const element = await render();

    expect(element.querySelector('a[href="/conta"]')).toBeTruthy();
    expect(element.querySelector('a[href="/pedidos"]')).toBeTruthy();
    expect(element.querySelector('a[href="/entrar"]')).toBeNull();
  });

  it('leaves the cart out for an administrator', async () => {
    profile.set({ userType: 'ADMINISTRATOR' });
    const element = await render();

    expect(element.querySelector('a[href="/conta"]')).toBeTruthy();
    expect(element.querySelector('a[href="/carrinho"]')).toBeNull();
  });

  it('scrolls back to the top', async () => {
    const element = await render();

    element.querySelector<HTMLButtonElement>('.footer__top-link')!.click();

    expect(scrollTo).toHaveBeenCalledWith(0);
  });

  it('keeps the large brand on the showcase and shrinks on the quiet pages', async () => {
    @Component({ template: '' })
    class BlankPage {}

    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: BlankPage, data: { footer: 'full' } },
          { path: 'carrinho', component: BlankPage },
        ]),
        { provide: MotionService, useValue: { reduced: () => true, scrollTo } },
        { provide: AuthService, useValue: { profile, isLoggedIn: () => profile() !== null } },
      ],
    });

    const fixture = TestBed.createComponent(FooterComponent);
    const router = TestBed.inject(Router);
    const host: HTMLElement = fixture.nativeElement;

    await router.navigateByUrl('/');
    await fixture.whenStable();

    expect(host.classList.contains('footer-host--compact')).toBe(false);

    await router.navigateByUrl('/carrinho');
    await fixture.whenStable();

    expect(host.classList.contains('footer-host--compact')).toBe(true);
  });
});
