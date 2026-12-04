# 06 — Category groups and multi-category filter

**Status:** Proposed

## Today
Categories are one flat list (`CategoryResponse = { id, name, description }`). Vehicle types (Carros, Motos,
Helicópteros, Jatos executivos, Embarcações, Micromobilidade) are mixed with technologies (Elétricos, Combustão,
Híbridos). Every product has one of each. `GET /products` accepts a single `categoryId`.

## Why the frontend needs it
RF-W01 asks for separate filters for category and technology type, combined ("Motos" + "Elétricos").
The home rail lists vehicle types only. Without a group field the frontend would have to hard-code category
names, and without multi-category filtering it cannot paginate server-side.

## Suggested API shape
- New column `category.group` (enum `VEHICLE_TYPE` | `TECHNOLOGY`), in `CategoryRequest` and `CategoryResponse`.
  Seed: ids 1, 5–9 → `VEHICLE_TYPE`; ids 2–4 → `TECHNOLOGY`.
- `GET /categories?group=VEHICLE_TYPE` to list one group.
- `GET /products?categoryId=5&categoryId=2`: repeated parameter, AND logic (product must have all of them).
- Optional: an ordering field (`displayOrder`) for vehicle types, so the rail order is data, not code.
  Fallback: the frontend orders the rail by the cheapest vehicle in each type.
