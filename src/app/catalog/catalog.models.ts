import { Page } from '../core/api/api.models';

export type CategoryGroup = 'VEHICLE_TYPE' | 'TECHNOLOGY';

export type ProductStatus = 'ACTIVE' | 'INACTIVE' | 'OUT_OF_STOCK';

export interface Category {
  id: number;
  name: string;
  description: string | null;
  group?: CategoryGroup;
  displayOrder?: number;
}

export interface ProductSummary {
  id: number;
  name: string;
  price: number;
  imageUrl: string | null;
  coverImageUrl?: string | null;
  status: ProductStatus;
  averageRating: number | null;
  reviewCount: number;
}

export interface ProductImage {
  id: number;
  url: string;
  altText: string | null;
  position: number;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: number;
  name: string;
  description: string | null;
  longDescription?: string | null;
  price: number;
  imageUrl: string | null;
  images?: ProductImage[];
  specs?: ProductSpec[];
  status: ProductStatus;
  stockQuantity: number | null;
  categories: Category[];
  averageRating: number | null;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductFilter {
  name?: string;
  typeId?: number;
  technologyId?: number;
  minPrice?: number;
  maxPrice?: number;
}

export interface PublicReview {
  id: number;
  productId: number;
  productName: string;
  clientName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

export interface ProductReviews {
  productId: number;
  averageRating: number | null;
  reviews: Page<PublicReview>;
}
