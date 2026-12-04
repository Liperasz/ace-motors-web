import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { ConfirmService } from '../core/confirm/confirm.service';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { Review, ReviewRequest } from './orders.models';
import { ReviewService } from './review.service';

const COMMENT_MAX_LENGTH = 255;
const STAR_COUNT = 5;

export interface ReviewDialogData {
  orderItemId: number;
  productName: string;
  review: Pick<Review, 'id' | 'rating' | 'comment'> | null;
}

export type ReviewDialogResult = Review | 'deleted' | undefined;

@Component({
  selector: 'am-review-dialog',
  imports: [ReactiveFormsModule],
  templateUrl: './review-dialog.component.html',
  styleUrl: './review-dialog.component.scss',
})
export class ReviewDialogComponent {
  protected readonly data = inject<ReviewDialogData>(DIALOG_DATA);

  private readonly dialogRef = inject<DialogRef<ReviewDialogResult>>(DialogRef);
  private readonly reviewService = inject(ReviewService);
  private readonly confirmService = inject(ConfirmService);
  private readonly errorHandler = inject(ErrorHandlerService);

  protected readonly commentMaxLength = COMMENT_MAX_LENGTH;
  protected readonly stars = Array.from({ length: STAR_COUNT }, (_, index) => index + 1);
  protected readonly rating = signal(this.data.review?.rating ?? 0);
  protected readonly busy = signal(false);
  protected readonly messages = signal<string[]>([]);
  protected readonly comment = new FormControl(this.data.review?.comment ?? '', {
    nonNullable: true,
    validators: [Validators.maxLength(COMMENT_MAX_LENGTH)],
  });

  protected select(value: number): void {
    this.rating.set(value);
  }

  // setas movem a nota e levam o foco junto, como num radiogroup nativo
  protected onKeydown(event: KeyboardEvent): void {
    const step = this.stepFor(event.key);

    if (step === 0) {
      return;
    }

    event.preventDefault();

    const next = Math.min(STAR_COUNT, Math.max(1, (this.rating() || 1) + step));
    const group = (event.currentTarget as HTMLElement).parentElement!;

    this.rating.set(next);
    group.querySelectorAll<HTMLElement>('[role="radio"]')[next - 1].focus();
  }

  protected submit(): void {
    if (this.rating() === 0 || this.comment.invalid || this.busy()) {
      return;
    }

    const comment = this.comment.value.trim();
    const body: ReviewRequest = comment
      ? { rating: this.rating(), comment }
      : { rating: this.rating() };
    const review = this.data.review;

    this.run(
      review
        ? this.reviewService.update(review.id, body)
        : this.reviewService.create(this.data.orderItemId, body),
      (saved) => this.dialogRef.close(saved),
    );
  }

  protected async remove(): Promise<void> {
    const review = this.data.review;

    if (!review || this.busy()) {
      return;
    }

    const confirmed = await this.confirmService.ask({
      title: 'Excluir avaliação?',
      message: 'Sua avaliação deixará de aparecer na página do veículo.',
      confirmLabel: 'Excluir avaliação',
      danger: true,
    });

    if (!confirmed) {
      return;
    }

    this.run(this.reviewService.remove(review.id), () => this.dialogRef.close('deleted'));
  }

  protected cancel(): void {
    this.dialogRef.close();
  }

  private run<T>(action: Observable<T>, onDone: (result: T) => void): void {
    this.busy.set(true);
    this.messages.set([]);

    action.subscribe({
      next: (result) => onDone(result),
      error: (error) => {
        this.busy.set(false);
        this.messages.set(this.errorHandler.messages(error));
      },
    });
  }

  private stepFor(key: string): number {
    if (key === 'ArrowRight' || key === 'ArrowUp') {
      return 1;
    }

    if (key === 'ArrowLeft' || key === 'ArrowDown') {
      return -1;
    }

    return 0;
  }
}
