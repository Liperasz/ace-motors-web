import { Component, computed, inject, input, signal } from '@angular/core';
import { imageUrl } from '../../core/api/api-url';
import { MotionService } from '../../core/motion/motion.service';

export type StageSize = 'hero' | 'tile' | 'thumb';

/**
 * Palco do veículo. A foto já traz o estúdio (parede, spot e piso), então ela fica numa vitrine emoldurada
 * embutida na parede escura do site; sem foto, o palco grande acende o próprio feixe sobre o símbolo.
 */
@Component({
  selector: 'am-stage',
  templateUrl: './stage.component.html',
  styleUrl: './stage.component.scss',
  host: {
    class: 'stage',
    '[class.stage--hero]': "size() === 'hero'",
    '[class.stage--tile]': "size() === 'tile'",
    '[class.stage--thumb]': "size() === 'thumb'",
    '[class.stage--light-up]': 'lightingUp()',
    '[class.stage--photo]': 'hasPhoto()',
    '[class.stage--framed]': 'framed()',
  },
})
export class StageComponent {
  readonly src = input<string | null>(null);
  readonly alt = input('');
  readonly size = input<StageSize>('tile');
  readonly lightUp = input(false);

  /** Nome da transição de página do veículo (o palco "viaja" da vitrine até a página do veículo). */
  readonly morphName = input<string | null>(null);

  private readonly motion = inject(MotionService);
  private readonly failedUrl = signal<string | null>(null);

  protected readonly vehicleUrl = computed(() => {
    const url = imageUrl(this.src());

    return url !== null && url !== this.failedUrl() ? url : null;
  });

  // com foto, o próprio render traz o estúdio (spot, chão, reflexo): o palco não põe luz por cima
  protected readonly hasPhoto = computed(() => this.vehicleUrl() !== null);

  // cards e miniaturas são sempre vitrines (com ou sem foto); o palco grande só emoldura uma foto
  protected readonly framed = computed(() => this.hasPhoto() || this.size() !== 'hero');

  protected readonly loading = computed(() => (this.size() === 'hero' ? 'eager' : 'lazy'));

  // a luz acende por CSS desde o primeiro render; com movimento reduzido o palco já nasce aceso
  protected readonly lightingUp = computed(() => this.lightUp() && !this.motion.reduced());

  protected onImageError(): void {
    this.failedUrl.set(imageUrl(this.src()));
  }
}
