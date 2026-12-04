# Ace Motors Web — design

Date: 2026-12-04. Status: awaiting owner approval (builder check done).

## 1. Intent

`ace-motors-web` is the Angular frontend of the Ace Motors API (`../ace-motors/`), the final project of a
university course. Ace Motors is a fictional dealer of luxury vehicles of every kind: electric scooters
(R$ 30,000), superbikes, hypercars, speedboats, yachts, helicopters and business jets (R$ 95,000,000).

In the owner's words, the store must feel **superior to any other car or motorcycle store**: whoever enters
should think there is no richer experience anywhere, and people who will never buy should browse it just to
admire the vehicles. Luxury must show down to the smallest detail.

Success means:
- The showcase (home, catalog, vehicle page) is something people linger on.
- Every required flow (RF-W01..W08) works end to end against the real API.
- Every concept of the professor's reference project is present (section 9).

## 2. Goals, non-goals, anti-goals

**Goals**
- A cinematic showcase: home, catalog and vehicle page.
- Flawless but quiet utility screens: auth, cart, checkout, orders, account.
- A functional admin panel: products, clients, orders, coupons, administrators, reports.
- Responsive from mobile to desktop (RNF-W01) and consistent palette (RNF-W02).

**Non-goals**
- Vehicle comparison, live chat or a real concierge service ("Concierge" in the menu is a contact link only).
- Multiple languages: UI copy is Brazilian Portuguese, while code and file names are English.
- Light mode and server-side rendering.

**Anti-goals** (failure even if it works)
- Looking like a template or a UI kit (Material, PrimeNG, Bootstrap or shadcn look).
- Looking like a generic car marketplace: dense cards, badges, "best price" stickers or banners.
- Gold used as large fills, or turning yellow and cheap.
- Animation everywhere. Motion is rare and deliberate.

## 3. Constraints

- **Framework:** Angular is the course default, and `../docs/03-requisitos-web.md` already marks it as the confirmed stack.
- **Dev setup:** `ng serve` on port 4200 (the API's CORS allows `http://localhost:4200`). The OAuth client is `angular`.
- **Production:** `ng build` output served as static files by Nginx in a container.
- **API contract:**
  - `../docs/04-integracao-frontend.md` (summary) and `../ace-motors/docs/11-frontend-integration.md` (full guide).
  - Field shapes come from the Java records in `ace-motors/src/main/java/io/github/liperasz/acemotors/dto/`.
  - TypeScript interfaces are written by hand from those records.
- **Integration rules that shape the code:**
  - The access token lives in memory only, never in `localStorage`.
  - `withCredentials: true` on `/oauth/token` and `/oauth/revoke`.
  - Session restore on load uses `grant_type=refresh_token`.
  - On `401`, refresh once and retry; `403` is never refreshed.
  - Request bodies carry only the fields of the `Request` record.
  - Errors are always a list `[{ userMessage, developerMessage }]`; show `userMessage`.
  - Lists are paginated `{ content, page }`.
  - Changing e-mail or password logs the user out.
- **Professor's reference:** github.com/giuvane/tds-ui (AlgaMoney UI, Angular 8 + PrimeNG). The project may have
  more than it, never less (section 9).

## 4. Approaches considered

**Stack**
- **Angular with Angular CDK (behavior only) and a hand-made SCSS design system — chosen.** Luxury comes
  from typography, light, spacing and motion, not from the framework. Angular matches the course, the docs
  and the API setup.
- React + Vite + Motion: equally capable visually, but outside the course default, with no visual gain.
- Next.js / SvelteKit: SSR adds nothing, because the token is in memory and the build is static on Nginx. Rejected.

**Code structure**
- **Modern standalone components — chosen.** The app has `core/`, `shared/` and one folder per feature, each
  with its own lazy-loaded route file.
- NgModules mirroring the reference project: legacy style, more verbose. The concepts (feature separation,
  lazy loading) are covered either way.

**Visual direction.** Three directions were mocked up: "Stage", "Engineering" and "Collector's catalogue".
**Stage was chosen.**

**Catalog.**
- "Showroom of vitrines" — chosen.
- "Gallery corridor": used on the home page instead.
- "Collection index": rejected by the owner.

**Vehicle page.**
- "Continuous stage" — chosen.
- "Gallery + spec sheet" (split layout): less spectacle.

## 5. Visual design (decided)

Mockups live in `.superpowers/brainstorm/` (gitignored).

### 5.1 Palette

| Token | Value | Use |
|---|---|---|
| `--ink` | `#121212` | Base background everywhere (dark-only site) |
| `--paper` | `#FAFAFA` | Text; primary button fill |
| `--deep` | `#0A1930` | Stage penumbra (radial glow at the top of pages), category rail, spec band, sticky buy bar |
| `--gold` (text) | `linear-gradient(100deg,#8C6A2B 0%,#E9D08C 35%,#B8913F 55%,#F3E1A6 75%,#9C7A35 100%)` applied with `background-clip:text` | Prices, rating stars, spec numbers, CTA text, short rules under names |
| `--gold-line` | `#CFAE5E` (lower opacity for dividers) | 1px lines: under the header, rail top, tile separators, button borders, active item underline, focus ring |
| `--tongue` | `#1B2A4E` | The chow chow's tongue in the logo (replaces the kit's `#3B82F6`) |

