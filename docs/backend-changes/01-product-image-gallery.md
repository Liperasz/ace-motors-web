# 01 — Product image gallery

**Status:** Proposed

## Today
A product has a single `imageUrl` (`POST`/`DELETE /products/{id}/image`, one WebP up to 5 MB).
All 14 seeded products have `image_url = NULL`.

## Why the frontend needs it
The store must be something people browse just to admire. The vehicle page needs a gallery
(exterior, interior, details), not one picture. Images will be AI renders made with one consistent studio style.

## Suggested API shape
- New table `product_image (id, product_id, url, alt_text, position)`.
- `ProductResponse.images: [{ id, url, altText, position }]`, ordered by `position`.
- `ProductSummary.coverImageUrl`: the image at position 0 (keeps the catalog light).
- Admin (`ROLE_REGISTER_PRODUCT`):
  - `POST /products/{id}/images` (multipart `file`, optional `altText`) → `201` with the image.
  - `DELETE /products/{id}/images/{imageId}` → `204`.
  - `PUT /products/{id}/images/order` body `{ imageIds: [..] }` → `204`.
- Keep WebP-only and 5 MB per file. Suggested cap: 12 images per product.
- Deprecate `imageUrl` / `/image` or keep it as an alias of the cover image.
- Seed: image files for the 14 products, once the renders exist.
