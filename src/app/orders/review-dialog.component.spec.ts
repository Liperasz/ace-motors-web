import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ConfirmService } from '../core/confirm/confirm.service';
import { ReviewDialogComponent, ReviewDialogData } from './review-dialog.component';
import { Review } from './orders.models';
import { ReviewService } from './review.service';

const saved: Review = {
  id: 3,
  orderItemId: 7,
  productId: 4,
  productName: 'Ace Altitude 600',
  clientId: 1,
  clientName: 'Ana',
  rating: 5,
  comment: 'Ótimo',
  createdAt: '2026-01-01T00:00:00Z',
};

describe('ReviewDialogComponent', () => {
  const close = vi.fn();
  const ask = vi.fn();
  let service: Record<string, ReturnType<typeof vi.fn>>;

  function setup(
    review: ReviewDialogData['review'] = null,
  ): ComponentFixture<ReviewDialogComponent> {
    service = {
      create: vi.fn().mockReturnValue(of(saved)),
      update: vi.fn().mockReturnValue(of(saved)),
      remove: vi.fn().mockReturnValue(of(undefined)),
    };

    TestBed.configureTestingModule({
      providers: [
        {
          provide: DIALOG_DATA,
          useValue: { orderItemId: 7, productName: 'Ace Altitude 600', review },
        },
        { provide: DialogRef, useValue: { close } },
        { provide: ReviewService, useValue: service },
        { provide: ConfirmService, useValue: { ask } },
      ],
    });

    const fixture = TestBed.createComponent(ReviewDialogComponent);

    fixture.detectChanges();

    return fixture;
  }

  function stars(fixture: ComponentFixture<ReviewDialogComponent>): HTMLButtonElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('[role="radio"]'));
  }

  function type(fixture: ComponentFixture<ReviewDialogComponent>, value: string): void {
    const area = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;

    area.value = value;
    area.dispatchEvent(new Event('input'));
  }

  function submit(fixture: ComponentFixture<ReviewDialogComponent>): void {
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
  }

  beforeEach(() => {
    close.mockReset();
    ask.mockReset();
  });

  it('creates the review with rating and comment', () => {
    const fixture = setup();

    stars(fixture)[4].click();
    type(fixture, 'Ótimo');
    submit(fixture);

    expect(service['create']).toHaveBeenCalledWith(7, { rating: 5, comment: 'Ótimo' });
    expect(close).toHaveBeenCalledWith(saved);
  });

  it('omits the comment when it is empty', () => {
    const fixture = setup();

    stars(fixture)[2].click();
    type(fixture, '   ');
    submit(fixture);

    expect(service['create']).toHaveBeenCalledWith(7, { rating: 3 });
  });

  it('does not submit without a rating', () => {
    const fixture = setup();

    submit(fixture);

    expect(service['create']).not.toHaveBeenCalled();
  });

  it('moves the rating with the arrow keys', () => {
    const fixture = setup();

    stars(fixture)[2].click();
    fixture.detectChanges();
    stars(fixture)[2].dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    fixture.detectChanges();

    expect(stars(fixture)[3].getAttribute('aria-checked')).toBe('true');
  });

  it('shows the comment counter', () => {
    const fixture = setup();

    type(fixture, 'a'.repeat(120));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('120/255');
  });

  it('updates an existing review', () => {
    const fixture = setup({ id: 3, rating: 4, comment: 'Bom' });

    expect(stars(fixture)[3].getAttribute('aria-checked')).toBe('true');

    submit(fixture);

    expect(service['update']).toHaveBeenCalledWith(3, { rating: 4, comment: 'Bom' });
    expect(close).toHaveBeenCalledWith(saved);
  });

  it('deletes after confirmation and closes with deleted', async () => {
    const fixture = setup({ id: 3, rating: 4, comment: null });

    ask.mockResolvedValue(true);
    fixture.nativeElement.querySelector('[data-delete]').click();
    await fixture.whenStable();

    expect(ask).toHaveBeenCalledWith(expect.objectContaining({ danger: true }));
    expect(service['remove']).toHaveBeenCalledWith(3);
    expect(close).toHaveBeenCalledWith('deleted');
  });

  it('offers no delete when creating', () => {
    const fixture = setup();

    expect(fixture.nativeElement.querySelector('[data-delete]')).toBeNull();
  });

  it('shows the API message on 409', () => {
    const fixture = setup();

    service['create'].mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: [{ userMessage: 'Este item já foi avaliado.' }],
          }),
      ),
    );
    stars(fixture)[0].click();
    submit(fixture);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Este item já foi avaliado.');
    expect(close).not.toHaveBeenCalled();
  });
});
