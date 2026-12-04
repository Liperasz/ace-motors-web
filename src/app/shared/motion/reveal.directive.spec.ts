import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MotionService } from '../../core/motion/motion.service';
import { RevealDirective } from './reveal.directive';

@Component({
  imports: [RevealDirective],
  template: `<h1 amReveal="title" [revealDelay]="120">Pedidos</h1>`,
})
class HostComponent {}

describe('RevealDirective', () => {
  let observed: Element[];
  let trigger: (visible: boolean) => void;

  beforeEach(() => {
    observed = [];

    // observer falso: guarda o callback para disparar a entrada na tela no teste
    class FakeObserver {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        trigger = (visible) => callback([{ isIntersecting: visible }]);
      }

      observe(element: Element): void {
        observed.push(element);
      }

      disconnect(): void {
        observed = [];
      }
    }

    vi.stubGlobal('IntersectionObserver', FakeObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  async function render(reduced: boolean, top: number): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      providers: [{ provide: MotionService, useValue: { reduced: () => reduced } }],
    });

    const fixture = TestBed.createComponent(HostComponent);
    const heading: HTMLElement = fixture.nativeElement.querySelector('h1');

    vi.spyOn(heading, 'getBoundingClientRect').mockReturnValue({ top } as DOMRect);
    await fixture.whenStable();

    return heading;
  }

  it('marks the kind and the delay on the element', async () => {
    const heading = await render(true, 0);

    expect(heading.dataset['reveal']).toBe('title');
    expect(heading.style.getPropertyValue('--reveal-delay')).toBe('120ms');
  });

  it('never hides anything when motion is reduced', async () => {
    const heading = await render(true, 5000);

    expect(heading.classList.contains('reveal-armed')).toBe(false);
    expect(observed.length).toBe(0);
  });

  it('plays at once when the element is already in view', async () => {
    const heading = await render(false, 10);

    expect(heading.classList.contains('reveal-armed')).toBe(true);
    expect(heading.classList.contains('reveal-play')).toBe(true);
  });

  it('waits for the element to enter the screen when it starts below the fold', async () => {
    const heading = await render(false, 5000);

    expect(heading.classList.contains('reveal-play')).toBe(false);
    expect(observed).toContain(heading);

    trigger(true);

    expect(heading.classList.contains('reveal-play')).toBe(true);
  });
});
