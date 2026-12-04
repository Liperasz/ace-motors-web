import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { Dialog } from '@angular/cdk/dialog';
import { LOCALE_ID, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ProductReviews, PublicReview } from '../catalog/catalog.models';
import { ProductService } from '../catalog/product.service';
import { AuthService } from '../core/auth/auth.service';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { ReviewableItem } from '../orders/orders.models';
import { ReviewService } from '../orders/review.service';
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
  let reviewable: ReturnType<typeof vi.fn>;
  let open: ReturnType<typeof vi.fn>;
  let profile: ReturnType<typeof signal<{ userType: string } | null>>;
  let fixture: ComponentFixture<ReviewsComponent>;
  let element: HTMLElement;

  beforeEach(() => {
    reviews = vi.fn();
    handle = vi.fn();
    reviewable = vi.fn().mockReturnValue(of([]));
    open = vi.fn().mockReturnValue({ closed: of(undefined) });
    profile = signal<{ userType: string } | null>(null);

    TestBed.configureTestingModule({
      providers: [
        { provide: LOCALE_ID, useValue: 'pt-BR' },
        { provide: ProductService, useValue: { reviews } },
        { provide: ErrorHandlerService, useValue: { handle } },
        { provide: AuthService, useValue: { profile } },
        { provide: ReviewService, useValue: { reviewable } },
        { provide: Dialog, useValue: { open } },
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

  describe('rating from the vehicle page', () => {
    const item: ReviewableItem = {
      orderItemId: 21,
      orderId: 8,
      orderCreatedAt: '2026-01-01T00:00:00',
      productId: 4,
      productName: 'Ace Altitude 600',
      quantity: 1,
    };

    function rateButtons(): HTMLButtonElement[] {
      return Array.from(element.querySelectorAll('.reviews__rate'));
    }

    it('makes no reviewable request for a visitor or an administrator', async () => {
      reviews.mockReturnValue(reviewsPage([review(1)], 0, 1, 1));

      await render();

      profile.set({ userType: 'ADMINISTRATOR' });
      fixture.detectChanges();
      await fixture.whenStable();

      expect(reviewable).not.toHaveBeenCalled();
      expect(rateButtons()).toHaveLength(0);
    });

    it('shows the rate button for a client with a reviewable item', async () => {
      reviews.mockReturnValue(reviewsPage([review(1)], 0, 1, 1));
      reviewable.mockReturnValue(of([item]));
      profile.set({ userType: 'CLIENT' });

      await render();

      expect(reviewable).toHaveBeenCalledWith(4);
      expect(rateButtons()).toHaveLength(1);
      expect(rateButtons()[0].textContent).toContain('Avaliar meu Ace Altitude 600');
      expect(rateButtons()[0].textContent).not.toContain('pedido');
    });

    it('shows nothing for a client with no reviewable item', async () => {
      reviews.mockReturnValue(reviewsPage([review(1)], 0, 1, 1));
      profile.set({ userType: 'CLIENT' });

      await render();

      expect(rateButtons()).toHaveLength(0);
    });

    it('adds the order number when several items are reviewable', async () => {
      reviews.mockReturnValue(reviewsPage([review(1)], 0, 1, 1));
      reviewable.mockReturnValue(of([item, { ...item, orderItemId: 5, orderId: 3 }]));
      profile.set({ userType: 'CLIENT' });

      await render();

      expect(rateButtons().map((button) => button.textContent)).toEqual([
        expect.stringContaining('· pedido nº 8'),
        expect.stringContaining('· pedido nº 3'),
      ]);
    });

    it('opens the dialog and reloads reviews and reviewable items after publishing', async () => {
      reviews.mockReturnValue(reviewsPage([review(1)], 0, 1, 1));
      reviewable.mockReturnValueOnce(of([item])).mockReturnValue(of([]));
      open.mockReturnValue({ closed: of({ id: 1 }) });
      profile.set({ userType: 'CLIENT' });

      await render();
      rateButtons()[0].click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(open).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          data: { orderItemId: 21, productName: 'Ace Altitude 600', review: null },
        }),
      );
      expect(reviewable).toHaveBeenCalledTimes(2);
      expect(reviews).toHaveBeenCalledTimes(2);
      expect(rateButtons()).toHaveLength(0);
    });
  });
});
