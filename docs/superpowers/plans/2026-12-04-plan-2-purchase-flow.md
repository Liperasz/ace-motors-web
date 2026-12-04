# Ace Motors Web — Plan 2: Purchase Flow and Client Area — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship everything a client does after falling in love with a vehicle: register, recover the password, cart, checkout with payment, orders with timeline, returns and reviews, and the account area.

**Architecture:** Same app as Plan 1 (Angular 22 standalone, signals, lazy feature route files, hand-made SCSS, CDK for behavior). One folder per feature (`cart/`, `checkout/`, `orders/`, `account/`), each with its own routes, models and HTTP services. Every backend change from `docs/backend-changes/` (01–06) has landed, so Task 1 removes the Plan 1 fallbacks and the code targets the real API only.

**Tech Stack:** Angular 22, Angular CDK 22 (Dialog, A11y, Clipboard), SCSS, Vitest. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-04-ace-motors-web-design.md` (read sections 3, 5, 6.2, 7 and 9 before any task).

**API contract:** `../ace-motors/docs/11-frontend-integration.md` sections 0, 2.4, 3, 4 and 7 are binding. Field shapes come from the Java records in `../ace-motors/src/main/java/io/github/liperasz/acemotors/dto/`; the interfaces below were copied from them.

## Global Constraints

- Everything in Plan 1's Global Constraints still holds (palette, fonts, no all-caps labels, gold never a large fill, token in memory, error list, `Page<T>` shape, money with no cents, dates from UTC, reduced motion).
- Quiet screens: same dark identity, gold only in details (1px `--gold-line` rules, prices in `.gold-text`), no stage beam, no motion beyond 150 ms fades. Never a white page.
- Copy is personal service, short and human, Brazilian Portuguese. Fixed strings in this plan are verbatim.
- Code, file names and identifiers in English; code comments in Brazilian Portuguese (`.superpowers/sdd/code-style-brief.md`). Prettier (`.prettierrc`) wins on formatting.
- Request bodies carry only the fields of the API `Request` record; the client never sends its own id.
- Passwords: minimum 8 characters and at most 72 **UTF-8 bytes** (`maxBytes(72)` validator).
- Every action button is disabled while its request is in flight (no double submit).
- Changing e-mail, changing password and deactivating the account end every session: call `AuthService.logout()` (or `clearSession()` if revoke fails) and go to `/entrar` with the message in Task 10.
- A `401` after a failed refresh already redirects to `/entrar` (Plan 1 interceptor); do not duplicate that logic.
- Client-only routes use `clientGuard`; an administrator never sees cart, checkout, orders or the client account links.
- Tests: Vitest via `npx ng test --watch=false`; HTTP services tested with `HttpTestingController`. Specs that render money/dates register `localePt` themselves (see `src/app/catalog/catalog.page.spec.ts`).
- Commits: Conventional Commits in English, no `Co-Authored-By` trailer, stage only the task's own files (never `git add -A`).

## Review Focus

- **Price changed between review and confirm** (`409` on `POST /me/orders`): the cart is reloaded, the new total is shown with "Os valores mudaram desde a revisão. Confira o novo total.", and nothing is ordered twice. Test in Task 7.
- **Order past its 1-hour payment window:** "Pagar" is hidden, the deadline line reads "O prazo de pagamento terminou.", and a late `400` from the API shows its `userMessage`. Test in Tasks 6 and 8.
- **Double click on "Confirmar pedido" or "Pagar":** exactly one request. Test in Tasks 6 and 7.
- **Inactive account (deactivated, inside the 30 days) opening checkout:** a reactivation notice instead of a raw `400`. Test in Tasks 7 and 10.
- **Password with accented letters:** "senhaçãoçãoçã…" past 72 bytes is rejected on the client with "A senha pode ter no máximo 72 bytes (letras acentuadas contam 2)." Test in Task 2.

---

## File Structure

```
src/
  styles/_forms.scss                     # .field, .input, .button, .button--ghost, .link-button, .quiet-page, .panel
  app/
    app.routes.ts                        # + cadastro, esqueci-a-senha, reset-password, carrinho, finalizar-compra, pedidos, conta
    core/
      confirm/confirm.service.ts, confirm-dialog.component.ts
      layout/header.component.*          # cart count, user menu (Minha conta, Pedidos, Sair)
      layout/inactive-notice.component.ts
    shared/
      validators.ts                      # maxBytes, zipCode, phoneNumber, cardNumber (Luhn), matchField
      address-form/address-form.component.ts
      deadline.ts                        # paymentDeadline(), remainingMs()
    auth/register.page.ts, forgot-password.page.ts, reset-password.page.ts
    cart/cart.models.ts, cart.service.ts, cart.routes.ts, cart.page.ts
    checkout/checkout.routes.ts, checkout.page.ts, coupon.service.ts, stepper.component.ts
    orders/orders.models.ts, order.service.ts, payment.service.ts, review.service.ts,
           orders.routes.ts, orders.page.ts, order-detail.page.ts, order-timeline.component.ts,
           payment-step.component.ts, review-dialog.component.ts
    account/account.models.ts, profile.service.ts, address.service.ts, phone.service.ts,
            payment-method.service.ts, favorite.service.ts, account.routes.ts, account.page.ts (shell),
            profile.page.ts, addresses.page.ts, phones.page.ts, payment-methods.page.ts, favorites.page.ts
