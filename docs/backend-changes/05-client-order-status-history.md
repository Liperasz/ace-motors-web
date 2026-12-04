# 05 — Client order status history

**Status:** Proposed

## Today
Only the admin can read an order's history: `GET /orders/{id}/status-history` (`ROLE_SEARCH_ORDER`).
`OrderResponse` has only the current `status`, `createdAt` and `updatedAt`.

## Why the frontend needs it
The customer's order page shows a status timeline (placed, paid, shipped, delivered, and so on), each step with its date.
Without history, the timeline can only light up steps up to the current status, with no dates.

## Suggested API shape
- `GET /me/orders/{id}/status-history` → `200` with `[{ previousStatus, newStatus, updateTime, notes? }]`,
  ordered by time. Only the order's owner may read it (otherwise `404`).
- Same data as the admin endpoint, minus admin identity (`changedById`, `changedByName`).
