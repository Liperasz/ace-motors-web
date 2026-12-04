import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { gsap } from 'gsap';
import { imageUrl } from '../../core/api/api-url';
import { MotionService } from '../../core/motion/motion.service';

export type StageSize = 'hero' | 'tile' | 'thumb';

/** Palco do veículo: feixe de luz branca, poça dourada no chão e o render (ou o símbolo, se não houver). */
@Component({
  selector: 'am-stage',
  templateUrl: './stage.component.html',
  styleUrl: './stage.component.scss',
  host: {
    class: 'stage',
    '[class.stage--hero]': "size() === 'hero'",
    '[class.stage--tile]': "size() === 'tile'",
    '[class.stage--thumb]': "size() === 'thumb'",
    '[class.stage--pending]': 'pending()',
  },
})
export class StageComponent {
  readonly src = input<string | null>(null);
  readonly alt = input('');
  readonly size = input<StageSize>('tile');
  readonly lightUp = input(false);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly motion = inject(MotionService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly failedUrl = signal<string | null>(null);

  protected readonly vehicleUrl = computed(() => {
    const url = imageUrl(this.src());

    return url !== null && url !== this.failedUrl() ? url : null;
  });

  protected readonly loading = computed(() => (this.size() === 'hero' ? 'eager' : 'lazy'));

  // esconde o palco desde o primeiro render, para a luz não "piscar" antes de acender
  protected readonly pending = computed(() => this.lightUp() && !this.motion.reduced());

  constructor() {
    afterNextRender(() => this.playLightUp());
  }

  protected onImageError(): void {
    this.failedUrl.set(imageUrl(this.src()));
  }

  private playLightUp(): void {
    if (!this.lightUp() || this.motion.reduced()) {
      return;
    }

    const root = this.host.nativeElement;
    const timeline = gsap.timeline();

    // feixe e poça acendem juntos, depois o título sobe
    timeline
      .fromTo(
        root.querySelectorAll('.stage__beam, .stage__pool'),
        { opacity: 0 },
        { opacity: 1, duration: 1.2, ease: 'power2.out' },
      )
      .fromTo(
        root.querySelector('.stage__title'),
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' },
      );

    this.destroyRef.onDestroy(() => timeline.kill());
  }
}