```

Removed: `src/app/product/cart-api.service.ts` (replaced by `CartService`).

## Routes

| Path | Component | Guard | Title |
|---|---|---|---|
| `/cadastro` | `RegisterPage` | — | `Criar conta` |
| `/esqueci-a-senha` | `ForgotPasswordPage` | — | `Recuperar senha` |
| `/reset-password` | `ResetPasswordPage` (reads `?token=`; path fixed by the API e-mail) | — | `Nova senha` |
| `/carrinho` | `CartPage` | `clientGuard` | `Carrinho` |
| `/finalizar-compra` | `CheckoutPage` | `clientGuard` | `Finalizar compra` |
| `/pedidos` | `OrdersPage` | `clientGuard` | `Pedidos` |
| `/pedidos/:id` | `OrderDetailPage` | `clientGuard` | `Pedido` |
| `/conta` | `AccountPage` shell, default child `ProfilePage` | `authGuard` | `Minha conta` |
| `/conta/enderecos`, `/conta/telefones`, `/conta/pagamentos`, `/conta/favoritos` | child pages | `clientGuard` | `Endereços`, `Telefones`, `Formas de pagamento`, `Favoritos` |

---

### Task 1: Align with the landed backend changes and harden login (sonnet)

**Files:**
- Modify: `src/app/catalog/catalog.models.ts`, `category.service.ts` (+ spec), `product.service.ts` (+ spec), `src/app/showcase/*` and `src/app/product/*` where they read the removed fields, `src/app/auth/login.page.*` (+ spec)

**Interfaces:**
- Produces: `ProductSummary { id; name; price; coverImageUrl: string | null; status; averageRating; reviewCount }` (no `imageUrl`).
- Produces: `Product` with required `longDescription: string | null`, `images: ProductImage[]`, `specs: ProductSpec[]` (no `imageUrl`). `Category` with required `group: CategoryGroup` and `displayOrder: number | null`.
- Produces: `coverOf(product: Product | ProductSummary): string | null` = `coverImageUrl` or `images[0]?.url` or `null`. `galleryOf(product: Product): ProductImage[]` = `images` sorted by `position`.
- Produces: `CategoryService.types()` and `technologies()` read `group` only; `TECHNOLOGY_FALLBACK_IDS`, `hasGroups()` and `ProductService.searchOnClient()` are deleted. `search()` always sends repeated `categoryId` plus `summary`.

- [ ] **Step 1: Update the specs first.**
  - `product.service.spec.ts`: with `typeId: 5, technologyId: 2` exactly one request goes to `/products?categoryId=5&categoryId=2&summary&page=0&size=12`; remove the client-filter tests.
  - `category.service.spec.ts`: `types()` returns only `group === 'VEHICLE_TYPE'` sorted by `displayOrder`; remove fallback tests.
  - `login.page.spec.ts`:
    - `429` with header `Retry-After: 60` shows "Muitas tentativas. Tente de novo em 1:00." and the submit button stays disabled; after advancing fake timers 60 s the message is gone and the button is enabled.
    - `400` with body `[{"userMessage":"Conta bloqueada. Entre em contato com o atendimento"}]` shows that message.
    - `400` with the OAuth body `{"error":"invalid_grant"}` shows "E-mail ou senha incorretos."
- [ ] **Step 2: Run them.** `npx ng test --watch=false` → the new cases FAIL.
- [ ] **Step 3: Implement.** Delete the fallbacks; fix every compile error the model change surfaces (`npx ng build` lists them). Login: read `error.headers.get('Retry-After')`, count down once per second with a signal, format `m:ss`; a list body shows its first `userMessage`; anything else keeps the old message.
- [ ] **Step 4: Run the suite and the build.** Both green.
- [ ] **Step 5: Commit.** `refactor(catalog): drop fallbacks for landed backend changes` and `feat(auth): show login lockout countdown and api messages`.

### Task 2: Quiet-screen kit — form styles, validators, confirm dialog (sonnet)

**Files:**
- Create: `src/styles/_forms.scss` (imported in `src/styles.scss`), `src/app/shared/validators.ts` (+ spec), `src/app/core/confirm/confirm.service.ts`, `confirm-dialog.component.ts` (+ spec)
- Modify: `src/app/auth/login.page.scss` (drop the rules that move to `_forms.scss`)

**Interfaces:**
- Produces CSS classes (moved from the login page and generalised): `.quiet-page` (centered column, `max-width: 32rem`, top padding `calc(var(--header-height) + 4rem)`), `.quiet-page--wide` (`max-width: 64rem`), `.field` (label + control), `.input` (transparent, 1px `--gold-line` bottom border, `#FAFAFA` text), `.button` (paper fill, ink text — the login button), `.button--ghost` (1px gold-line border, transparent), `.link-button` (underlined text button), `.panel` (1px `rgba(207,174,94,.25)` border, `#161616` background, 1.5rem padding), `.muted` (60% opacity).
- Produces in `shared/validators.ts`:
  - `maxBytes(max: number): ValidatorFn` → error key `maxBytes` (UTF-8 via `TextEncoder`).
  - `zipCode: ValidatorFn` → `zipCode` when not `/^\d{5}-?\d{3}$/`.
  - `phoneNumber: ValidatorFn` → `phoneNumber` when, after stripping non-digits, not 10–11 digits.
  - `cardNumber: ValidatorFn` → `cardNumber` when the digits (spaces allowed) fail Luhn or are not 12–19 long.
  - `matchField(field: string): ValidatorFn` → `mismatch` when the control differs from the sibling `field`.
  - `PASSWORD_VALIDATORS = [Validators.required, Validators.minLength(8), maxBytes(72)]`.
  - `PASSWORD_MESSAGES = { required: 'Informe a senha.', minlength: 'A senha precisa ter pelo menos 8 caracteres.', maxBytes: 'A senha pode ter no máximo 72 bytes (letras acentuadas contam 2).' }`.
- Produces `ConfirmService.ask(options: { title: string; message: string; confirmLabel: string; cancelLabel?: string /* default 'Voltar' */; danger?: boolean }): Promise<boolean>` using CDK `Dialog` with `ConfirmDialogComponent` (focus trapped, Esc and backdrop resolve `false`, danger renders the confirm label in `--danger`).

- [ ] **Step 1: Write failing tests.**
  - `maxBytes(72)`: 72 × `'a'` valid; 37 × `'ç'` (74 bytes) → `{ maxBytes: … }`.
  - `cardNumber`: `'4111 1111 1111 1111'` valid; `'4111 1111 1111 1112'` invalid. `zipCode`: `'01310-100'` and `'01310100'` valid, `'0131-100'` invalid. `phoneNumber`: `'(11) 98765-4321'` valid, `'12345'` invalid.
  - `ConfirmService.ask` resolves `true` on the confirm button and `false` on Esc.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement**, then restyle the login page with the shared classes (it must look the same as the Plan 1 screenshot).
- [ ] **Step 4: Run** the suite and build → PASS.
- [ ] **Step 5: Commit.** `feat(shared): add form styles, validators and confirm dialog`.

### Task 3: Register, forgot password and reset password (sonnet)

**Files:**
- Create: `src/app/auth/register.page.*`, `forgot-password.page.*`, `reset-password.page.*` (+ specs)
- Modify: `src/app/auth/auth.routes.ts`, `src/app/app.routes.ts`, `src/app/auth/login.page.html` (links point to `/cadastro` and `/esqueci-a-senha`)

**Interfaces:**
- Consumes: `AuthService.login(email, password)`, `PASSWORD_VALIDATORS`, `PASSWORD_MESSAGES`, `matchField`, `ErrorHandlerService.messages()`.
- Produces: `RegisterPage` — `POST /auth/register {name, email, password}` (name 2–150, email ≤255, `confirmPassword` only on the client with `matchField('password')`). On `201`: `login()` then navigate to `redirect` query param or `/`. `409` → inline message from the API.
- Produces: `ForgotPasswordPage` — `POST /auth/password-recovery {email}`; on `204` **and on any 4xx** shows "Se o e-mail estiver cadastrado, você vai receber um link para criar uma senha nova." (never reveals whether the e-mail exists); `503` shows its `userMessage`.
- Produces: `ResetPasswordPage` — reads `token` from the query string; with no token shows "Este link não é válido." and a link to `/esqueci-a-senha`. `POST /auth/password-reset {token, newPassword}`; `204` → navigate to `/entrar` with toast "Senha criada. Agora é só entrar."; `400` → "Este link venceu ou já foi usado. Peça um novo." with the link.

- [ ] **Step 1: Write failing tests** for: register success (two requests: `/auth/register` then `/oauth/token`), register `409` message, forgot-password shows the same sentence for `204` and `404`, reset with no token, reset `400`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Page headings in Bodoni: "Criar conta", "Recuperar senha", "Nova senha".
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit.** `feat(auth): add register and password recovery pages`.

### Task 4: Client data services (haiku)

Pure HTTP services; no UI. Every method maps 1:1 to an endpoint.

**Files:**
- Create: `src/app/account/account.models.ts`, `profile.service.ts`, `address.service.ts`, `phone.service.ts`, `payment-method.service.ts`, `favorite.service.ts`; `src/app/orders/orders.models.ts`, `order.service.ts`, `payment.service.ts`, `review.service.ts`; `src/app/checkout/coupon.service.ts` (one `.spec.ts` per service)

**Interfaces (models, copied from the Java records):**
- `Address { id; street; number; complement: string | null; neighborhood; city; state; zipCode; createdAt }`, `AddressRequest` = same without `id`/`createdAt`.
- `Phone { id; number; createdAt }`, `PhoneRequest { number }`.
- `PaymentMethod = 'PIX' | 'CREDIT_CARD' | 'DEBIT_CARD'`; `SavedPaymentMethod { id; type: PaymentMethod; nickname; maskedData; createdAt }`; `SavedPaymentMethodRequest { type; nickname; data }`; update body `{ nickname }`.
- `Favorite { id; product: ProductSummary; createdAt }`.
- `ProfileUpdateRequest { name; email; currentPassword?: string }`, `PasswordChangeRequest { currentPassword; newPassword }`.
- `OrderStatus = 'AWAITING_PAYMENT' | 'PAID' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'RETURN_REQUESTED' | 'RETURNED'`.
- `OrderSummary { id; clientId; clientName; status; total; createdAt }`; `OrderItem { id; productId; productName; quantity; unitPrice; subtotal; reviewId: number | null }`; `Order { id; clientId; clientName; status; couponCode: string | null; subtotal; discount; total; deliveryAddress: string | null; items: OrderItem[]; createdAt; updatedAt }`; `OrderStatusChange { previousStatus: OrderStatus | null; newStatus; notes: string | null; updateTime }`; `CheckoutRequest { addressId; couponCode?: string; cartItemIds?: number[]; expectedTotal?: number }`.
- `PaymentStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'REFUNDED'`; `Payment { id; orderId; method; status; amount; transactionCode: string | null; savedPaymentMethodId: number | null; createdAt; updatedAt }`; `PaymentRequest { method; cardNumber?: string; savedPaymentMethodId?: number }`.
- `ReviewRequest { rating: number; comment?: string }`; `ReviewableItem { orderItemId; orderId; orderCreatedAt; productId; productName; quantity }`; `Review { id; orderItemId; productId; productName; clientId; clientName; rating; comment: string | null; createdAt }`.
- `CouponValidation { code; type: 'PERCENTAGE' | 'FIXED_VALUE'; value; subtotal; discount; total }`.
- `ORDER_STATUS_LABELS: Record<OrderStatus, string>` = `AWAITING_PAYMENT: 'Aguardando pagamento'`, `PAID: 'Pago'`, `SHIPPED: 'A caminho'`, `DELIVERED: 'Entregue'`, `CANCELLED: 'Cancelado'`, `RETURN_REQUESTED: 'Devolução solicitada'`, `RETURNED: 'Devolvido'`.

**Interfaces (services — all return `Observable`):**
- `ProfileService`: `update(body): Observable<Profile>` (`PUT /me`), `changePassword(body): Observable<void>` (`PUT /me/password`), `deactivate()` (`DELETE /me`), `reactivate(): Observable<Profile>` (`POST /me/reactivate`).
- `AddressService` / `PhoneService`: `list()` (`GET ?size=2000`, the API returns a `Page`: unwrap `content` to an array), `create(body)`, `update(id, body)`, `remove(id)` on `/me/addresses` and `/me/phones`.
- `PaymentMethodService`: `list()` (same unwrap), `create(body)`, `rename(id, nickname)`, `remove(id)` on `/me/payment-methods`.
- `FavoriteService`: `list(): Observable<Favorite[]>` (`?size=2000`), `add(productId)`, `remove(id)` on `/me/favorites`.
- `OrderService`: `list(page, size = 10): Observable<Page<OrderSummary>>` (`sort=createdAt,desc`), `get(id)`, `history(id): Observable<OrderStatusChange[]>`, `checkout(body): Observable<Order>`, `cancel(id): Observable<Order>`, `requestReturn(id, reason): Observable<Order>`.
- `PaymentService`: `pay(orderId, body): Observable<Payment>`, `list(orderId): Observable<Payment[]>` (unwrap `content`), `cancelPix(id): Observable<Payment>`.
- `ReviewService`: `create(orderItemId, body)`, `update(id, body)`, `remove(id)` on `/me/order-items/{id}/review` and `/me/reviews/{id}`; `reviewable(productId?: number): Observable<ReviewableItem[]>` (`GET /me/order-items/reviewable[?productId=]`, newest first, `[]` = nothing to review).
- `CouponService`: `validate(code, subtotal): Observable<CouponValidation>` (`GET /me/coupons/validate?code=&subtotal=`, values encoded, subtotal with 2 decimals).

- [ ] **Step 1: Write one spec per service** asserting method, URL and body for every method (use `HttpTestingController.expectOne`), plus `reviewable(9)` → `GET /me/order-items/reviewable?productId=9` and `reviewable()` with no query string.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit.** `feat(client): add account, order, payment, review and coupon services`.

### Task 5: Cart (RF-W05) (sonnet)

**Files:**
- Create: `src/app/cart/cart.models.ts`, `cart.service.ts` (+ spec), `cart.routes.ts`, `cart.page.*` (+ spec)
- Modify: `src/app/product/buy-bar.component.ts` (+ spec), `src/app/core/layout/header.component.*`, `src/app/app.routes.ts`
- Delete: `src/app/product/cart-api.service.ts`

**Interfaces:**
- Produces: `CartItem { id; productId; productName; coverImageUrl: string | null; productStatus: ProductStatus; unitPrice; quantity; subtotal }`, `Cart { id; items: CartItem[]; totalQuantity; total }`.
- Produces: `CartService` (root) with `cart: Signal<Cart | null>`, `count: Signal<number>` (`totalQuantity`, `0` when null), `load(): Observable<Cart>`, `add(productId, quantity = 1)`, `setQuantity(itemId, quantity)`, `remove(itemId)`, `clear()`. Every mutation re-runs `load()` and updates the signal. An `effect` loads the cart when a `CLIENT` profile appears and sets `null` on logout.
- Produces: `availableItems(cart: Cart): CartItem[]` (items with `productStatus === 'ACTIVE'`) and `availableTotal(cart): number`; checkout uses both.

- [ ] **Step 1: Write failing tests.**
  - `CartService.add` posts `{productId, quantity}` then `GET /me/cart`, and `count()` reflects the new total.
  - Cart page: quantity control clamps to 1–99 and sends `PUT /me/cart/items/{id} {quantity}`; "Remover" sends `DELETE`; "Esvaziar carrinho" asks `ConfirmService` ("Esvaziar o carrinho?" / "Esvaziar") and only then sends `DELETE /me/cart`.
  - An `OUT_OF_STOCK` item shows "Esgotado — não entra no pedido" and is left out of the subtotal; with no available item "Finalizar compra" is disabled.
  - Empty cart shows "Seu carrinho está vazio." and a link "Ver a coleção".
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Layout: `.quiet-page--wide`; each row is `<am-stage size="thumb">` (cover), Bodoni name linking to `/colecao/:productId`, current unit price, quantity (− / number / +), line subtotal; summary panel on the right (bottom on mobile) with "Subtotal" and the button "Finalizar compra" → `/finalizar-compra`. Header shows `Carrinho (n)` when `count() > 0`. Buy bar calls `CartService.add`.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit.** `feat(cart): add cart page and shared cart state`.

### Task 6: Payment step and deadline (sonnet)

Standalone component shared by checkout (Task 7) and order detail (Task 8).

**Files:**
- Create: `src/app/shared/deadline.ts` (+ spec), `src/app/orders/payment-step.component.*` (+ spec)

**Interfaces:**
- Produces: `paymentDeadline(createdAt: string): Date` (= `createdAt` + 1 h) and `remainingMs(createdAt: string, now = Date.now()): number` (≥ 0).
- Produces: `<am-payment-step [order]="Order" (paid)="Payment" (pending)="Payment">`.
  - Shows the deadline line: "Seu pedido está reservado até 14:32." (local time, `HH:mm`) updating every 30 s; at 0 it switches to "O prazo de pagamento terminou." and hides the options.
  - Options (radio group, `role="radiogroup"`): "PIX", "Cartão de crédito", "Cartão de débito". For a card it lists the client's saved methods of the same type ("Usar <nickname> · <maskedData>") plus "Outro cartão" with a card-number input (`cardNumber` validator, grouped in fours as you type).
  - Button "Pagar R$ X" → `PaymentService.pay(order.id, body)`; body is `{method}` plus `cardNumber` (digits only) **or** `savedPaymentMethodId`, never both.
  - `APPROVED` → emits `paid`; `DECLINED` → inline "O cartão foi recusado. Confira o número ou escolha outra forma." and the form stays; `PENDING` (PIX) → emits `pending` and renders the PIX panel: the `transactionCode` in a monospace box, a "Copiar código" button (CDK `Clipboard`, toast "Código copiado."), the text "Assim que o PIX for confirmado, seu pedido segue para preparação." and "Cancelar PIX" (`cancelPix`, then the options come back).
  - On init it loads `PaymentService.list(order.id)`; a `PENDING` PIX in the list opens straight in the PIX panel.

- [ ] **Step 1: Write failing tests.** `remainingMs` at +30 min = 30 min and at +2 h = 0; a card payment sends `{method:'CREDIT_CARD', cardNumber:'4111111111111111'}`; a saved method sends `{method, savedPaymentMethodId}` only; two quick clicks on "Pagar" make one request; `DECLINED` keeps the form with the message; an existing pending PIX shows the PIX panel; with the deadline passed no "Pagar" button exists.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit.** `feat(orders): add payment step with pix, cards and deadline`.

### Task 7: Checkout (RF-W06) (sonnet)

**Files:**
- Create: `src/app/checkout/checkout.routes.ts`, `checkout.page.*` (+ spec), `stepper.component.ts` (+ spec), `src/app/shared/address-form/address-form.component.*` (+ spec)
- Modify: `src/app/app.routes.ts`

**Interfaces:**
- Consumes: `CartService` (`cart`, `load`, `availableItems`, `availableTotal`), `AddressService`, `CouponService`, `OrderService.checkout`, `PaymentStepComponent`, `AuthService.profile`.
- Produces: `<am-stepper [steps]="string[]" [current]="number">` — numbered steps "1 Endereço · 2 Cupom · 3 Revisão · 4 Pagamento", current step in paper, done steps with a gold check, `aria-current="step"`.
- Produces: `<am-address-form [address]="Address | null" (saved)="Address" (cancelled)="void">` — fields from `AddressRequest` (state as a `<select>` of the 27 UFs, `zipCode` validator, maxlengths from the record), calls `AddressService.create` or `update`. Reused by Task 11.
- Produces: `CheckoutPage` flow:
  1. **Endereço:** radio list of saved addresses (one line each: "Rua, número — bairro, cidade/UF"); "Novo endereço" opens the address form inline; the new one comes selected. "Continuar" needs a selection.
  2. **Cupom (opcional):** code input + "Aplicar" → `validate(code, availableTotal)`; success shows "Desconto de R$ X" and the new total; error shows the API message (including `429`); "Continuar sem cupom" skips.
  3. **Revisão:** available items (name × quantity, line subtotal), subtotal, discount, total, delivery address. "Confirmar pedido" → `checkout({addressId, couponCode?, cartItemIds: availableItems ids, expectedTotal: shown total})`.
     - `409` → reload the cart, recompute (re-validate the coupon if any) and show "Os valores mudaram desde a revisão. Confira o novo total." on this step.
     - Success → reload the cart and go to step 4 with the created `Order`.
  4. **Pagamento:** `<am-payment-step [order]>`; `paid` → navigate to `/pedidos/:id` with toast "Pagamento aprovado. Seu pedido já está sendo preparado."; `pending` → stay showing the PIX panel plus a link "Ver meu pedido".
  - Guards inside the page: empty cart (no available item) → redirect to `/carrinho`; profile `INACTIVE` → only the notice "Sua conta está desativada. Reative para continuar comprando." with the "Reativar" button from Task 10's `InactiveNoticeComponent`.

- [ ] **Step 1: Write failing tests:** the review step sends `expectedTotal` equal to the shown total and the selected `cartItemIds`; a `409` reloads the cart and shows the changed-values message without navigating; two clicks on "Confirmar pedido" → one request; an `INACTIVE` profile renders the notice and no stepper; the address form rejects `'0131-100'`; the stepper marks `aria-current` on the current step.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit.** `feat(checkout): add four-step checkout with address, coupon, review and payment`.

Note for the implementer: `InactiveNoticeComponent` is built in Task 10. Until then, render the same sentence with a plain `routerLink="/conta"`; Task 10 swaps it in.

### Task 8: Orders list and detail (RF-W07) (sonnet)

**Files:**
- Create: `src/app/orders/orders.routes.ts`, `orders.page.*` (+ spec), `order-detail.page.*` (+ spec), `order-timeline.component.*` (+ spec)
- Modify: `src/app/app.routes.ts`

**Interfaces:**
- Consumes: `OrderService`, `PaymentStepComponent`, `remainingMs`, `ORDER_STATUS_LABELS`, `ConfirmService`.
- Produces: `OrdersPage` — table-like list (number "Pedido nº 42", date `dd/MM/yyyy`, status label, total in gold) with "Carregar mais" paging (size 10); empty state "Você ainda não tem pedidos." + "Ver a coleção".
- Produces: `<am-order-timeline [history]="OrderStatusChange[]">` — vertical list, one row per change (label from `ORDER_STATUS_LABELS[newStatus]`, `dd/MM/yyyy HH:mm`, `notes` when present), the last row highlighted with the gold rule.
- Produces: `OrderDetailPage` (`/pedidos/:id`, `404` → not-found page):
  - Header: "Pedido nº {id}", status label, items (name linking to the vehicle, quantity, unit price, subtotal), subtotal / discount / total, delivery address, coupon code.
  - Timeline from `history(id)`.
  - `AWAITING_PAYMENT` and `remainingMs > 0` → `<am-payment-step>`; on `paid` reload the order.
  - `AWAITING_PAYMENT` → "Cancelar pedido" (confirm "Cancelar este pedido?" / "Cancelar pedido", danger) → `cancel(id)` → reload.
  - `DELIVERED` and less than 7 days since the `DELIVERED` entry of the history → "Solicitar devolução": a textarea "Conte o motivo" (required, ≤200) + "Enviar pedido de devolução" → `requestReturn` → reload. After 7 days the button is replaced by "O prazo de devolução terminou em dd/MM/yyyy."
  - Per item, when `DELIVERED`: "Avaliar" (no `reviewId`) or "Editar avaliação" — wired in Task 9; this task renders the buttons with an `(reviewRequested)` output placeholder.

- [ ] **Step 1: Write failing tests:** list renders the Portuguese labels; detail with `AWAITING_PAYMENT` created 10 min ago shows the payment step and "Cancelar pedido"; created 2 h ago shows neither payment nor "Pagar"; `DELIVERED` 3 days ago shows "Solicitar devolução" and sends `{reason}`; 8 days ago shows the ended message; timeline renders one row per change in order.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit.** `feat(orders): add order list and detail with timeline, cancel and return`.

### Task 9: Reviews from orders and on the vehicle page (sonnet)

**Files:**
- Create: `src/app/orders/review-dialog.component.*` (+ spec)
- Modify: `src/app/orders/order-detail.page.*` (+ spec), `src/app/product/reviews.component.*` (+ spec)

**Interfaces:**
- Consumes: `ReviewService` (incl. `reviewable`), CDK `Dialog`.
- Produces: `ReviewDialogComponent` opened with data `{ orderItemId: number; productName: string; review: Review | null }`; returns `Review | 'deleted' | undefined`.
  - Five star buttons (`role="radiogroup"`, arrow keys move, gold stars), comment textarea (≤255, counter "120/255"), "Publicar avaliação" (create or update) and, when editing, "Excluir avaliação" (confirm, danger).
  - Editing needs the current review: `GET /reviews/{id}` (public) when only `reviewId` is known.
  - `409` → "Este item já foi avaliado." (API message).
- Produces on the vehicle page (`reviews.component`): for a logged-in `CLIENT`, one call to `reviewable(productId)`; when it returns items, show "Avaliar meu {productName}" above the list (it opens the dialog for the newest `orderItemId`; with several, the label adds "· pedido nº {orderId}" per item). Editing stays in the order detail. After publishing, the reviewable list, the reviews list and the average reload.

- [ ] **Step 1: Write failing tests:** creating sends `POST /me/order-items/7/review {rating: 5, comment}`; editing sends `PUT /me/reviews/3`; an empty comment is sent without the `comment` field; arrow-right on star 3 selects star 4; the vehicle page calls `reviewable(productId)` only for a logged-in client, shows "Avaliar" when it returns an item, nothing for `[]`, and makes no `/me` request for a visitor.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit.** `feat(reviews): let clients review delivered items`.

### Task 10: Account shell, profile, security and inactive notice (sonnet)

**Files:**
- Create: `src/app/account/account.routes.ts`, `account.page.*` (shell with side nav), `profile.page.*` (+ spec), `src/app/core/layout/inactive-notice.component.ts` (+ spec)
- Modify: `src/app/app.ts` (shell renders the notice under the header), `src/app/core/layout/header.component.*` (+ spec), `src/app/app.routes.ts`, `src/app/checkout/checkout.page.*` (use the notice)

**Interfaces:**
- Consumes: `ProfileService`, `AuthService` (`profile`, `loadProfile`, `logout`), `ConfirmService`, `PASSWORD_VALIDATORS`.
- Produces: `AccountPage` shell — left column nav (top tabs on mobile): "Perfil", "Endereços", "Telefones", "Formas de pagamento", "Favoritos" (an administrator sees only "Perfil"), `<router-outlet>` on the right.
- Produces: `ProfilePage` with three `.panel`s:
  1. **Dados:** name + e-mail. If the e-mail changed, a "Senha atual" field appears and is required. Save → `update`. Name only → toast "Dados atualizados." and `loadProfile()`. E-mail changed → `logout()` and `/entrar` with toast "E-mail alterado. Entre de novo com o endereço novo."
  2. **Senha:** current, new, confirm (`matchField`) → `changePassword` → `logout()` and `/entrar` with toast "Senha alterada. Entre de novo com a senha nova."
  3. **Desativar conta** (client only): text "Você terá 30 dias para mudar de ideia. Depois disso, seus dados pessoais são apagados." + "Desativar conta" (confirm, danger) → `deactivate()` → `logout()` → `/` with toast "Conta desativada. Sentiremos sua falta." A `400` (order paid or on the way) shows the API message.
- Produces: `InactiveNoticeComponent` — renders only when `profile()?.status === 'INACTIVE'`: a deep-blue band "Sua conta está desativada. Reative para continuar comprando." + "Reativar" → `reactivate()` → `loadProfile()` → toast "Conta reativada. Bom ter você de volta."
- Header: the user button opens a CDK menu with "Minha conta" (`/conta`), "Pedidos" (`/pedidos`, clients only) and "Sair"; the compact overlay lists the same links.

- [ ] **Step 1: Write failing tests:** e-mail change requires and sends `currentPassword`, then calls `logout`; name-only change sends no `currentPassword` and does not log out; password change logs out; deactivate asks for confirmation first; the inactive notice shows for `INACTIVE` and calls `POST /me/reactivate`; the header menu shows "Pedidos" for a client and not for an administrator.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit.** `feat(account): add profile, security, deactivation and reactivation`.

### Task 11: Addresses, phones, saved payment methods and favorites (sonnet)

**Files:**
- Create: `src/app/account/addresses.page.*`, `phones.page.*`, `payment-methods.page.*`, `favorites.page.*` (+ specs)
- Modify: `src/app/account/account.routes.ts`, `src/app/product/buy-bar.component.*` (+ spec)

**Interfaces:**
- Consumes: `AddressFormComponent` (Task 7), the Task 4 services, `ConfirmService`, `phoneNumber` and `cardNumber` validators.
- Produces (master-detail, the reference project's client + contacts concept):
  - `AddressesPage`: list of `.panel`s ("Editar" opens the address form in place, "Excluir" with confirm), "Adicionar endereço" at the top; empty state "Nenhum endereço salvo ainda."
  - `PhonesPage`: list formatted `(11) 98765-4321`, inline add/edit with the `phoneNumber` validator (digits only are sent), delete with confirm.
  - `PaymentMethodsPage`: list ("Cartão de crédito · Meu Visa · **** 1111", "PIX · Chave principal · ***"); add form with type, nickname (≤50) and data (card number with the `cardNumber` validator, or PIX key ≤100); rename inline; delete with confirm.
  - `FavoritesPage`: grid of small tiles (`<am-stage size="thumb">`, name, gold price, link to the vehicle) with "Remover"; empty state "Você ainda não guardou nenhum veículo."
- Produces on the buy bar: a favorite toggle for logged-in clients ("Guardar" / "Guardado", `aria-pressed`). It loads `FavoriteService.list()` once per session (cache the ids in a root signal on `FavoriteService`) and calls `add` / `remove`. A visitor clicking it goes to `/entrar?redirect=`.

- [ ] **Step 1: Write failing tests:** phone add sends digits only; delete asks for confirmation; a card saved method sends `{type:'CREDIT_CARD', nickname, data:'4111111111111111'}`; the buy-bar toggle sends `POST /me/favorites {productId}` and then `DELETE /me/favorites/{id}`, with `aria-pressed` following.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit.** `feat(account): add addresses, phones, payment methods and favorites`.

### Task 12: README and route map (haiku)

**Files:**
- Modify: `README.md` (Portuguese content, the user's voice)

- [ ] **Step 1:** Add a "Telas" section listing every route of this plan and Plan 1 with one line each, and remove any mention of backend fallbacks (all changes landed).
- [ ] **Step 2: Run** `npx ng test --watch=false` and `npx ng build` once → both green.
- [ ] **Step 3: Commit.** `docs: document client screens in the readme`.
