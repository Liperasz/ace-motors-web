# Ace Motors Web — Plan 3: Admin Panel — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the `/admin` panel (RF-W08): products with specs, gallery and status, categories, clients, orders and PIX confirmation, coupons, review moderation, administrators, and a dashboard with charts, reports by product and the PDF download.

**Architecture:** One lazy feature folder `src/app/admin/` with its own routes, a shell (side navigation) and one sub-folder per resource (`products/`, `categories/`, `clients/`, `orders/`, `coupons/`, `reviews/`, `administrators/`, `dashboard/`). Every list is a server-paginated table built from one shared `DataTableComponent`; every form is reactive. Routes and buttons are gated by `ROLE_*` authorities through `permissionGuard` and `AuthService.hasPermission()`.

**Tech Stack:** Angular 22, Angular CDK (Dialog, DragDrop, Menu), SCSS, Vitest. New dependency: `chart.js` 4 (spec section 7 already chose it), imported only inside the lazy dashboard chunk.

**Spec:** `docs/superpowers/specs/2026-12-04-ace-motors-web-design.md` (sections 3, 6.3, 7, 9). **Design system:** `.superpowers/design/direction.md` (tokens, fluid scale, components). **API contract:** `../ace-motors/docs/11-frontend-integration.md` sections 3, 4, 5, 6 and 7 (Relatórios), plus the Java records in `../ace-motors/src/main/java/io/github/liperasz/acemotors/dto/`.

## Global Constraints

