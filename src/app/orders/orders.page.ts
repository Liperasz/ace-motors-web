import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { RevealDirective } from '../shared/motion/reveal.directive';
import { PageHeadingComponent } from '../shared/page-heading/page-heading.component';
import { OrderService } from './order.service';
import { ORDER_STATUS_LABELS, OrderSummary } from './orders.models';

const PAGE_SIZE = 10;

@Component({
  selector: 'am-orders-page',
  imports: [RouterLink, CurrencyPipe, DatePipe, PageHeadingComponent, RevealDirective],
  templateUrl: './orders.page.html',
  styleUrl: './orders.page.scss',
})
export class OrdersPage implements OnInit {
  private readonly orderService = inject(OrderService);
  private readonly errorHandler = inject(ErrorHandlerService);

  protected readonly labels = ORDER_STATUS_LABELS;
  protected readonly orders = signal<OrderSummary[]>([]);
  protected readonly loaded = signal(false);
  protected readonly hasMore = signal(false);
  protected readonly loading = signal(false);

  private nextPage = 0;

  ngOnInit(): void {
    this.loadMore();
  }

  protected loadMore(): void {
    if (this.loading()) {
      return;
    }

    this.loading.set(true);

    this.orderService.list(this.nextPage, PAGE_SIZE).subscribe({
      next: (page) => {
        this.orders.update((current) => [...current, ...page.content]);
        this.hasMore.set(page.page.number + 1 < page.page.totalPages);
        this.nextPage++;
        this.loaded.set(true);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.errorHandler.handle(error);
      },
    });
  }
}
