import { CategoryGroup, ProductSpec, ProductStatus } from '../catalog/catalog.models';
import { OrderStatus, OrderStatusChange, PaymentStatus } from '../orders/orders.models';

/** Seção do painel; `roles` vazio significa que qualquer administrador enxerga. */
export interface AdminSection {
  path: string;
  label: string;
  roles: string[];
}

/** Seções na ordem em que aparecem no menu lateral. */
export const ADMIN_SECTIONS: AdminSection[] = [
  { path: 'painel', label: 'Painel', roles: ['ROLE_VIEW_REPORTS'] },
  { path: 'pedidos', label: 'Pedidos', roles: ['ROLE_SEARCH_ORDER'] },
  { path: 'produtos', label: 'Produtos', roles: [] },
  { path: 'categorias', label: 'Categorias', roles: [] },
  { path: 'clientes', label: 'Clientes', roles: ['ROLE_SEARCH_CLIENT'] },
  { path: 'cupons', label: 'Cupons', roles: ['ROLE_SEARCH_COUPON'] },
  { path: 'avaliacoes', label: 'Avaliações', roles: [] },
  { path: 'administradores', label: 'Administradores', roles: ['ROLE_SEARCH_ADMINISTRATOR'] },
];

/** Seções que a pessoa pode ver, segundo a função de permissão informada. */
export function visibleAdminSections(
  hasPermission: (...roles: string[]) => boolean,
): AdminSection[] {
  return ADMIN_SECTIONS.filter(
    (section) => section.roles.length === 0 || hasPermission(...section.roles),
  );
}

/** Corpo de criação e edição de produto (`ProductRequest`); o status não entra aqui. */
export interface ProductRequest {
  name: string;
  description?: string;
  longDescription?: string;
  price: number;
  categoryIds: number[];
  stockQuantity?: number | null;
  specs: ProductSpec[];
}

/** Corpo de `PUT /products/{id}/status`; `notes` é obrigatório. */
export interface ProductStatusRequest {
  status: ProductStatus;
  notes: string;
}

/** Mudança de status de um produto na linha do tempo do admin. */
export interface ProductStatusChange {
  id: number;
  previousStatus: ProductStatus | null;
  newStatus: ProductStatus;
  changedById: number | null;
  changedByName: string | null;
  notes: string | null;
  updateTime: string;
}

/** Corpo de criação e edição de categoria. */
export interface CategoryRequest {
  name: string;
  description?: string;
  group: CategoryGroup;
  displayOrder?: number | null;
  specTemplate?: string[];
}

export type ClientStatus = 'ACTIVE' | 'INACTIVE' | 'BLOCKED';

/** Cliente visto pelo administrador; a senha nunca chega. */
export interface Client {
  id: number;
  name: string;
  email: string;
  status: ClientStatus;
  deactivatedAt: string | null;
  anonymizedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Corpo de `PUT /clients/{id}/status`; `notes` é obrigatório. */
export interface ClientStatusRequest {
  status: ClientStatus;
  notes: string;
}

/** Mudança de status de um cliente na linha do tempo do admin. */
export interface ClientStatusChange {
  id: number;
  previousStatus: ClientStatus | null;
  newStatus: ClientStatus;
  changedById: number | null;
  changedByName: string | null;
  notes: string | null;
  updateTime: string;
}

/** Corpo de `PUT /orders/{id}/status`; `notes` é obrigatório. */
export interface OrderStatusRequest {
  status: OrderStatus;
  notes: string;
}

/** Mudança de status de um pedido com quem fez a alteração, usada pelo admin. */
export interface OrderStatusChangeAdmin extends OrderStatusChange {
  id: number;
  changedById: number | null;
  changedByName: string | null;
}

/** Transições que o admin pode aplicar a partir de cada status; `PAID` só vem da confirmação do pagamento. */
export const ADMIN_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  AWAITING_PAYMENT: ['CANCELLED'],
  PAID: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED', 'CANCELLED'],
  DELIVERED: [],
  // a devolução parte só do cliente; o admin aprova ou recusa
  RETURN_REQUESTED: ['RETURNED', 'DELIVERED'],
  RETURNED: [],
  CANCELLED: [],
};

export type CouponType = 'PERCENTAGE' | 'FIXED_VALUE';

/** Cupom de desconto; as datas chegam no formato `yyyy-MM-dd`. */
export interface Coupon {
  id: number;
  code: string;
  type: CouponType;
  value: number;
  startDate: string;
  expirationDate: string;
  maxUsage: number;
  currentUsage: number;
  active: boolean;
}

/** Corpo de criação e edição de cupom. */
export interface CouponRequest {
  code: string;
  type: CouponType;
  value: number;
  startDate: string;
  expirationDate: string;
  maxUsage: number;
}

export type AdministratorStatus = 'ACTIVE' | 'INACTIVE';

/** Administrador do painel. */
export interface Administrator {
  id: number;
  name: string;
  email: string;
  status: AdministratorStatus;
  superAdmin: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Corpo de criação de administrador; `superAdmin` vazio vira administrador comum. */
export interface AdministratorCreateRequest {
  name: string;
  email: string;
  password: string;
  superAdmin?: boolean;
}

/** Corpo de edição de administrador; a senha não muda por aqui. */
export interface AdministratorUpdateRequest {
  name: string;
  email: string;
  superAdmin?: boolean;
}

/** Vendas de um dia; o total já desconta o cupom. */
export interface SalesByDay {
  day: string;
  orders: number;
  total: number;
}

/** Vendas de uma categoria; produto com várias categorias conta em cada uma. */
export interface SalesByCategory {
  categoryId: number;
  categoryName: string;
  quantity: number;
  total: number;
}

/** Vendas de um produto; o total é a soma dos itens, antes do cupom. */
export interface SalesByProduct {
  productId: number;
  productName: string;
  quantity: number;
  total: number;
}

/** Rótulos dos status de produto no painel. */
export const PRODUCT_STATUS_LABELS: Record<ProductStatus, string> = {
  ACTIVE: 'Ativo',
  INACTIVE: 'Inativo',
  OUT_OF_STOCK: 'Esgotado',
};

/** Rótulos dos status de cliente no painel. */
export const CLIENT_STATUS_LABELS: Record<ClientStatus, string> = {
  ACTIVE: 'Ativo',
  INACTIVE: 'Desativado',
  BLOCKED: 'Bloqueado',
};

/** Rótulos dos tipos de cupom. */
export const COUPON_TYPE_LABELS: Record<CouponType, string> = {
  PERCENTAGE: 'Percentual',
  FIXED_VALUE: 'Valor fixo',
};

/** Rótulos dos status de pagamento. */
export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Pendente',
  APPROVED: 'Aprovado',
  DECLINED: 'Recusado',
  REFUNDED: 'Estornado',
};
