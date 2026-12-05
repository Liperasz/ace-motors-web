import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { MotionService } from '../../core/motion/motion.service';
import { StageComponent } from './stage.component';

@Component({
  imports: [StageComponent],
  template: `
    <am-stage [src]="src()" alt="Monarch" size="hero" [lightUp]="true">
      <div stageTitle class="title">Monarch V16</div>
    </am-stage>
  `,
})
class HostComponent {
  readonly src = signal<string | null>(null);
}

describe('StageComponent', () => {
  function create(reduced: boolean, src: string | null) {
    TestBed.configureTestingModule({
      providers: [{ provide: MotionService, useValue: { reduced: () => reduced } }],
    });

    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.src.set(src);

    return fixture;
  }

  it('renders only the symbol when src is null', async () => {
    const fixture = create(true, null);
    await fixture.whenStable();

    const images: HTMLImageElement[] = Array.from(fixture.nativeElement.querySelectorAll('img'));

    expect(images.length).toBe(1);
    expect(images[0].getAttribute('src')).toBe('/brand/11-symbol-only-dark.svg');
  });

  it('renders the vehicle image resolved against the backend', async () => {
    const fixture = create(true, '/uploads/products/x.webp');
    await fixture.whenStable();

    const image: HTMLImageElement = fixture.nativeElement.querySelector('img');

    expect(image.getAttribute('src')).toBe(`${environment.apiUrl}/uploads/products/x.webp`);
  });

  it('falls back to the symbol when the image fails to load', async () => {
    const fixture = create(true, '/uploads/products/x.webp');
    await fixture.whenStable();

    fixture.nativeElement.querySelector('img').dispatchEvent(new Event('error'));
    await fixture.whenStable();

    const images: HTMLImageElement[] = Array.from(fixture.nativeElement.querySelectorAll('img'));

    expect(images.length).toBe(1);
    expect(images[0].getAttribute('src')).toBe('/brand/11-symbol-only-dark.svg');
  });

  it('frames a photo as a vitrine and leaves the big empty stage unframed', async () => {
    const withPhoto = create(true, '/uploads/products/x.webp');
    await withPhoto.whenStable();

    expect(withPhoto.nativeElement.querySelector('am-stage').classList).toContain('stage--framed');
    expect(withPhoto.nativeElement.querySelector('.stage__window').classList).toContain('vitrine');

    TestBed.resetTestingModule();

    const empty = create(true, null);
    await empty.whenStable();

    expect(empty.nativeElement.querySelector('am-stage').classList).not.toContain('stage--framed');
  });

  it('keeps the title visible when motion is reduced', async () => {
    const fixture = create(true, null);
    await fixture.whenStable();

    const title: HTMLElement = fixture.nativeElement.querySelector('.title');

    expect(getComputedStyle(title).opacity).toBe('1');
  });
});