Gold appears often in details but is never a large fill. Contrast for text over `#121212` must meet WCAG AA.
For gold-gradient text, check the darkest stop at the text size used.
`../docs/03-requisitos-web.md` lists only three colors; gold must be added there (section 11).

### 5.2 Typography
- **Bodoni Moda** (display): vehicle names, prices, spec numbers, editorial long text, rating numbers.
- **Jost** (text and UI): everything else, weights 300 and 400.
- Self-host both (for example via `@fontsource`) so the site does not depend on Google at runtime.
- Avoid all-caps labels and eyebrows above headings, and never accent a single word in a headline.

### 5.3 Brand
- The vector brand kit is in `brand/`. The logo is a geometric chow chow, and its blue diamond is the tongue.
- Site variants recolor the tongue to `--tongue` and the white parts to `--paper`. The originals stay untouched.
- The favicon comes from `09-favicon.svg`, recolored the same way.

### 5.4 The stage (signature element)
- Each hero shows the vehicle render under a single soft beam of white light, with a warm gold light pool on
  the floor and a deep-blue penumbra at the top of the page.
- Renders are AI-generated by the owner in one consistent studio style. The builder writes the prompt guide
  (section 10).

### 5.5 Motion
- **Signature moment:** on the home and vehicle pages only, the light turns on over the vehicle, then the name
  appears. It plays once per page load.
- **Other motion only answers the user:** add to cart, gallery image change, opening a filter.
- **Tools:**
  - Lenis for smooth scroll on showcase pages.
  - GSAP for the signature moment and the corridor.
- `prefers-reduced-motion` disables both. Content must never depend on an animation to become visible.

## 6. Screens

