# 05 - Histórico de status do pedido para o cliente

**Situação:** Feita (API)

## Como está hoje
Só o administrador consegue ler o histórico de um pedido, através de `GET /orders/{id}/status-history` (`ROLE_SEARCH_ORDER`). O `OrderResponse` possui apenas o `status` atual, o `createdAt` e o `updatedAt`.

## Por que o frontend precisa
A página do pedido do cliente mostra uma linha do tempo (feito, pago, enviado, entregue etc), cada etapa com a sua data. Sem o histórico, a linha do tempo só consegue acender as etapas até o status atual, sem nenhuma data.

## Sugestão de formato na API
- `GET /me/orders/{id}/status-history` → `200` com `[{ previousStatus, newStatus, updateTime, notes? }]`, ordenado por data. Apenas o dono do pedido pode ler (para os outros, `404`).
- São os mesmos dados do endpoint do administrador, só que sem a identificação de quem alterou (`changedById`, `changedByName`).

## Como ficou na API
- `GET /me/orders/{id}/status-history` → `[{ previousStatus, newStatus, notes, updateTime }]` em ordem cronológica (a criação vem com `previousStatus` nulo). Pedido de outro cliente → `404`.
