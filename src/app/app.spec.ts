import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { AuthService } from './core/auth/auth.service';

describe('App', () => {
  const profile = signal<{ name: string } | null>(null);

  beforeEach(async () => {
    profile.set(null);

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { profile, isLoggedIn: () => profile() !== null, logout: vi.fn() },
        },
      ],
    }).compileComponents();
  });

  it('renders the header, main area and footer', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('am-header')).toBeTruthy();
    expect(element.querySelector('main')).toBeTruthy();
    expect(element.querySelector('am-footer')).toBeTruthy();
    expect(element.querySelector('am-toast-outlet')).toBeTruthy();
  });

  it('offers login when logged out and the first name when logged in', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('am-header')?.textContent).toContain('Entrar');

    profile.set({ name: 'Ana Souza' });
    await fixture.whenStable();

    expect(element.querySelector('am-header')?.textContent).toContain('Ana');
    expect(element.querySelector('am-header')?.textContent).not.toContain('Souza');
  });
});
