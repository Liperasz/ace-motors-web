# 04 - Relatório de vendas em PDF

**Situação:** Proposta

## Como está hoje
Os relatórios `/reports/sales/by-day`, `/by-product` e `/by-category` devolvem apenas JSON.

## Por que o frontend precisa
O projeto de referência do professor (giuvane/tds-ui) baixa um relatório em PDF como blob, e isso faz parte do mínimo esperado. O administrador precisa conseguir baixar um relatório de vendas formatado de um período.

## Sugestão de formato na API
- `GET /reports/sales/pdf?start=yyyy-MM-dd&end=yyyy-MM-dd` → `200`, com `Content-Type: application/pdf` e `Content-Disposition: attachment; filename="sales-<start>-<end>.pdf"`. Permissão `ROLE_VIEW_REPORTS`.
- As mesmas regras de período dos relatórios em JSON (padrão: do dia 1 do mês até hoje, no máximo 366 dias).
- Conteúdo: totais do período, por categoria e por produto. Pode ser feito com JasperReports (como no projeto de referência) ou OpenPDF.
- Expor também o `Content-Disposition` no CORS, para o site conseguir ler o nome do arquivo.