- Plans 1 and 2 Global Constraints still hold (palette, fonts, no all-caps labels, gold never a large fill, token in memory, error list `[{userMessage}]`, `Page<T>`, money in BRL with no cents except coupon values, dates from UTC, Request bodies with only the record's fields).
- Admin look (spec 6.3): same identity, denser and functional, **no stage, no beam, no scroll choreography**. Motion only as feedback (150–200 ms fades). Use the existing tokens, `.button`, `.button--ghost`, `.panel`, `.input`, `.field`, `.page-title` and the fluid scale; it must read well from 1024 px to 4K. Below 1024 px the panel stays usable: side nav becomes a top menu, tables scroll horizontally inside their panel with the first column sticky.
- Every admin route is under `adminGuard`; each section adds `permissionGuard` with `data: { roles: [...] }` from the table below. A button whose permission is missing is not rendered.
- Every destructive or state-changing action asks `ConfirmService.ask(...)` first (danger style for delete/deactivate/block).
- Status changes that the API requires `notes` for (product, client, order) open a dialog with a required "Observação" textarea (≤255).
- Every action button is disabled while its request is in flight.
- Lists keep their filters and page in query params (back button restores the list).
- Code identifiers English, code comments Brazilian Portuguese (`.superpowers/sdd/code-style-brief.md`), UI copy Brazilian Portuguese. Prettier wins.
- Tests: `npx ng test --watch=false`, `npx ng build`; HTTP services with `HttpTestingController`.
- Commits: Conventional Commits in English, no `Co-Authored-By` trailer, stage only the task's files.

## Permissions (from the API controllers)

| Section | See | Change |
|---|---|---|
| Produtos | any admin (`GET /products?status=` shows `INACTIVE` to admins) | create/edit/status/history/images `ROLE_REGISTER_PRODUCT`; delete `ROLE_REMOVE_PRODUCT` |
| Categorias | any admin | create/edit/spec-template `ROLE_REGISTER_CATEGORY`; delete `ROLE_REMOVE_CATEGORY` |
| Clientes | `ROLE_SEARCH_CLIENT` | status `ROLE_BLOCK_CLIENT` |
| Pedidos | `ROLE_SEARCH_ORDER`; payments `ROLE_SEARCH_PAYMENT` | status and PIX confirm `ROLE_UPDATE_ORDER_STATUS` |
| Cupons | `ROLE_SEARCH_COUPON` | create/edit/active `ROLE_REGISTER_COUPON`; delete `ROLE_REMOVE_COUPON` |
| Avaliações | any admin | delete `ROLE_MODERATE_REVIEW` |
| Administradores | `ROLE_SEARCH_ADMINISTRATOR` | create/edit/reactivate `ROLE_SUPER_ADMINISTRATOR` + `ROLE_REGISTER_ADMINISTRATOR`; deactivate `ROLE_SUPER_ADMINISTRATOR` + `ROLE_REMOVE_ADMINISTRATOR` |
| Painel (dashboard) | `ROLE_VIEW_REPORTS` | — |

## Routes

| Path | Page | Roles | Title |
|---|---|---|---|
| `/admin` | redirect to the first section the admin can see (dashboard when `ROLE_VIEW_REPORTS`) | — | — |
| `/admin/painel` | `DashboardPage` | `ROLE_VIEW_REPORTS` | `Painel` |
| `/admin/produtos`, `/admin/produtos/novo`, `/admin/produtos/:id` | list, form | see table | `Produtos`, `Novo produto`, `Editar produto` |
| `/admin/categorias`, `/admin/categorias/nova`, `/admin/categorias/:id` | list, form | | `Categorias` … |
| `/admin/clientes`, `/admin/clientes/:id` | list, detail | `ROLE_SEARCH_CLIENT` | `Clientes`, `Cliente` |
| `/admin/pedidos`, `/admin/pedidos/:id` | list, detail | `ROLE_SEARCH_ORDER` | `Pedidos`, `Pedido` |
| `/admin/cupons`, `/admin/cupons/novo`, `/admin/cupons/:id` | list, form | `ROLE_SEARCH_COUPON` | `Cupons` … |
| `/admin/avaliacoes` | moderation | — | `Avaliações` |
| `/admin/administradores`, `/admin/administradores/novo`, `/admin/administradores/:id` | list, form | `ROLE_SEARCH_ADMINISTRATOR` | `Administradores` … |

## Review Focus

- **Admin without a permission** (e.g. only `ROLE_SEARCH_ORDER`): the nav shows only the sections they can see, `/admin` redirects to the first one, a typed URL of a hidden section goes to `/nao-autorizado`, and no change button renders. Tests in Task 1 and in each section.
- **Invalid status transition** (e.g. order `DELIVERED` → `SHIPPED`): the status dialog only offers the allowed targets; if the API still answers `400`, its `userMessage` appears in the dialog. Test in Task 8.
- **Image upload limits:** a non-WebP file or a file over 5 MB is refused on the client with a message, and a `413` from the API shows "A imagem passa de 5 MB." Test in Task 5.
- **PDF error:** when `GET /reports/sales/pdf` fails, the blob body is JSON; it is read as text and its `userMessage` shown. Test in Task 11.
- **Period over 366 days or `from` after `to`** on the dashboard: refused on the client before any request. Test in Task 11.

---

## File Structure

```
src/app/admin/
  admin.routes.ts, admin-shell.component.*           # side nav grouped by section, gated by permissions
  admin.models.ts                                     # admin-only shapes and status label maps
  shared/data-table.component.*, paginator.component.*, status-dialog.component.*, admin-filters.ts
  products/admin-product.service.ts, products.page.*, product-form.page.*, spec-editor.component.*,
           gallery-manager.component.*, status-history-dialog.component.*
  categories/category-admin.service.ts, categories.page.*, category-form.page.*
  clients/client-admin.service.ts, clients.page.*, client-detail.page.*
  orders/order-admin.service.ts, orders.page.*, order-detail.page.*
  coupons/coupon-admin.service.ts, coupons.page.*, coupon-form.page.*
  reviews/review-admin.service.ts, reviews.page.*
  administrators/administrator.service.ts, administrators.page.*, administrator-form.page.*
  dashboard/report.service.ts, dashboard.page.*, sales-chart.component.*
```

---

### Task 1: Admin shell, routing and the shared table (sonnet)

**Files:**
- Create: `src/app/admin/admin.routes.ts`, `admin-shell.component.*`, `admin.models.ts`, `shared/data-table.component.*`, `shared/paginator.component.*`, `shared/status-dialog.component.*`, `shared/admin-filters.ts` (+ specs)
- Modify: `src/app/app.routes.ts` (lazy `/admin` with `adminGuard`), `src/app/core/layout/header.component.*` (administrator menu gets "Painel" → `/admin`; the header hides cart links for admins already)

**Interfaces:**
- Produces: `AdminSection { path: string; label: string; roles: string[] }` and `ADMIN_SECTIONS` in the order Painel, Pedidos, Produtos, Categorias, Clientes, Cupons, Avaliações, Administradores (`roles: []` = any admin). The shell lists the sections where `hasPermission(...roles)` (or roles empty); `/admin` redirects to the first visible one.
- Produces: `<am-data-table [columns]="Column<T>[]" [rows]="T[]" [loading]="boolean" [emptyText]="string" (rowClick)="T">` with `Column<T> { key: string; header: string; cell: (row: T) => string; align?: 'start' | 'end'; width?: string }` and an optional `<ng-template amCell="key" let-row>` override for rich cells (actions, links). Sticky header, first column sticky under 1024 px, row hover, keyboard: rows with `rowClick` are focusable and open on Enter.
- Produces: `<am-paginator [page]="Page<unknown>['page']" (pageChange)="number">` ("Página 2 de 9 · 214 resultados", previous/next, hidden with one page).
- Produces: `StatusDialogComponent` opened with `{ title: string; options: { value: string; label: string }[]; current?: string }`, returns `{ status: string; notes: string } | undefined`; notes required ≤255; shows an `error` input message when the caller passes one back (use `DialogRef` + a `setError(message)` method).
- Produces: `readListQuery(route): { page: number; [filter: string]: string | number }` and `writeListQuery(router, query)` in `admin-filters.ts` (empty values are dropped from the URL).

- [ ] **Step 1: Failing tests:** an admin with only `ROLE_SEARCH_ORDER` sees only "Pedidos" in the nav and `/admin` redirects to `/admin/pedidos`; data table renders headers/cells and `emptyText`; Enter on a row emits `rowClick`; paginator emits `pageChange(1)` on "Próxima"; status dialog cannot submit without notes.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS (suite + build).
- [ ] **Step 5: Commit.** `feat(admin): add admin shell, data table, paginator and status dialog`.

### Task 2: Admin data services (haiku)

**Files:** Create every `*.service.ts` listed in File Structure (+ one spec each) and the admin shapes in `admin.models.ts`.

**Interfaces (shapes copied from the records):**
- `ProductRequest { name; description?: string; longDescription?: string; price: number; categoryIds: number[]; stockQuantity?: number | null; specs: ProductSpec[] }`; `ProductStatusRequest { status: ProductStatus; notes }`; `ProductStatusChange { id; previousStatus: ProductStatus | null; newStatus; changedById: number | null; changedByName: string | null; notes: string | null; updateTime }`.
- `CategoryRequest { name; description?: string; group: CategoryGroup; displayOrder?: number | null; specTemplate?: string[] }`.
- `Client { id; name; email; status: 'ACTIVE' | 'INACTIVE' | 'BLOCKED'; deactivatedAt; anonymizedAt; createdAt; updatedAt }`, `ClientStatusChange` (same shape as product's with `ClientStatus`).
- `OrderStatusChangeAdmin` = `OrderStatusChange` + `id`, `changedById`, `changedByName`.
- `Coupon { id; code; type: 'PERCENTAGE' | 'FIXED_VALUE'; value; startDate; expirationDate; maxUsage; currentUsage; active }`, `CouponRequest { code; type; value; startDate; expirationDate; maxUsage }` (dates `yyyy-MM-dd`).
- `Administrator { id; name; email; status: 'ACTIVE' | 'INACTIVE'; superAdmin: boolean; createdAt; updatedAt }`, `AdministratorCreateRequest { name; email; password; superAdmin?: boolean }`, `AdministratorUpdateRequest { name; email; superAdmin?: boolean }`.
- `SalesByDay { day; orders; total }`, `SalesByCategory { categoryId; categoryName; quantity; total }`, `SalesByProduct { productId; productName; quantity; total }`.
- Label maps: `PRODUCT_STATUS_LABELS` (`ACTIVE: 'Ativo'`, `INACTIVE: 'Inativo'`, `OUT_OF_STOCK: 'Esgotado'`), `CLIENT_STATUS_LABELS` (`ACTIVE: 'Ativo'`, `INACTIVE: 'Desativado'`, `BLOCKED: 'Bloqueado'`), `COUPON_TYPE_LABELS` (`PERCENTAGE: 'Percentual'`, `FIXED_VALUE: 'Valor fixo'`), `PAYMENT_STATUS_LABELS` (`PENDING: 'Pendente'`, `APPROVED: 'Aprovado'`, `DECLINED: 'Recusado'`, `REFUNDED: 'Estornado'`). Order labels reuse `ORDER_STATUS_LABELS`.
- `ADMIN_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]>` = `AWAITING_PAYMENT: ['CANCELLED']`, `PAID: ['SHIPPED','CANCELLED']`, `SHIPPED: ['DELIVERED','CANCELLED']`, `DELIVERED: []`, `RETURN_REQUESTED: ['RETURNED','DELIVERED']`, `RETURNED: []`, `CANCELLED: []` (PAID comes only from payment confirmation; RETURN_REQUESTED only from the client).

**Interfaces (services; lists take `(filter, page, size = 20)` and send `sort` where noted):**
- `AdminProductService`: `search({name?, categoryId?, status?}, page)` (`GET /products` full format, `sort=name`), `get(id)`, `create(body)`, `update(id, body)`, `remove(id)`, `changeStatus(id, body)`, `history(id)`, `addImage(id, file: File, altText?: string)` (multipart `file` + `altText`), `removeImage(id, imageId)`, `reorderImages(id, imageIds: number[])` (`PUT /products/{id}/images/order {imageIds}`).
- `CategoryAdminService`: `list()` (`GET /categories?sort=group,displayOrder`, unwrap), `get`, `create`, `update`, `remove`, `specTemplate(id): Observable<string[]>`.
- `ClientAdminService`: `search({name?, email?, status?}, page)`, `get`, `addresses(id)`, `phones(id)`, `changeStatus(id, {status, notes})`, `history(id)`.
- `OrderAdminService`: `search({status?, clientId?, from?, to?}, page)` (`sort=createdAt,desc`), `get`, `changeStatus(id, {status, notes})`, `history(id)`, `payments(orderId)` (unwrap), `confirmPayment(paymentId)` (`POST /payments/{id}/confirm`).
- `CouponAdminService`: `search({code?, active?, validOn?}, page)`, `get`, `create`, `update`, `remove`, `setActive(id, active: boolean)` (`PUT /coupons/{id}/active`, the body is the bare JSON boolean `true`/`false` with `Content-Type: application/json`, answers `204`).
- `ReviewAdminService`: `forProduct(productId, page)` (`GET /products/{id}/reviews?sort=createdAt,desc`), `remove(id, reason)` (`DELETE /reviews/{id}` with body `{reason}` — `http.delete(url, { body })`).
- `AdministratorService`: `search(page)`, `get`, `create`, `update`, `deactivate(id)` (`DELETE`), `reactivate(id)`.
- `ReportService`: `byDay(from?, to?)`, `byCategory(from?, to?)`, `byProduct(from?, to?)`, `pdf(from?, to?): Observable<{ blob: Blob; fileName: string }>` (`responseType: 'blob'`, `observe: 'response'`, file name from `Content-Disposition`, fallback `sales.pdf`), and `readBlobError(error: HttpErrorResponse): Promise<string[]>` (blob → text → JSON → `userMessage`s).

- [ ] **Step 1:** One spec per service asserting method, URL, query and body for every method (incl. multipart field names, the DELETE body, the blob file name parse and the blob error read).
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit.** `feat(admin): add admin data services and models`.

### Task 3: Products list, status and history (sonnet)

**Files:** `src/app/admin/products/products.page.*`, `status-history-dialog.component.*` (+ specs); routes in `admin.routes.ts`.

**Interfaces:**
- Consumes: `AdminProductService`, `CategoryService` (`types()`, `technologies()`), `DataTableComponent`, `PaginatorComponent`, `StatusDialogComponent`, list query helpers.
- Produces: `ProductsPage` — filters: name (debounced 300 ms), type, technology, status (`Todos`, `Ativo`, `Inativo`, `Esgotado`); columns: thumbnail (cover or the symbol), Nome, Tipo, Preço, Estoque ("—" when null), Status, actions ("Editar", "Status", "Histórico"). "Novo produto" button top right. Row click opens the form.
- Produces: `StatusHistoryDialogComponent` with data `{ title: string; changes: { previousStatus: string | null; newStatus: string; changedByName: string | null; notes: string | null; updateTime: string }[]; labels: Record<string, string> }` — reused by clients and orders.

- [ ] **Step 1: Failing tests:** filters write query params and request `GET /products?name=…&status=INACTIVE&page=0&size=20&sort=name`; "Status" opens the dialog with the two other statuses and sends `PUT /products/{id}/status {status, notes}`; the history dialog lists changes newest first with "por {changedByName}"; without `ROLE_REGISTER_PRODUCT` there is no "Novo produto" nor "Status".
- [ ] **Step 2–4:** Run → FAIL, implement, run → PASS.
- [ ] **Step 5: Commit.** `feat(admin): add product list with status changes and history`.

### Task 4: Product form with the spec editor (sonnet)

**Files:** `src/app/admin/products/product-form.page.*`, `spec-editor.component.*` (+ specs).

**Interfaces:**
- Produces: `ProductFormPage` (`/admin/produtos/novo` and `/admin/produtos/:id`): name (2–150), description (≤255, "Frase curta mostrada sob o nome"), longDescription (≤5000, textarea with counter), price (> 0, 2 decimals), stockQuantity (optional, ≥ 0, empty = sem controle de estoque), type (single select of `VEHICLE_TYPE` categories, required) + technologies (checkboxes of `TECHNOLOGY` categories), `categoryIds` = type + technologies. Save → `create`/`update` → toast "Produto salvo." → on create, navigate to `/admin/produtos/:newId` so the gallery (Task 5) and reviews link appear. "Excluir produto" (danger confirm) with `ROLE_REMOVE_PRODUCT` → list. Leaving with unsaved changes asks "Descartar alterações?" (`canDeactivate`).
- Produces: `<am-spec-editor [formArray]="FormArray<FormGroup<{label, value}>>">` — rows label (≤60) + value (≤100), add ("Adicionar linha"), remove, move up/down (and CDK drag handle), max 30 rows ("Limite de 30 linhas."). When the type changes on a product with no specs yet, it pre-fills labels from `specTemplate(typeId)`; with specs already present it asks "Trocar a ficha pelo modelo de {tipo}?" first.

- [ ] **Step 1: Failing tests:** create sends exactly the `ProductRequest` fields with `categoryIds` = type + techs and `specs` in row order; choosing a type on an empty sheet calls `GET /categories/{id}/spec-template` and fills labels; a 31st row is refused; price `0` is invalid; dirty form asks before leaving.
- [ ] **Step 2–4.** **Step 5: Commit.** `feat(admin): add product form with spec editor`.

### Task 5: Gallery manager (sonnet)

**Files:** `src/app/admin/products/gallery-manager.component.*` (+ spec); used inside `ProductFormPage` in edit mode.

**Interfaces:**
- Produces: `<am-gallery-manager [productId]="number" [images]="ProductImage[]" (changed)="ProductImage[]">` — grid of thumbnails ordered by `position`, first one marked "Capa"; drop zone + "Enviar imagens" (multiple, accept `image/webp`); per file: refuse non-WebP ("Envie a imagem em WebP.") and > 5 MB ("A imagem passa de 5 MB.") before upload; optional alt text per image (≤150) set before sending; uploads one at a time with progress text "Enviando 2 de 3…"; `413` → "A imagem passa de 5 MB."; delete with confirm; reorder by CDK drag-drop (and keyboard buttons "Mover para a esquerda/direita") → `reorderImages` with the full id list; failures roll the order back.

- [ ] **Step 1: Failing tests:** a `.png` and a 6 MB WebP are refused without requests; a valid file posts multipart with `file` and `altText`; drag from index 2 to 0 sends `{imageIds:[c,a,b]}`; a failed reorder restores the previous order.
- [ ] **Step 2–4.** **Step 5: Commit.** `feat(admin): add product gallery upload and ordering`.

### Task 6: Categories (sonnet)

**Files:** `src/app/admin/categories/categories.page.*`, `category-form.page.*` (+ specs).

**Interfaces:**
- Produces: `CategoriesPage` — two tables, "Tipos de veículo" and "Tecnologias", ordered by `displayOrder`; columns Nome, Ordem, Descrição, actions.
- Produces: `CategoryFormPage` — name (2–100), description (≤255), group (radio, required; locked on edit), displayOrder (≥ 0), and for `VEHICLE_TYPE` the spec template as an ordered list of labels (≤30, each ≤60; reuse the row/move pattern of the spec editor with label only). Delete with confirm; a `409`/`400` (category in use, duplicated name) shows the API message.

- [ ] **Step 1: Failing tests:** form sends `{name, description, group, displayOrder, specTemplate}`; template hidden for `TECHNOLOGY` and not sent; duplicated-name `409` shows the message.
- [ ] **Step 2–4.** **Step 5: Commit.** `feat(admin): add category management with spec templates`.

### Task 7: Clients (sonnet)

**Files:** `src/app/admin/clients/clients.page.*`, `client-detail.page.*` (+ specs).

**Interfaces:**
- Produces: `ClientsPage` — filters name, email, status; columns Nome, E-mail, Status, Cliente desde (`dd/MM/yyyy`).
- Produces: `ClientDetailPage` (master-detail): data panel (name, e-mail, status, created, deactivated/anonymized dates when present), "Endereços" and "Telefones" panels (read-only lists), "Pedidos deste cliente" link to `/admin/pedidos?clientId={id}`, "Histórico de status" (inline list), and with `ROLE_BLOCK_CLIENT` the button "Bloquear cliente" (`ACTIVE`) or "Desbloquear cliente" (`BLOCKED`) → status dialog with notes → reload. `INACTIVE` clients show "Conta desativada pelo cliente." and no status button.

- [ ] **Step 1: Failing tests:** blocking sends `PUT /clients/{id}/status {status:'BLOCKED', notes}`; an `INACTIVE` client has no status button; the orders link carries `clientId`.
- [ ] **Step 2–4.** **Step 5: Commit.** `feat(admin): add client list and detail with blocking`.

### Task 8: Orders and PIX confirmation (sonnet)

**Files:** `src/app/admin/orders/orders.page.*`, `order-detail.page.*` (+ specs).

**Interfaces:**
- Produces: `OrdersPage` — filters status, client id (prefilled from the query), from/to dates; columns Nº, Cliente, Status, Total, Criado em.
- Produces: `OrderDetailPage` — items, totals, coupon, delivery address, client link; "Pagamentos" panel (method, status label, amount, date, `transactionCode` for PIX) where a `PENDING` PIX has "Confirmar recebimento" (`ROLE_UPDATE_ORDER_STATUS`, confirm dialog "Confirmar que o PIX de R$ X foi recebido?") → `confirmPayment` → reload order and payments; "Alterar status" opens the status dialog with `ADMIN_ORDER_TRANSITIONS[status]` (button hidden when the list is empty); a `400` keeps the dialog open with the API message; history list with "por {admin}".
- Show the payment deadline for `AWAITING_PAYMENT` with `paymentDeadline()` from `src/app/shared/deadline.ts`.

- [ ] **Step 1: Failing tests:** a `SHIPPED` order offers exactly `Entregue` and `Cancelado`; a `DELIVERED` order shows no "Alterar status"; a `400` keeps the dialog open with the message; confirming a pending PIX posts `/payments/{id}/confirm` and reloads.
- [ ] **Step 2–4.** **Step 5: Commit.** `feat(admin): add order management and pix confirmation`.

### Task 9: Coupons and review moderation (sonnet)

**Files:** `src/app/admin/coupons/coupons.page.*`, `coupon-form.page.*`, `src/app/admin/reviews/reviews.page.*` (+ specs).

**Interfaces:**
- Produces: `CouponsPage` — filters code, active (Todos/Ativos/Inativos), valid on date; columns Código, Tipo, Valor ("10%" or "R$ 500.000"), Validade ("01/12/2026 a 31/12/2026"), Uso ("3 de 50"), Ativo (toggle with `ROLE_REGISTER_COUPON`, confirm on deactivate).
- Produces: `CouponFormPage` — code (`/^[A-Za-z0-9_-]{3,30}$/`, uppercased on blur), type, value (> 0; ≤ 100 when percentage), start/expiration dates (expiration ≥ start), maxUsage (> 0). Delete with `ROLE_REMOVE_COUPON`.
- Produces: `ReviewsPage` (moderation) — product picker (search by name using `AdminProductService.search`), then that product's reviews (author full name for admins, stars, comment, date) with "Remover" (`ROLE_MODERATE_REVIEW`) → dialog with required "Motivo" (≤255) → `remove(id, reason)` → reload.

- [ ] **Step 1: Failing tests:** percentage 120 is invalid; expiration before start is invalid; the active toggle sends `PUT /coupons/{id}/active`; removing a review sends `DELETE /reviews/{id}` with `{reason}` and needs the reason.
- [ ] **Step 2–4.** **Step 5: Commit.** `feat(admin): add coupons and review moderation`.

### Task 10: Administrators (sonnet)

**Files:** `src/app/admin/administrators/administrators.page.*`, `administrator-form.page.*` (+ specs).

**Interfaces:**
- Produces: `AdministratorsPage` — columns Nome, E-mail, Perfil ("Super administrador" / "Administrador"), Status ("Ativo"/"Desativado"), actions. Write actions only when the token has `ROLE_SUPER_ADMINISTRATOR` plus the register/remove role; "Desativar" (danger confirm) / "Reativar"; an admin cannot deactivate themselves (button hidden for `profile().id`).
- Produces: `AdministratorFormPage` — create: name, e-mail, password (`PASSWORD_VALIDATORS`), "Super administrador" checkbox; edit: name, e-mail, super checkbox (no password).

- [ ] **Step 1: Failing tests:** a non-super admin sees the list without write buttons; create sends `{name, email, password, superAdmin}`; edit sends no password; own row has no "Desativar".
- [ ] **Step 2–4.** **Step 5: Commit.** `feat(admin): add administrator management`.

### Task 11: Dashboard, charts, report by product and PDF (sonnet)

**Files:** `src/app/admin/dashboard/dashboard.page.*`, `sales-chart.component.*` (+ specs); `package.json` (`chart.js`).

**Interfaces:**
- Produces: `DashboardPage` — period picker (from/to dates, presets "Este mês", "Últimos 30 dias", "Este ano"; default = API default: day 1 of the month to today) validated on the client (`from` ≤ `to`, ≤ 366 days, message "Escolha um período de até 366 dias."); totals row (Faturamento = sum of by-day totals, Pedidos = sum of orders, Ticket médio); line chart "Vendas por dia" (total per day); donut "Vendas por categoria"; table "Vendas por produto" (Produto, Quantidade, Total) sorted by total desc; "Baixar PDF" → `ReportService.pdf` → download via an object URL and `<a download>`; on error show the messages from `readBlobError`.
- Produces: `<am-sales-chart [type]="'line' | 'doughnut'" [labels]="string[]" [values]="number[]" [ariaLabel]="string">` wrapping Chart.js (registered components only: line, doughnut, linear/category scales, tooltip), themed with the palette: gold line `#CFAE5E` with a soft gold-to-transparent fill, grid lines `rgba(250,250,250,.08)`, Jost labels, BRL tooltip; donut slices from gold/navy/white derivatives; destroyed on component destroy; `chart.js` imported only in this lazy chunk. Also renders a visually hidden table of the same data for screen readers.

- [ ] **Step 1: Failing tests:** an 400-day range makes no request and shows the message; the three report requests carry `from`/`to`; totals sum correctly; a PDF error with a JSON blob shows its `userMessage`; the download uses the file name from `Content-Disposition`.
- [ ] **Step 2: Run** → FAIL. **Step 3:** `npm install chart.js@^4` and implement. **Step 4: Run** → PASS; `npx ng build` initial bundle stays under 500 kB.
- [ ] **Step 5: Commit.** `feat(admin): add sales dashboard with charts and pdf export`.

### Task 12: README and admin route map (haiku)

**Files:** `README.md` (Portuguese, the user's voice).

- [ ] **Step 1:** Add the admin routes to the "Telas" section (one line each) and a short "Painel administrativo" paragraph saying the sections depend on the administrator's permissions.
- [ ] **Step 2:** Run the suite and the build once → green.
- [ ] **Step 3: Commit.** `docs: document the admin panel in the readme`.
