import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from '../core/api/api-url';
import { CouponValidation } from '../orders/orders.models';

/** Simulação de cupom no checkout, sem consumir o cupom. */
@Injectable({ providedIn: 'root' })
export class CouponService {
  private readonly http = inject(HttpClient);

  validate(code: string, subtotal: number): Observable<CouponValidation> {
    const query = `code=${encodeURIComponent(code)}&subtotal=${subtotal.toFixed(2)}`;

    return this.http.get<CouponValidation>(`${apiUrl('/me/coupons/validate')}?${query}`);
  }
}
