# Mudanças que o frontend precisa no backend

Aqui ficam as alterações que a API `ace-motors` precisa receber para o site conseguir entregar o que foi planejado. Cada mudança tem o seu arquivo, com o que muda, por que o frontend precisa disso, uma sugestão de formato na API e a situação atual.

| # | Mudança | Situação |
|---|---|---|
| 01 | [Galeria de imagens do produto](01-product-image-gallery.md) | Proposta |
| 02 | [Expor o `Retry-After` no CORS](02-cors-expose-retry-after.md) | Proposta |
| 03 | [Especificações por tipo de veículo e descrição longa](03-product-specs.md) | Proposta |
| 04 | [Relatório de vendas em PDF](04-sales-report-pdf.md) | Proposta |
| 05 | [Histórico de status do pedido para o cliente](05-client-order-status-history.md) | Proposta |
| 06 | [Grupos de categoria e filtro por várias categorias](06-category-groups-and-multi-filter.md) | Proposta |

Situações possíveis: Proposta → Combinada → Feita (API) → Utilizada (web).

Enquanto uma mudança não chega na API, o frontend utiliza uma solução provisória, que está descrita na seção 8 do documento de design (`docs/superpowers/specs/2026-12-04-ace-motors-web-design.md`).