### 6.1 Showcase
- **Home `/`: gallery corridor.**
  - The full-screen stage shows one featured vehicle large; its neighbors are smaller and dimmed to each side.
  - Drag, wheel, arrow keys or buttons move along the corridor.
  - Name in Bodoni, short description, gold price, CTA "Conhecer o <name>".
  - The category rail (deep band, gold underline on the active one) jumps the corridor to that category.
  - Content (owner's decision): every active product, grouped by vehicle type in the rail's order and sorted by
    price ascending inside each type. On load the corridor opens centered on the most expensive vehicle in the
    collection. No backend change needed.
  - Mobile: one vehicle per screen as a swipe carousel.
- **Catalog `/colecao` (RF-W01): showroom of vitrines.**
  - Filter bar: search by name, vehicle type, technology (Electric / Combustion / Hybrid), price range, and a
    result count. Filters live in query params. Both type and technology are categories in the API; they are told
    apart by the category group and combined with AND (backend change 06, owner's decision).
  - Irregular grid of tiles separated by gold hairlines; each tile has its own beam and light pool.
  - Some tiles span two columns. Builder's call: by rule, for example the most expensive of each row, or a fixed pattern.
  - `OUT_OF_STOCK` shows "Esgotado". Server-side pagination: "Carregar mais" or pages, builder's call.
  - Mobile: one column.
- **Vehicle page `/colecao/:id` (RF-W02): continuous stage.**
  - Full-screen stage hero with the name, gold rule and tagline.
  - Deep band of specs: big gold Bodoni numbers with small labels. Specs vary per vehicle type, so render
    whatever label/value list comes. Mobile: 2×2.
  - Gallery: first image large, the rest smaller, with a fullscreen viewer on click.
  - Editorial long description in Bodoni.
  - Reviews: average, count, list (author as "Ana S."). A logged-in client sees "Avaliar" / "Editar" for
    delivered order items (via `reviewId` on the order item).
  - Sticky buy bar at the bottom: name, price, "Adicionar ao carrinho" and favorite.
  - Inactive product → 404 page.

### 6.2 Quiet screens
Same dark identity and fonts, gold only in details. The tone is personal service, not storefront: short,
human copy, for example "Seu pedido está reservado por 1 hora" instead of "Aguardando pagamento".
No switch to a white page anywhere.

- **Auth (RF-W03, RF-W04):** login, register, forgot password (always answers "se o e-mail existir,
  enviamos um link"), `/reset-password?token=` and inactive-account reactivation notice.
- **Cart (RF-W05):** items with current price, quantity 1–99, remove, subtotal.
- **Checkout (RF-W06):** a real sequence with numbered steps.
  1. Address: pick a saved one or add one.
  2. Coupon: validate via `/me/coupons/validate`.
  3. Review: send `expectedTotal`; a `409` means the price changed, so show the new total and ask again.
  4. Payment: PIX (`PENDING` until an admin confirms; can be cancelled), credit card or debit card, or a saved method.

  Show the 1-hour payment deadline.
- **Orders (RF-W07):** list and detail with the status timeline, cancel (only `AWAITING_PAYMENT`), return
  request (up to 7 days after delivery, with a reason) and review per item.
  - *Builder's call (timeline):* use the client status-history endpoint (backend change 05). Until it exists, build
    the timeline from the current status: steps lit up to the current one, with branches for cancelled and returned,
    and dates only for creation and last update.
  - *Builder's call (pay later):* an `AWAITING_PAYMENT` order shows "Pagar" inside the 1-hour window. The payment
    step is a standalone component shared by checkout and order detail.
- **Account:** profile, e-mail change (needs current password, then logout), password change (then logout),
  addresses, phones, saved payment methods, favorites, deactivate account.

### 6.3 Admin panel `/admin` (RF-W08)
Same identity, denser and functional, with no stage or motion. It contains:
- Products: search, create and edit with the spec list editor, gallery upload, status change, status history.
- Categories.
- Clients: list, detail, set `ACTIVE`/`BLOCKED`.
- Orders: list, change status with notes, confirm PIX.
- Coupons.
- Review moderation: delete with a required reason, `ROLE_MODERATE_REVIEW` (builder's call: included).
- Administrators: super admin only.
- Dashboard with charts: sales by day (line) and by category (pie/donut), styled with the palette.
- Reports by product.
- PDF report download.

Buttons and routes are gated by `ROLE_*` authorities.

## 7. Architecture

- **Angular:**
  - Current stable version at scaffold time; standalone components, signals, built-in control flow.
  - `provideHttpClient(withInterceptors(...))` and `provideRouter` with lazy `loadChildren` route files.
- **Folders:**
  - `core/`: auth service, interceptor, guards, error handler, toast and confirm services, layout (header, footer), 404 and not-authorized pages.
  - `shared/`: UI components, pipes, the field error message component.
  - One folder per feature, each with its own routes and services: `showcase/`, `catalog/`, `product/`,
    `auth/`, `cart/`, `checkout/`, `orders/`, `account/`, `admin/`.
- **Auth:**
  - The token is held in a signal in `AuthService`.
  - `APP_INITIALIZER` (or `provideAppInitializer`) tries the refresh on startup, then `GET /me`.
  - A functional interceptor adds the Bearer header and handles `401` with a single shared refresh.
  - Guards: `authGuard`, `clientGuard`, `adminGuard`, and `permissionGuard` reading `data.roles` against the
    token's `authorities`.
- **UI components are hand-made:**
  - Button, input, select, checkbox, toast, confirm dialog, data table with server pagination, file upload,
    stepper, chips.
  - Angular CDK (overlay, a11y, focus trap) provides behavior only.
  - No PrimeNG and no Angular Material.
- **Charts:** Chart.js (as in the reference project), themed with the palette.
- **Formatting:** `pt-BR` locale (`LOCALE_ID`), BRL currency, dates converted from UTC, `Title` set per page.
- **Environments:** `environment.ts` / `environment.prod.ts` with `apiUrl` and `clientSecret`.
- **Image URLs:** `${apiUrl}${imageUrl}`.
- **Deploy:** multi-stage Dockerfile (node build → nginx) with SPA fallback to `index.html`.

## 8. Backend dependencies

Tracked in `docs/backend-changes/`, one file each. The frontend is built against the proposed shapes.
Until each change lands, the related UI degrades gracefully:

1. **Image gallery per product.** Fallback: the single `imageUrl`, or the empty stage with the logo symbol.
2. **`Retry-After` exposed in CORS.** Fallback: show `userMessage` only.
3. **Specs (label/value list, category templates) and long description.** Fallback: hide the spec band, show the short description.
4. **Sales report PDF.** Fallback: hide the download button.
5. **Client order status history** (`GET /me/orders/{id}/status-history`). Fallback: timeline derived from the current status (6.2).
6. **Category groups + multi-category filter** (`category.group`, repeated `categoryId` with AND). Fallback until it
   lands: a frontend constant maps the seeded technology category ids, and only one filter is sent to the server at a
   time while the other is applied on the loaded page (request the full product format, not `?summary`, since only it carries categories). Remove the fallback once the change is done.

## 9. Reference-project concepts (minimum checklist)

| Reference (tds-ui) | Here |
|---|---|
| Core / Shared / feature modules, routing per feature, lazy loading | `core/`, `shared/`, feature folders with lazy route files |
| Services over HttpClient, environments | One service per resource, `environment*.ts` |
| OAuth2 password + refresh cookie, interceptor, logout revoke | Same, with token in memory (stricter than reference) |
| AuthGuard + `data.roles`, buttons by permission | Guards + `hasPermission()` used in templates |
| ErrorHandlerService + toasts, confirm before delete | Same, hand-made toast and confirm dialog |
| Reactive forms with custom validators, field error component | All forms reactive; custom validators (password bytes ≤ 72, card number, CEP) |
| Search with filters + server-paginated table, create/edit by route param | Admin lists; catalog filters |
| Master-detail form | Client with addresses and phones |
| File upload | Product image gallery upload (WebP ≤ 5 MB) |
| Dashboard with charts | Admin dashboard |
| PDF report download (blob) | Sales report PDF |
| 404, not-authorized, navbar, pt-BR, currency, Title | Same |
| Unit test spec files | Specs for services, interceptor, guards, validators and key components |

## 10. Left to the builder

- Exact type scale, spacing scale, breakpoints, and the exact layout rule for double catalog tiles.
- The image prompt guide for the owner: one studio style (dark background, single top beam, warm floor
  reflection, fixed camera angles per gallery slot such as profile, three-quarter front, interior, detail).
  Also the image sizes and aspect ratios the UI needs.
- Microcopy, following the tone in 6.2.
- Empty, loading and error states for every screen; skeletons in the stage style.
- Test runner (CLI default) and how far tests go beyond the checklist in section 9.
- Order of work. Suggested: tokens and shell → auth → catalog and vehicle page → cart and checkout →
  orders and account → admin → polish.

## 11. Open items for the owner

- Add the gold to the palette table in `../docs/03-requisitos-web.md` (RNF-W02).
- Implement the backend changes in `docs/backend-changes/`, and generate the renders.
