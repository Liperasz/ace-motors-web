import { ProductSummary } from '../catalog/catalog.models';

/** Endereço salvo do cliente, como retornado por `/me/addresses`. */
export interface Address {
  id: number;
  street: string;
  number: string;
  complement: string | null;
  neighborhood: string;
  city: string;
  state: string;
  zipCode: string;
  createdAt: string;
}

/** Corpo de criação e edição de endereço. */
export interface AddressRequest {
  street: string;
  number: string;
  complement: string | null;
  neighborhood: string;
  city: string;
  state: string;
  zipCode: string;
}

/** Telefone salvo do cliente, como retornado por `/me/phones`. */
export interface Phone {
  id: number;
  number: string;
  createdAt: string;
}

/** Corpo de criação e edição de telefone. */
export interface PhoneRequest {
  number: string;
}

export type PaymentMethod = 'PIX' | 'CREDIT_CARD' | 'DEBIT_CARD';

/** Forma de pagamento salva, com os dados já mascarados pela API. */
export interface SavedPaymentMethod {
  id: number;
  type: PaymentMethod;
  nickname: string;
  maskedData: string;
  createdAt: string;
}

/** Corpo de criação de forma de pagamento salva. */
export interface SavedPaymentMethodRequest {
  type: PaymentMethod;
  nickname: string;
  data: string;
}

/** Produto marcado como favorito pelo cliente. */
export interface Favorite {
  id: number;
  product: ProductSummary;
  createdAt: string;
}

/** Corpo de `PUT /me`; `currentPassword` é obrigatório só ao trocar o e-mail. */
export interface ProfileUpdateRequest {
  name: string;
  email: string;
  currentPassword?: string;
}

/** Corpo de `PUT /me/password`. */
export interface PasswordChangeRequest {
  currentPassword: string;
  newPassword: string;
}
