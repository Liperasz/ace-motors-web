import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, EMPTY, map, switchMap, tap } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { Product } from '../catalog/catalog.models';
import { coverOf, galleryOf, ProductService } from '../catalog/product.service';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { MotionService } from '../core/motion/motion.service';
import { Letter, splitLetters } from '../shared/motion/letters';
import { takeVehicleMorph } from '../shared/motion/vehicle-morph';
import { StageComponent } from '../shared/stage/stage.component';
import { BuyBarComponent } from './buy-bar.component';
import { GalleryComponent } from './gallery.component';
import { ReviewsComponent } from './reviews.component';
import { SpecBandComponent } from './spec-band.component';

const BRAND_PREFIX = /^Ace\s+/i;
const BRAND = 'Ace Motors';
const MIN_GALLERY_IMAGES = 2;

@Component({
  selector: 'am-product-page',
  imports: [StageComponent, SpecBandComponent, GalleryComponent, ReviewsComponent, BuyBarComponent],
  templateUrl: './product.page.html',
  styleUrl: './product.page.scss',
})
export class ProductPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly productService = inject(ProductService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly title = inject(Title);
  private readonly motion = inject(MotionService);
  private readonly injector = inject(Injector);
  private readonly page = viewChild<ElementRef<HTMLElement>>('page');

  // desfaz as animações de rolagem do veículo anterior (ou da página, ao sair)
  private revertChoreography: (() => void) | null = null;

  protected readonly reduced = this.motion.reduced();

  // quem chega pela transição do veículo já o vê no lugar: só a luz e o nome se acendem
  protected readonly arrived = takeVehicleMorph();

  protected readonly product = signal<Product | null>(null);
  protected readonly failed = signal(false);

  constructor() {
    // o scroll suave vive apenas enquanto a página está aberta
    const stopSmoothScroll = this.motion.smoothScroll();

    inject(DestroyRef).onDestroy(() => {
      stopSmoothScroll();
      this.revertChoreography?.();
    });

    this.route.paramMap
      .pipe(
        map((params) => Number(params.get('id'))),
        tap(() => this.failed.set(false)),
        switchMap((id) =>
          this.productService.get(id).pipe(catchError((error) => this.onLoadError(error))),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((product) => {
        this.product.set(product);
        this.title.setTitle(`${product.name} | ${BRAND}`);
        afterNextRender(() => void this.choreograph(), { injector: this.injector });
      });
  }

  protected shortName(product: Product): string {
    return product.name.replace(BRAND_PREFIX, '');
  }

  protected nameLetters(product: Product): Letter[][] {
    return splitLetters(this.shortName(product));
  }

  /** Tipo e tecnologia do veículo, nessa ordem. */
  protected kinds(product: Product): string[] {
    const order = ['VEHICLE_TYPE', 'TECHNOLOGY'];

    return [...product.categories]
      .sort((first, second) => order.indexOf(first.group) - order.indexOf(second.group))
      .map((category) => category.name);
  }

  protected editorialWords(product: Product): string[] {
    return (product.longDescription ?? product.description ?? '').split(/\s+/).filter(Boolean);
  }

  protected cover(product: Product): string | null {
    return coverOf(product);
  }

  protected gallery(product: Product) {
    const images = galleryOf(product);

    return images.length >= MIN_GALLERY_IMAGES ? images : [];
  }

  /**
   * Coreografia da rolagem: o veículo do herói fica para trás e a luz se apaga ao sair,
   * e o texto editorial acende palavra por palavra conforme a leitura.
   */
  private async choreograph(): Promise<void> {
    this.revertChoreography?.();
    this.revertChoreography = null;

    const page = this.page()?.nativeElement;

    if (this.motion.reduced() || !page) {
      return;
    }

    const [gsap, scrollTrigger] = await Promise.all([
      this.motion.gsap(),
      this.motion.scrollTrigger(),
    ]);

    // a página pode ter trocado de veículo (ou fechado) enquanto os módulos chegavam
    if (this.page()?.nativeElement !== page || !page.isConnected) {
      return;
    }

    const context = gsap.context(() => {
      const hero = page.querySelector('.vehicle__hero');
      const scrub = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };

      gsap.to(page.querySelectorAll('.stage__image, .stage__symbol'), {
        yPercent: 14,
        ease: 'none',
        scrollTrigger: scrub,
      });
      gsap.to(page.querySelector('.hero'), {
        yPercent: -18,
        opacity: 0,
        ease: 'none',
        scrollTrigger: { ...scrub, end: 'bottom 20%' },
      });
      gsap.to(page.querySelector('.stage__beam'), {
        opacity: 0.25,
        ease: 'none',
        scrollTrigger: scrub,
      });

      const words = page.querySelectorAll('.editorial__word');

      if (words.length > 0) {
        gsap.fromTo(
          words,
          { opacity: 0.16 },
          {
            opacity: 1,
            ease: 'none',
            stagger: 0.1,
            scrollTrigger: {
              trigger: page.querySelector('.editorial'),
              start: 'top 78%',
              end: 'bottom 62%',
              scrub: true,
            },
          },
        );
      }
    }, page);

    scrollTrigger.refresh();
    this.revertChoreography = () => context.revert();
  }

  private onLoadError(error: unknown) {
    if (error instanceof HttpErrorResponse && error.status === 404) {
      this.router.navigate(['/pagina-nao-encontrada'], { skipLocationChange: true });

      return EMPTY;
    }

    this.failed.set(true);
    this.errorHandler.handle(error);

    return EMPTY;
  }
}
