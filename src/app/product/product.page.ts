import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, EMPTY, map, switchMap, tap } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { Product } from '../catalog/catalog.models';
import { coverOf, galleryOf, ProductService } from '../catalog/product.service';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { MotionService } from '../core/motion/motion.service';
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

  protected readonly product = signal<Product | null>(null);
  protected readonly failed = signal(false);

  constructor() {
    // o scroll suave vive apenas enquanto a página está aberta
    const stopSmoothScroll = inject(MotionService).smoothScroll();

    inject(DestroyRef).onDestroy(stopSmoothScroll);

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
      });
  }

  protected shortName(product: Product): string {
    return product.name.replace(BRAND_PREFIX, '');
  }

  protected cover(product: Product): string | null {
    return coverOf(product);
  }

  protected gallery(product: Product) {
    const images = galleryOf(product);

    return images.length >= MIN_GALLERY_IMAGES ? images : [];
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
