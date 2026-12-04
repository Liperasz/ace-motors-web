import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ProductReviews, PublicReview } from '../catalog/catalog.models';
import { ProductService } from '../catalog/product.service';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { ReviewsComponent } from './reviews.component';

registerLocaleData(localePt);

function review(id: number, clientName = 'Ana S.'): PublicReview {
  return {
    id,
    productId: 4,
    productName: 'Ace Altitude 600',
    clientName,
    rating: 5,
    comment: `Comentário ${id}`,
    createdAt: '2026-01-01T00:00:00Z',
  };
}

function reviewsPage(content: PublicReview[], number: number, totalPages: number, total: number) {
  const result: ProductReviews = {
    productId: 4,
    averageRating: 4.86,
    reviews: { content, page: { size: 5, number, totalPages, totalElements: total } },
  };

  return of(result);
}

describe('ReviewsComponent', () => {
  let reviews: ReturnType<typeof vi.fn>;
  let handle: ReturnType<typeof vi.fn>;
  let fixture: ComponentFixture<ReviewsComponent>;
  let element: HTMLElement;

  beforeEach(() => {
    reviews = vi.fn();
    handle = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        { provide: LOCALE_ID, useValue: 'pt-BR' },
        { provide: ProductService, useValue: { reviews } },
        { provide: ErrorHandlerService, useValue: { handle } },
      ],
    });
  });

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(ReviewsComponent);
    fixture.componentRef.setInput('productId', 4);
    element = fixture.nativeElement;
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('shows the client name as given, the average and the count', async () => {
    reviews.mockReturnValue(reviewsPage([review(1)], 0, 1, 18));

    await render();

    expect(element.textContent).toContain('Ana S.');
    expect(element.querySelector('.reviews__average')!.textContent).toContain('4,9');
    expect(element.textContent).toContain('18 avaliações');
  });

  it('offers more reviews while there are more pages and appends them', async () => {
    reviews.mockImplementation((_id: number, page: number) =>
      page === 0
        ? reviewsPage([review(1)], 0, 2, 2)
        : reviewsPage([review(2, 'Bruno M.')], 1, 2, 2),
    );

    await render();

    const more = element.querySelector('.reviews__more') as HTMLButtonElement;

    expect(more.textContent).toContain('Ver mais avaliações');

    more.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(reviews).toHaveBeenLastCalledWith(4, 1);
    expect(element.textContent).toContain('Bruno M.');
    expect(element.querySelector('.reviews__more')).toBeNull();
  });

  it('shows the empty state when there are no reviews', async () => {
    reviews.mockReturnValue(reviewsPage([], 0, 0, 0));

    await render();

    expect(element.textContent).toContain(
      'Ainda sem avaliações. Quem compra este veículo pode avaliá-lo depois da entrega.',
    );
  });

  it('uses the singular for a single review', async () => {
    reviews.mockReturnValue(reviewsPage([review(1)], 0, 1, 1));

    await render();

    expect(element.textContent).toContain('1 avaliação');
    expect(element.textContent).not.toContain('1 avaliações');
  });

  it('reports the failure and re-enables the button when loading more fails', async () => {
    const failure = new Error('falhou');

    reviews.mockImplementation((_id: number, page: number) =>
      page === 0 ? reviewsPage([review(1)], 0, 2, 2) : throwError(() => failure),
    );

    await render();

    const more = element.querySelector('.reviews__more') as HTMLButtonElement;

    more.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(handle).toHaveBeenCalledWith(failure);
    expect(more.disabled).toBe(false);
  });
});
