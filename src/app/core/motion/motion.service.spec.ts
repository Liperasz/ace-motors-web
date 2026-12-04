import { TestBed } from '@angular/core/testing';
import { MotionService } from './motion.service';

describe('MotionService', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  function mockMatchMedia(matches: boolean): { change: (value: boolean) => void } {
    const listeners: ((event: { matches: boolean }) => void)[] = [];

    window.matchMedia = ((query: string) => ({
      matches,
      media: query,
      addEventListener: (_: string, listener: (event: { matches: boolean }) => void) =>
        listeners.push(listener),
      removeEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia;

    return {
      change: (value) => listeners.forEach((listener) => listener({ matches: value })),
    };
  }

  it('treats a missing matchMedia as not reduced', () => {
    (window as { matchMedia?: unknown }).matchMedia = undefined;

    expect(TestBed.inject(MotionService).reduced()).toBe(false);
  });

  it('reflects the media query and follows its changes', () => {
    const media = mockMatchMedia(true);
    const service = TestBed.inject(MotionService);

    expect(service.reduced()).toBe(true);

    media.change(false);

    expect(service.reduced()).toBe(false);
  });

  it('returns a no-op destroy function from smoothScroll when reduced', () => {
    mockMatchMedia(true);
    const destroy = TestBed.inject(MotionService).smoothScroll();

    expect(() => destroy()).not.toThrow();
  });

  it('locks and releases the page scroll through a class on the root element', () => {
    mockMatchMedia(true);
    const service = TestBed.inject(MotionService);

    service.lockScroll(true);

    expect(document.documentElement.classList.contains('scroll-locked')).toBe(true);

    service.lockScroll(false);

    expect(document.documentElement.classList.contains('scroll-locked')).toBe(false);
  });
});
