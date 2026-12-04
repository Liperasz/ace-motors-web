import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { ORDER_STATUS_LABELS, OrderStatusChange } from './orders.models';

/** Linha do tempo vertical de um pedido, com a última mudança em destaque. */
@Component({
  selector: 'am-order-timeline',
  imports: [DatePipe],
  templateUrl: './order-timeline.component.html',
  styleUrl: './order-timeline.component.scss',
})
export class OrderTimelineComponent {
  readonly history = input.required<OrderStatusChange[]>();

  protected readonly labels = ORDER_STATUS_LABELS;
}
