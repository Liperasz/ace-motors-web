import { ProductStatus } from '../catalog/catalog.models';

export interface CartItem {
  id: number;
  productId: number;
  productName: string;
  coverImageUrl: string | null;
  productStatus: ProductStatus;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface Cart {
  id: number;
  items: CartItem[];
  totalQuantity: number;
  total: number;
}

/** Itens que entram no pedido: só os produtos ativos. */
export function availableItems(cart: Cart): CartItem[] {
  return cart.items.filter((item) => item.productStatus === 'ACTIVE');
}

/** Soma dos itens que entram no pedido (esgotados ficam de fora). */
export function availableTotal(cart: Cart): number {
  return availableItems(cart).reduce((sum, item) => sum + item.subtotal, 0);
}
