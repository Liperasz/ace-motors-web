import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Page } from '../../core/api/api.models';
import { apiUrl } from '../../core/api/api-url';
import { Coupon, CouponRequest } from '../admin.models';
import { adminParams } from '../shared/admin-params';

/** Filtros da listagem de cupons; `validOn` é uma data `yyyy-MM-dd`. */
export interface AdminCouponFilter {
  code?: string;
  active?: boolean;
  validOn?: string;
}

/** Cupons no painel: busca, cadastro, edição, ativação e exclusão. */
@Injectable({ providedIn: 'root' })
export class CouponAdminService {
  private readonly http = inject(HttpClient);

  search(filter: AdminCouponFilter, page: number, size = 20): Observable<Page<Coupon>> {
    const params = adminParams({ ...filter, page, size });

    return this.http.get<Page<Coupon>>(apiUrl('/coupons'), { params });
  }

  get(id: number): Observable<Coupon> {
    return this.http.get<Coupon>(apiUrl(`/coupons/${id}`));
  }

  create(body: CouponRequest): Observable<Coupon> {
    return this.http.post<Coupon>(apiUrl('/coupons'), body);
  }

  update(id: number, body: CouponRequest): Observable<Coupon> {
    return this.http.put<Coupon>(apiUrl(`/coupons/${id}`), body);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(apiUrl(`/coupons/${id}`));
  }

  // a API lê o corpo como um booleano puro, por isso o JSON vai sem objeto em volta
  setActive(id: number, active: boolean): Observable<void> {
    return this.http.put<void>(apiUrl(`/coupons/${id}/active`), active, {
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
