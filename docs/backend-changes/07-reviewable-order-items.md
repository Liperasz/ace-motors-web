# 07 - Itens que o cliente ainda pode avaliar

**Situação:** Feita (API)

## Como estava
Para mostrar "Avaliar" na página do veículo, o frontend buscava os pedidos entregues do cliente e abria cada um, procurando itens daquele produto sem `reviewId`. Com poucos pedidos funciona, mas são N+1 requisições.

## Por que o frontend precisa
Uma chamada só, que já responda se há algo para avaliar naquele produto.

## Como ficou na API
- `GET /me/order-items/reviewable?productId={id}` (cliente, `ROLE_REVIEW_PRODUCT`) → `200` com `[{ orderItemId, orderId, orderCreatedAt, productId, productName, quantity }]`, mais recentes primeiro. Lista vazia = não mostre "Avaliar".
- Sem `productId`, traz todos os itens pendentes de avaliação do cliente.
- Mesmas regras do `POST /me/order-items/{orderItemId}/review`: pedido `DELIVERED` do próprio cliente, item sem avaliação (a removida pela moderação também conta como avaliada) e conta ativa (conta desativada ou bloqueada → lista vazia).
- Para avaliar, use o `orderItemId` devolvido.
