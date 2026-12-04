# 03 — Technical specs per vehicle type + long description

**Status:** Proposed

## Today
A product has `name`, a one-line `description` (VARCHAR 255) and `price`. Nothing else describes the vehicle.

## Why the frontend needs it
The vehicle page is the heart of the store. Luxury brands show the numbers (power, 0–100, range, passengers)
next to an editorial text. Specs differ by vehicle type: a car's specs are not a helicopter's, so fixed columns do not fit.

## Suggested API shape
- New table `product_spec (id, product_id, label, value, position)`: an ordered label/value list.
  Examples: car `Power / 1,900 hp`, `0–100 km/h / 2.1 s`; helicopter `Service ceiling / 4,500 m`, `Passengers / 6`.
- Optional: `category_spec_template (category_id, label, position)` so the admin form starts with the
  usual labels of that vehicle type (Cars, Motorcycles, Helicopters, Executive jets, Boats, Micromobility).
  Endpoint: `GET /categories/{id}/spec-template`.
- `ProductRequest.specs: [{ label, value }]` (order = list order); `ProductResponse.specs` the same.
- New field `longDescription` (TEXT) on product, in request and response. Keep `description` as the short tagline.
- Seed: specs and long descriptions for the 14 products.
