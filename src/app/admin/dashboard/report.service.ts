import { HttpClient, HttpErrorResponse, HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { apiUrl } from '../../core/api/api-url';
import { ErrorHandlerService } from '../../core/errors/error-handler.service';
import { SalesByCategory, SalesByDay, SalesByProduct } from '../admin.models';
import { adminParams } from '../shared/admin-params';

const DEFAULT_FILE_NAME = 'sales.pdf';

/** Arquivo do relatório pronto para baixar. */
export interface SalesReportFile {
  blob: Blob;
  fileName: string;
}

/** Relatórios de vendas do painel: tabelas em JSON e o PDF. */
@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly http = inject(HttpClient);
  private readonly errorHandler = inject(ErrorHandlerService);

  byDay(from?: string, to?: string): Observable<SalesByDay[]> {
    return this.http.get<SalesByDay[]>(apiUrl('/reports/sales/by-day'), {
      params: this.periodParams(from, to),
    });
  }

  byCategory(from?: string, to?: string): Observable<SalesByCategory[]> {
    return this.http.get<SalesByCategory[]>(apiUrl('/reports/sales/by-category'), {
      params: this.periodParams(from, to),
    });
  }

  byProduct(from?: string, to?: string): Observable<SalesByProduct[]> {
    return this.http.get<SalesByProduct[]>(apiUrl('/reports/sales/by-product'), {
      params: this.periodParams(from, to),
    });
  }

  pdf(from?: string, to?: string): Observable<SalesReportFile> {
    return this.http
      .get(apiUrl('/reports/sales/pdf'), {
        params: this.periodParams(from, to),
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(map((response) => this.toReportFile(response)));
  }

  /** Lê a mensagem de erro quando a resposta veio como blob (o PDF falha com JSON dentro). */
  async readBlobError(error: HttpErrorResponse): Promise<string[]> {
    if (!(error.error instanceof Blob)) {
      return this.errorHandler.messages(error);
    }

    const body = await this.parseBlob(error.error);

    return this.errorHandler.messages(new HttpErrorResponse({ error: body, status: error.status }));
  }

  private periodParams(from?: string, to?: string): HttpParams {
    return adminParams({ from, to });
  }

  private toReportFile(response: HttpResponse<Blob>): SalesReportFile {
    return {
      blob: response.body as Blob,
      fileName: this.fileNameOf(response.headers.get('Content-Disposition')),
    };
  }

  // aceita `filename="x.pdf"` e `filename*=UTF-8''x.pdf`, nessa ordem de preferência
  private fileNameOf(disposition: string | null): string {
    if (!disposition) {
      return DEFAULT_FILE_NAME;
    }

    const encoded = /filename\*=UTF-8''([^;]+)/i.exec(disposition);

    if (encoded) {
      return decodeURIComponent(encoded[1].trim());
    }

    const plain = /filename="?([^";]+)"?/i.exec(disposition);

    return plain ? plain[1].trim() : DEFAULT_FILE_NAME;
  }

  private async parseBlob(blob: Blob): Promise<unknown> {
    const text = await blob.text();

    try {
      return JSON.parse(text);
    } catch {
      // corpo que não é JSON (ex.: página de erro do proxy) cai na mensagem genérica
      return text;
    }
  }
}
