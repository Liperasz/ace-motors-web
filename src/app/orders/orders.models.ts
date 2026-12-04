import { PaymentMethod } from '../account/account.models';

export type OrderStatus =
  | 'AWAITING_PAYMENT'
  | 'PAID'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'RETURN_REQUESTED'
  | 'RETURNED';

/** Rótulos das etapas do pedido, exibidos ao cliente. */
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  AWAITING_PAYMENT: 'Aguardando pagamento',
  PAID: 'Pago',
  SHIPPED: 'A caminho',
  DELIVERED: 'Entregue',
  CANCELLED: 'Cancelado',
  RETURN_REQUESTED: 'Devolução solicitada',
  RETURNED: 'Devolvido',
};

/** Pedido resumido, usado na listagem paginada. */
export interface OrderSummary {
  id: number;
  clientId: number;
  clientName: string;
  status: OrderStatus;
  total: number;
  createdAt: string;
}

/** Item de um pedido; `reviewId` fica preenchido quando o item já foi avaliado. */
export interface OrderItem {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  reviewId: number | null;
}

/** Pedido completo, com itens e valores. */
export interface Order {
  id: number;
  clientId: number;
  clientName: string;
  status: OrderStatus;
  couponCode: string | null;
  subtotal: number;
  discount: number;
  total: number;
  deliveryAddress: string | null;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

/** Uma mudança de status na linha do tempo do pedido. */
export interface OrderStatusChange {
  previousStatus: OrderStatus | null;
  newStatus: OrderStatus;
  notes: string | null;
  updateTime: string;
}

/** Corpo de `POST /me/orders`; `expectedTotal` é o total que o cliente confirmou na revisão. */
export interface CheckoutRequest {
  addressId: number;
  couponCode?: string;
  cartItemIds?: number[];
  expectedTotal?: number;
}

export type PaymentStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'REFUNDED';

/** Pagamento de um pedido. */
export interface Payment {
  id: number;
  orderId: number;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  transactionCode: string | null;
  savedPaymentMethodId: number | null;
  createdAt: string;
  updatedAt: string;
}

/** Corpo de `POST /me/orders/{id}/payments`. */
export interface PaymentRequest {
  method: PaymentMethod;
  cardNumber?: string;
  savedPaymentMethodId?: number;
}

/** Corpo de criação e edição de avaliação. */
export interface ReviewRequest {
  rating: number;
  comment?: string;
}

/** Item entregue que o cliente ainda pode avaliar. */
export interface ReviewableItem {
  orderItemId: number;
  orderId: number;
  orderCreatedAt: string;
  productId: number;
  productName: string;
  quantity: number;
}

/** Avaliação feita pelo cliente sobre um item de pedido. */
export interface Review {
  id: number;
  orderItemId: number;
  productId: number;
  productName: string;
  clientId: number;
  clientName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

/** Resultado da simulação de cupom, sem consumir o cupom. */
export interface CouponValidation {
  code: string;
  type: 'PERCENTAGE' | 'FIXED_VALUE';
  value: number;
  subtotal: number;
  discount: number;
  total: number;
}
