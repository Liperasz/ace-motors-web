import { registerLocaleData } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { Product } from '../catalog/catalog.models';
import { ProductService } from '../catalog/product.service';
import { MotionService } from '../core/motion/motion.service';
import { NotFoundPage } from '../core/pages/not-found.page';
import { CartApiService } from './cart-api.service';
import { ProductPage } from './product.page';

registerLocaleData(localePt);

function product(overrides: Partial<Product> = {}): Product {
  return {
    id: 4,
    name: 'Ace Altitude 600',
    description: 'Jato executivo de médio porte',
    longDescription: 'Projetado para quem cruza oceanos.',
    price: 95_000_000,
    imageUrl: null,
    images: [{ id: 1, url: '/uploads/a.png', altText: 'Vista frontal', position: 0 }],
    specs: [
      { label: 'Alcance', value: '12.000 km' },
      { label: 'Passageiros', value: '14' },
    ],
    status: 'ACTIVE',
    stockQuantity: 2,
    categories: [],
    averageRating: 4.9,
    reviewCount: 0,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

describe('ProductPage', () => {
  let get: ReturnType<typeof vi.fn>;
  let stopScroll: ReturnType<typeof vi.fn>;
  let element: HTMLElement;
  let harness: RouterTestingHarness;

  beforeEach(() => {
    get = vi.fn().mockReturnValue(of(product()));
    stopScroll = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        { provide: LOCALE_ID, useValue: 'pt-BR' },
        provideRouter([
          { path: 'colecao/:id', component: ProductPage },
          { path: 'pagina-nao-encontrada', component: NotFoundPage },
        ]),
        {
          provide: ProductService,
          useValue: {
            get,
            reviews: () =>
              of({
                productId: 4,
                averageRating: null,
                reviews: {
                  content: [],
                  page: { size: 5, number: 0, totalPages: 0, totalElements: 0 },
                },
              }),
          },
        },
        {
          provide: MotionService,
          useValue: { reduced: () => true, smoothScroll: () => stopScroll },
        },
        { provide: CartApiService, useValue: { addItem: () => of({}) } },
      ],
    });
  });

  async function open(url = '/colecao/4'): Promise<void> {
    harness = await RouterTestingHarness.create(url);
    element = harness.routeNativeElement as HTMLElement;
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  it('renders the spec band with every value in the display font', async () => {
    await open();

    const values = Array.from(element.querySelectorAll('.spec-band__value'));

    expect(values.map((value) => value.textContent?.trim())).toEqual(['12.000 km', '14']);
    expect(values[0].classList).toContain('gold-text');
    expect(element.textContent).toContain('Alcance');
  });

  it('renders no band when the product has no specs', async () => {
    get.mockReturnValue(of(product({ specs: undefined })));

    await open();

    expect(element.querySelector('.spec-band')).toBeNull();
  });

  it('shows the long description in the editorial block', async () => {
    await open();

    expect(element.querySelector('.editorial')!.textContent).toContain(
      'Projetado para quem cruza oceanos.',
    );
  });

  it('falls back to the description when there is no long description', async () => {
    get.mockReturnValue(of(product({ longDescription: null })));

    await open();

    expect(element.querySelector('.editorial')!.textContent).toContain(
      'Jato executivo de médio porte',
    );
  });

  it('shows the name without the brand, the tagline and sets the page title', async () => {
    await open();

    expect(element.querySelector('h1')!.textContent?.trim()).toBe('Altitude 600');
    expect(element.querySelector('.hero__tagline')!.textContent).toContain('Jato executivo');
    expect(TestBed.inject(Title).getTitle()).toBe('Ace Altitude 600 | Ace Motors');
  });

  it('shows the gallery only with two or more images', async () => {
    await open();

    expect(element.querySelector('am-gallery')).toBeNull();
  });

  it('shows the gallery when the product has several images', async () => {
    const images = [0, 1, 2].map((id) => ({
      id,
      url: `/u/${id}.png`,
      altText: null,
      position: id,
    }));
    get.mockReturnValue(of(product({ images })));

    await open();

    expect(element.querySelectorAll('am-gallery button').length).toBe(3);
  });

  it('navigates to the not found page on a 404', async () => {
    get.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 })));
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate');

    await open();

    expect(navigate).toHaveBeenCalledWith(['/pagina-nao-encontrada'], { skipLocationChange: true });
  });

  it('starts the smooth scroll on enter and stops it on leave', async () => {
    await open();

    expect(stopScroll).not.toHaveBeenCalled();

    harness.fixture.destroy();

    expect(stopScroll).toHaveBeenCalledTimes(1);
  });
});
