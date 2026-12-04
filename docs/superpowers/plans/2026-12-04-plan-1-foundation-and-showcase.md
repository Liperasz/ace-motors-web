# Ace Motors Web — Plan 1: Foundation and Showcase — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Scaffold the Angular app with its design system, HTTP/auth core and login, and ship the public showcase: home corridor, catalog of vitrines and the vehicle page.

**Architecture:** Angular 22 standalone app, signals, lazy feature route files, and hand-made SCSS components (Angular CDK for behavior only). The access token lives in memory inside `AuthService`. A functional interceptor adds the Bearer header and does one shared refresh on `401`. Backend changes 01, 03 and 06 are detected at runtime from the response shape, and the documented fallbacks run until they land.

**Tech Stack:** Angular 22 (CLI 22.3), Angular CDK 22, SCSS, GSAP 3.15, Lenis 1.3, @fontsource/bodoni-moda 5.3, @fontsource/jost 5.3, Vitest (CLI default runner), Nginx (deploy).

**Spec:** `docs/superpowers/specs/2026-12-04-ace-motors-web-design.md` (read sections 3, 5, 6.1, 7 and 8 before any task).

**Later plans:** Plan 2 covers register, password recovery, cart, checkout, orders and account. Plan 3 covers the admin panel. The "Avaliar" / "Editar" review actions (they need delivered order items) belong to Plan 2's orders work. This plan only touches what they need from it through the Interfaces blocks.

## Global Constraints

- Dark-only site; base background `#121212`, text `#FAFAFA`, deep blue `#0A1930`, gold text gradient `linear-gradient(100deg,#8C6A2B 0%,#E9D08C 35%,#B8913F 55%,#F3E1A6 75%,#9C7A35 100%)`, gold line `#CFAE5E`, logo tongue `#1B2A4E`.
- Fonts: Bodoni Moda (names, prices, spec numbers, editorial text), Jost 300/400 (everything else), both self-hosted via @fontsource.
- No Angular Material, no PrimeNG, no Bootstrap/Tailwind. No all-caps labels, no eyebrows, no single-word accent in headlines.
- Gold is never a large fill.
- UI copy is in Brazilian Portuguese. Code, file names and comments are in English.
- Access token in memory only, never `localStorage`.
- `withCredentials: true` on `/oauth/token` and `/oauth/revoke`. Both carry `Authorization: Basic base64("angular:" + environment.clientSecret)`.
- Request bodies carry only the fields of the API `Request` record.
- API errors are `[{ userMessage, developerMessage }]`; show `userMessage`.
- Lists are `{ content, page: { size, number, totalElements, totalPages } }`; max `size` is 2000.
- Image URLs are relative: display `${environment.apiUrl}${url}`.
- Money is rendered with `currency:'BRL'` in locale `pt-BR` with no cents (`R$ 25.000.000`); dates are converted from UTC.
- `prefers-reduced-motion: reduce` disables GSAP timelines and Lenis. Content is never hidden waiting for an animation.
- Commits: conventional style, no `Co-Authored-By` trailer.

## Review Focus

- **Product with no image** (all 14 seeded products today): every stage, tile and gallery shows the empty stage with the logo symbol, never a broken `<img>`.
- **API down or 5xx on the home or catalog:** an inline message in the stage voice plus a "Tentar novamente" action, never a blank page.
- **Expired access token while browsing a public page:** public GETs work with no token. A `401` on a public request must not redirect to login.
- **Two requests getting `401` at the same time:** exactly one `/oauth/token` refresh call, and both requests retried.
- **Unknown or inactive product id (`/colecao/999`):** a `404` from the API shows the not-found page, not an empty vehicle page.

---

## File Structure

```
src/
  main.ts, index.html, styles.scss
  environments/environment.ts, environment.prod.ts
  styles/_tokens.scss, _typography.scss, _base.scss, _motion.scss
  app/
    app.config.ts, app.routes.ts, app.ts (shell: header + router-outlet + footer + toasts)
    core/
      api/api.models.ts            # Page<T>, ApiError, shared enums
      api/api-url.ts               # apiUrl(), imageUrl()
      auth/auth.service.ts, auth.models.ts, auth.interceptor.ts, auth.guards.ts, auth.initializer.ts
      errors/error-handler.service.ts
      toast/toast.service.ts, toast-outlet.component.ts
      layout/header.component.ts, footer.component.ts
      pages/not-found.page.ts, not-authorized.page.ts
      title/page-title.strategy.ts
      motion/motion.service.ts
    shared/
      stage/stage.component.ts     # beam + floor light + image or logo symbol
      field-error/field-error.component.ts
    catalog/
      catalog.models.ts, category.service.ts, product.service.ts
      catalog.routes.ts, catalog.page.ts, filter-bar.component.ts, vitrine-grid.component.ts, vitrine-layout.ts
    product/
      product.routes.ts, product.page.ts, spec-band.component.ts, gallery.component.ts, reviews.component.ts, buy-bar.component.ts
      cart-api.service.ts
    showcase/
      showcase.routes.ts, home.page.ts, corridor.component.ts, corridor.ts (pure grouping logic), category-rail.component.ts
    auth/
      auth.routes.ts, login.page.ts
public/brand/ (site-recolored SVGs), public/favicon.svg
docs/image-prompt-guide.md
Dockerfile, nginx.conf, .dockerignore
```

---

### Task 1: Scaffold, brand assets and tokens

**Files:**
- Create: Angular workspace in the repo root (keep `docs/`, `brand/`), `src/styles/_tokens.scss`, `_typography.scss`, `_base.scss`, `_motion.scss`, `public/brand/*.svg`, `public/favicon.svg`, `src/environments/*`
- Modify: `.gitignore` (add `.superpowers/`), `src/styles.scss`, `src/index.html`, `angular.json` (port 4200, environments file replacement)

**Interfaces:**
- Produces: CSS custom properties `--ink #121212`, `--paper #FAFAFA`, `--deep #0A1930`, `--gold` (the gradient), `--gold-line #CFAE5E`, `--tongue #1B2A4E`, `--font-display 'Bodoni Moda'`, `--font-text 'Jost'`. Utility class `.gold-text` (gradient via `background-clip: text`). Global `:focus-visible` outline `1px solid var(--gold-line)` with offset 3px.
- Produces: `environment = { production: boolean, apiUrl: 'http://localhost:8080', clientSecret: string }` (the dev secret is the API's `OAUTH_ANGULAR_SECRET`; read it from `../ace-motors/.env` at implementation time, never commit a production secret).

- [ ] **Step 1:** `git init` the repo root. Run `npx @angular/cli@22 new ace-motors-web --directory . --style scss --routing --ssr false --skip-git`. Then `npm i @angular/cdk@22 gsap@3 lenis@1 @fontsource/bodoni-moda@5 @fontsource/jost@5`.
- [ ] **Step 2:** Run `npx ng generate environments`. Fill both files per the Interfaces block (prod `apiUrl` is a placeholder `https://api.acemotors.example`).
- [ ] **Step 3:** Create `public/brand/` from `brand/`. Copy `04-logo-horizontal-dark.svg`, `06-wordmark-only-dark.svg`, `11-symbol-only-dark.svg` and `09-favicon.svg`, replacing `#3B82F6`→`#1B2A4E` and `#F8FAFC`→`#FAFAFA`. In the horizontal logo, replace the divider stroke `#2A364F`→`#CFAE5E`. Copy the recolored favicon to `public/favicon.svg` and link it in `index.html` (`type="image/svg+xml"`). Do not modify `brand/`.
- [ ] **Step 4:** Write the four style partials.
  - Import fonts in `styles.scss` (`@fontsource/bodoni-moda/400.css`, `/400-italic.css`, `@fontsource/jost/300.css`, `/400.css`).
  - Body background `--ink` with a fixed top radial penumbra `radial-gradient(120% 60% at 50% 0%, rgba(10,25,48,.9), transparent 70%)`.
  - Type scale: modular, ratio 1.333 from 16px. Display sizes use `clamp()`; the hero name is `clamp(48px, 8vw, 104px)` with line-height .9 and letter-spacing −0.02em.
  - `_motion.scss`: a `prefers-reduced-motion` block that zeroes transitions.
  - `lang="pt-BR"` on `<html>`.
- [ ] **Step 5: Verify.** Run `npx ng build`. Expected: build succeeds. Run `npx ng test --watch=false`. Expected: the default spec passes.
- [ ] **Step 6: Commit.** Run `git add -A && git commit -m "chore: scaffold Angular app with design tokens and brand assets"`.

### Task 2: API models, error handler and toasts

**Files:**
- Create: `src/app/core/api/api.models.ts`, `api-url.ts`, `src/app/core/errors/error-handler.service.ts`, `src/app/core/toast/toast.service.ts`, `toast-outlet.component.ts`
- Test: `error-handler.service.spec.ts`, `api-url.spec.ts`

**Interfaces:**
- Produces:
  - `interface Page<T> { content: T[]; page: { size: number; number: number; totalElements: number; totalPages: number } }`
  - `interface ApiError { userMessage: string; developerMessage?: string }`
  - `apiUrl(path: string): string` (prefixes `environment.apiUrl`) and `imageUrl(path: string | null | undefined): string | null`
  - `ErrorHandlerService.messages(error: unknown): string[]`
  - `ErrorHandlerService.handle(error: unknown): void`: toasts the first message.
  - `ToastService.show(message: string, kind: 'info' | 'error' = 'info'): void`
  - `ToastService.toasts: Signal<Toast[]>`, where `Toast = { id: number; message: string; kind: 'info' | 'error' }`
  - `ToastOutletComponent` (`<am-toast-outlet>`): auto-dismiss after 5 s, `role="status"` / `aria-live="polite"`.

- [ ] **Step 1: Write the failing tests.**
  - `messages()` returns every `userMessage` from `HttpErrorResponse{ status:400, error:[{userMessage:'Nome é obrigatório'},{userMessage:'E-mail inválido'}] }`.
  - It returns `['Sem conexão com a Ace Motors. Tente novamente em instantes.']` for `status 0`.
  - It returns `['Você não tem permissão para fazer isso.']` for a 403 with no body.
  - It returns `['Algo deu errado do nosso lado. Tente novamente.']` for a 500 with no list body.
  - `imageUrl(null)` → `null`; `imageUrl('/uploads/products/x.webp')` → `'http://localhost:8080/uploads/products/x.webp'`.
- [ ] **Step 2: Run them to see them fail.** Run `npx ng test --watch=false`. Expected: FAIL, the modules are not found.
- [ ] **Step 3:** Implement the Interfaces above. Use the copy strings exactly as in the tests.
- [ ] **Step 4: Run the tests again.** Expected: PASS.
- [ ] **Step 5: Commit.** Run `git commit -am "feat(core): add API models, error handler and toasts"` (add the new files first).

### Task 3: AuthService, interceptor, initializer and guards

**Files:**
- Create: `src/app/core/auth/auth.models.ts`, `auth.service.ts`, `auth.interceptor.ts`, `auth.initializer.ts`, `auth.guards.ts`
- Modify: `src/app/app.config.ts`
- Test: `auth.service.spec.ts`, `auth.interceptor.spec.ts`, `auth.guards.spec.ts`

**Interfaces:**
- Produces:
  - `interface Profile { id: number; name: string; email: string; userType: 'CLIENT' | 'ADMINISTRATOR'; status: 'ACTIVE' | 'INACTIVE' | 'BLOCKED' | null; deactivatedAt: string | null; createdAt: string; updatedAt: string }`
  - `AuthService`:
    - `profile: Signal<Profile | null>`, `isLoggedIn: Signal<boolean>`, `authorities: Signal<string[]>` (decoded from the JWT `authorities` claim with `atob` on the payload; no JWT library)
    - `accessToken(): string | null`
    - `login(email: string, password: string): Promise<Profile>`: token, then `GET /me`
    - `refresh(): Promise<boolean>`: shared in-flight promise, so concurrent callers make one HTTP call
    - `logout(): Promise<void>`: `POST /oauth/revoke`, then clear state
    - `hasPermission(...roles: string[]): boolean` (any of them)
  - `authInterceptor: HttpInterceptorFn`. Rules:
    - Adds Bearer only when a token exists and the URL starts with `environment.apiUrl` and is not `/oauth/*`.
    - On `401` for a request that carried a token: `refresh()`; on success retry once with the new token; on failure clear state and navigate to `/entrar?redirect=<current url>`.
    - A `401` on a request sent without a token passes through untouched.
    - `403` is never refreshed.
  - `provideAuthInitializer()`: `provideAppInitializer` calling `refresh()` and then `GET /me` when it succeeds; it never throws.
  - Guards (`CanActivateFn`):
    - `authGuard`: redirects to `/entrar?redirect=`.
    - `clientGuard` and `adminGuard`: check `userType`; redirect to `/nao-autorizado`.
    - `permissionGuard`: reads `route.data['roles']: string[]`.
- Consumes: `apiUrl()`, `environment.clientSecret`.

- [ ] **Step 1: Write the failing tests** (use `provideHttpClientTesting` and `HttpTestingController`).
  - `login` posts form-encoded `grant_type=password&username=…&password=…` to `/oauth/token` with `withCredentials === true` and the header `Authorization: 'Basic ' + btoa('angular:' + secret)`, then GETs `/me`. `isLoggedIn()` becomes true.
  - Two `refresh()` calls made together produce exactly one `/oauth/token` request.
  - The interceptor retries a `401` GET once with the new token after a successful refresh.
  - When the refresh fails with 400, it navigates to `/entrar` with a `redirect` query param.
  - A public GET with no token that gets `401` triggers no `/oauth/token` request.
  - A `403` triggers no refresh.
  - `permissionGuard` with `data.roles=['ROLE_REGISTER_PRODUCT']` allows only a user whose `authorities` contains it.
- [ ] **Step 2: Run them to see them fail.** Run `npx ng test --watch=false`. Expected: FAIL.
- [ ] **Step 3:** Implement the Interfaces. Register in `app.config.ts`:
  - `provideHttpClient(withInterceptors([authInterceptor]))`
  - `provideAuthInitializer()`
  - `{ provide: LOCALE_ID, useValue: 'pt-BR' }`, with `registerLocaleData(localePt)`
  - `{ provide: DEFAULT_CURRENCY_CODE, useValue: 'BRL' }`
- [ ] **Step 4: Run the tests again.** Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add -A && git commit -m "feat(core): add in-memory auth with refresh, interceptor and guards"`.

### Task 4: Shell, routes, pages, title and login

**Files:**
- Create: `src/app/core/layout/header.component.ts`, `footer.component.ts`, `src/app/core/pages/not-found.page.ts`, `not-authorized.page.ts`, `src/app/core/title/page-title.strategy.ts`, `src/app/auth/auth.routes.ts`, `login.page.ts`, `src/app/shared/field-error/field-error.component.ts`
- Modify: `src/app/app.ts`, `app.routes.ts`, `app.config.ts`
- Test: `app.routes.spec.ts`, `login.page.spec.ts`, `page-title.strategy.spec.ts`

**Interfaces:**
- Produces routes (all feature routes lazy via `loadChildren`):
  - `''` → showcase
  - `'colecao'` → catalog
  - `'colecao/:id'` → product
  - `'entrar'` → auth (Plan 2 adds `cadastro`, `esqueci-a-senha`, `reset-password` to `auth.routes.ts`)
  - `'nao-autorizado'`, `'pagina-nao-encontrada'`, `'**'` → redirect to `pagina-nao-encontrada`
- Produces: `PageTitleStrategy` sets `"<route title> | Ace Motors"`, or `"Ace Motors"` when the route has no title.
- Produces: `FieldErrorComponent`, `<am-field-error [control]="c" error="required" text="…">`. It shows only when the control is `touched || dirty` and has that error. (Reused by Plans 2 and 3.)
- Header:
  - Horizontal logo (link to `/`) and links "Coleção", "Concierge" (`mailto:concierge@acemotors.example`) and "Carrinho" (`/carrinho`; that route is added by Plan 2).
  - When logged out, "Entrar". When logged in, the first name, with a CDK menu to "Sair" (calls `logout()`).
  - 1px bottom line `--gold-line` at 35% opacity.
- Login page `/entrar`:
  - Reactive form with e-mail (required, email) and password (required).
  - Submit label "Entrar"; on success, navigate to the `redirect` query param or `/`.
  - On `400 invalid_grant`, show the inline message "E-mail ou senha incorretos." On `429`, show the `userMessage`.
  - Links to "Criar conta" (`/entrar/cadastro`) and "Esqueci minha senha" (`/entrar/esqueci-a-senha`).

- [ ] **Step 1: Write the failing tests.**
  - Navigating to `/nada` lands on `pagina-nao-encontrada`.
  - The title for the not-found route is `"Página não encontrada | Ace Motors"`.
  - The login page calls `AuthService.login` with the form values and navigates to `/colecao` when `?redirect=/colecao`.
  - A `400` shows "E-mail ou senha incorretos."
- [ ] **Step 2: Run them to see them fail.** Expected: FAIL.
- [ ] **Step 3:** Implement. `app.ts` renders the header, `<main>` with `router-outlet`, the footer (wordmark, "© Ace Motors" and the Concierge contact) and `<am-toast-outlet>`. The not-found page uses the stage with the symbol and the copy "Este veículo saiu da nossa coleção, ou nunca esteve nela." plus a link "Ver a coleção". The not-authorized page reads "Esta área é reservada." plus a link home.
- [ ] **Step 4: Run the tests again.** Expected: PASS. Then run `npx ng serve` with the API up, log in as `ana@email.com` / `senha12345`, reload the page, and check the header still shows "Ana" (session restored by refresh).
- [ ] **Step 5: Commit.** Run `git add -A && git commit -m "feat: add app shell, routing, not-found pages and login"`.

### Task 5: Catalog data layer with runtime fallbacks

**Files:**
- Create: `src/app/catalog/catalog.models.ts`, `category.service.ts`, `product.service.ts`
- Test: `category.service.spec.ts`, `product.service.spec.ts`

**Interfaces:**
- Produces models:
  - `Category { id: number; name: string; description: string | null; group?: 'VEHICLE_TYPE' | 'TECHNOLOGY'; displayOrder?: number }`
  - `ProductStatus = 'ACTIVE' | 'INACTIVE' | 'OUT_OF_STOCK'`
  - `ProductSummary { id; name; price: number; imageUrl: string | null; coverImageUrl?: string | null; status; averageRating: number | null; reviewCount: number }`
  - `ProductImage { id: number; url: string; altText: string | null; position: number }`
  - `ProductSpec { label: string; value: string }`
  - `Product { id; name; description: string | null; longDescription?: string | null; price; imageUrl: string | null; images?: ProductImage[]; specs?: ProductSpec[]; status; stockQuantity: number | null; categories: Category[]; averageRating; reviewCount; createdAt; updatedAt }`
  - `ProductFilter { name?: string; typeId?: number; technologyId?: number; minPrice?: number; maxPrice?: number }`
  - `PublicReview { id; productId; productName; clientName; rating: number; comment: string | null; createdAt: string }`
  - `ProductReviews { productId: number; averageRating: number | null; reviews: Page<PublicReview> }`
- Produces services:
  - `CategoryService.groups(): Observable<{ types: Category[]; technologies: Category[] }>`. If any category has `group`, split by it (backend change 06). Otherwise split by `TECHNOLOGY_FALLBACK_IDS = [2, 3, 4]` (seeded Elétricos, Combustão, Híbridos; remove once 06 lands). Cached with `shareReplay(1)`.
  - `ProductService.search(filter: ProductFilter, page: number, size = 12): Observable<Page<ProductSummary>>`:
    - When the categories carry `group`, send repeated `categoryId` for type and technology, with `?summary`.
    - Fallback when both type and technology are set: request the full format with `categoryId=typeId` and `size=2000`, filter on the client by technology, then slice the page locally.
  - `ProductService.get(id: number): Observable<Product>`
  - `ProductService.all(): Observable<Product[]>`: full format, `size=2000`, for the corridor.
  - `ProductService.reviews(id: number, page: number, size = 5): Observable<ProductReviews>` (sort `createdAt,desc`)
  - Pure helpers: `coverOf(p: Product | ProductSummary): string | null`, which is `coverImageUrl` ?? `images[0].url` ?? `imageUrl`, and `galleryOf(p: Product): ProductImage[]`, which is `images` ?? a single item built from `imageUrl` ?? `[]`.

- [ ] **Step 1: Write the failing tests.**
  - `groups()` splits by `group` when present.
  - `groups()` splits by ids `[2,3,4]` when absent.
  - With groups, `search({typeId:5, technologyId:2},0)` sends `categoryId=5&categoryId=2&summary&page=0&size=12`.
  - Without groups, the same filter sends `categoryId=5&size=2000` (no summary) and returns only products whose `categories` include id 2, paged locally.
  - `coverOf` precedence follows the order above.
  - `galleryOf` returns `[]` when there is no image.
- [ ] **Step 2: Run them to see them fail.** Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4: Run the tests again.** Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add -A && git commit -m "feat(catalog): add category and product services with backend fallbacks"`.

### Task 6: Stage component and motion service

**Files:**
- Create: `src/app/shared/stage/stage.component.ts` (+ `.scss`), `src/app/core/motion/motion.service.ts`
- Test: `stage.component.spec.ts`, `motion.service.spec.ts`

**Interfaces:**
- Produces: `StageComponent`, `<am-stage [src]="string | null" [alt]="string" [size]="'hero' | 'tile' | 'thumb'" [lightUp]="boolean">`.
  - It draws the white beam (top-centre trapezoid fading down) and the warm gold floor pool (radial `#F3E1A6`, max opacity .22) in CSS/SVG.
  - Inside it goes `<img>` (`loading="lazy"` except on the hero, `decoding="async"`) when `src` resolves, otherwise `/brand/11-symbol-only-dark.svg` at 30% opacity as the empty stage.
  - An `<img>` `error` event switches to the empty stage.
  - `lightUp` runs the signature moment: beam and pool fade from 0 over 1.2 s (ease-out), then the projected `[stageTitle]` content fades and rises 12px over .6 s. The timeline only runs when `MotionService.reduced()` is false; otherwise everything is visible at once.
- Produces: `MotionService.reduced: Signal<boolean>` (`matchMedia('(prefers-reduced-motion: reduce)')`, live).
- Produces: `MotionService.smoothScroll(): () => void`. It starts Lenis and returns a destroy function; it is a no-op when reduced.

- [ ] **Step 1: Write the failing tests.**
  - With `src=null`, the stage renders the symbol image and no vehicle `<img>`.
  - With `src='/uploads/products/x.webp'`, it renders `<img src="http://localhost:8080/uploads/products/x.webp">`.
  - Dispatching `error` on that img swaps to the symbol.
  - When `reduced()` is true, `lightUp` leaves the title content with computed opacity 1.
- [ ] **Step 2: Run them to see them fail.** Expected: FAIL.
- [ ] **Step 3:** Implement (GSAP imported only in this component and the corridor).
- [ ] **Step 4: Run the tests again.** Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add -A && git commit -m "feat(shared): add stage component and motion service"`.

### Task 7: Catalog page — filters and vitrine grid (RF-W01)

**Files:**
- Create: `src/app/catalog/catalog.routes.ts`, `catalog.page.ts`, `filter-bar.component.ts`, `vitrine-grid.component.ts`, `vitrine-layout.ts`
- Test: `vitrine-layout.spec.ts`, `catalog.page.spec.ts`

**Interfaces:**
- Consumes: `CategoryService.groups()`, `ProductService.search()`, `coverOf()`, `StageComponent`.
- Produces: `isDoubleTile(index: number): boolean`, true when `index % 4 === 0 || index % 4 === 3`. It only applies at ≥ 900px viewport; below that the grid is one column.

- [ ] **Step 1: Write the failing tests.**
  - `isDoubleTile` is true for 0, 3, 4, 7 and false for 1, 2, 5, 6.
  - The catalog page reads `?nome=V16&tipo=1&tecnologia=4&min=1000000&max=30000000` and calls `search({name:'V16',typeId:1,technologyId:4,minPrice:1000000,maxPrice:30000000},0)`.
  - Typing in search updates the query param after a 300 ms debounce.
  - "Carregar mais" requests page 1 and appends.
  - An `OUT_OF_STOCK` product shows "Esgotado".
  - An empty result shows "Nenhum veículo corresponde a esta busca." with a "Limpar filtros" action. A failed search shows "Não foi possível carregar a coleção." with "Tentar novamente".
- [ ] **Step 2: Run them to see them fail.** Expected: FAIL.
- [ ] **Step 3:** Implement per spec 6.1 and the chosen mockup ("Salão de vitrines").
  - Filter bar: search field (gold underline), CDK-overlay selects for "Tipo" and "Tecnologia", and a "Preço" overlay with min/max inputs. The count reads "14 veículos" (`totalElements`).
  - Grid: tiles separated by 1px `--gold-line` at 25%. Each tile is a link to `/colecao/:id` with a `tile` stage, the name in Bodoni without the "Ace " prefix, the type and technology in Jost 12px at 55%, and the price in `.gold-text`.
  - Pagination: "Carregar mais" while `page.number < totalPages - 1`.
  - Route title: "Coleção".
- [ ] **Step 4: Run the tests again.** Expected: PASS. Run `npx ng serve` and check at 1440px and 390px wide against the mockup.
- [ ] **Step 5: Commit.** Run `git add -A && git commit -m "feat(catalog): add catalog page with filters and vitrine grid"`.

### Task 8: Vehicle page (RF-W02)

**Files:**
- Create: `src/app/product/product.routes.ts`, `product.page.ts`, `spec-band.component.ts`, `gallery.component.ts`, `reviews.component.ts`, `buy-bar.component.ts`, `cart-api.service.ts`
- Test: `product.page.spec.ts`, `reviews.component.spec.ts`, `buy-bar.component.spec.ts`

**Interfaces:**
- Consumes: `ProductService.get/reviews`, `galleryOf()`, `StageComponent`, `AuthService`, `ToastService`, `ErrorHandlerService`.
- Produces: `CartApiService.addItem(productId: number, quantity = 1): Observable<unknown>`, which sends `POST /me/cart/items { productId, quantity }`. Plan 2 extends this service into the full cart.

- [ ] **Step 1: Write the failing tests.**
  - A product with `specs` renders the spec band with each value in Bodoni.
  - A product without `specs` renders no band.
  - With `longDescription` null, the editorial block shows `description`.
  - An API `404` navigates to `pagina-nao-encontrada` (with `skipLocationChange`).
  - Reviews show `clientName` as given ("Ana S."), the average with one decimal in pt-BR ("4,9") and "Ver mais avaliações" while more pages exist.
  - Buy bar:
    - Logged out, "Adicionar ao carrinho" navigates to `/entrar?redirect=/colecao/4`.
    - Logged in as a client, it calls `addItem(4)` and toasts "Adicionado ao carrinho."
    - When `status === 'OUT_OF_STOCK'`, the button is disabled and labelled "Esgotado".
    - It is hidden for administrators.
- [ ] **Step 2: Run them to see them fail.** Expected: FAIL.
- [ ] **Step 3:** Implement per spec 6.1 ("Palco contínuo").
  - Hero: full-viewport `hero` stage with `lightUp`. The title is the name without "Ace ", followed by a 110px `--gold` rule and the tagline (`description`).
  - Spec band:
    - `--deep` background between `--gold-line` rules, 4 columns.
    - Mobile is 2×2 (wrap beyond 4).
    - Value: `.gold-text` Bodoni 32px. Label: Jost 12px at 60%.
  - Gallery: shown only when there are 2+ images. Layout is 2fr/1fr/1fr; a click opens a CDK dialog fullscreen viewer with arrow-key navigation and Esc to close.
  - Editorial text: Bodoni 21px, max 46ch, centred.
  - Reviews:
    - Heading shows the average plus gold stars and the count, e.g. "18 avaliações".
    - Empty state: "Ainda sem avaliações. Quem compra este veículo pode avaliá-lo depois da entrega."
  - Buy bar: sticky bottom, `--deep` at 95% with a gold top line; name, `.gold-text` price, and a primary button (paper fill, ink text).
  - Route title: the product name.
  - Smooth scroll: start it on enter and destroy it on leave.
- [ ] **Step 4: Run the tests again.** Expected: PASS. Then run `npx ng serve`, open `/colecao/10` and `/colecao/4` (sold out) and `/colecao/6` (inactive → 404 page).
- [ ] **Step 5: Commit.** Run `git add -A && git commit -m "feat(product): add vehicle page with specs, gallery, reviews and buy bar"`.

### Task 9: Home corridor

**Files:**
- Create: `src/app/showcase/showcase.routes.ts`, `home.page.ts`, `corridor.component.ts`, `corridor.ts`, `category-rail.component.ts`
- Test: `corridor.spec.ts`, `home.page.spec.ts`

**Interfaces:**
- Consumes: `ProductService.all()`, `CategoryService.groups()`, `coverOf()`, `StageComponent`, `MotionService`.
- Produces pure logic in `corridor.ts`:
  - `buildCorridor(products: Product[], types: Category[]): { items: Product[]; sections: { type: Category; startIndex: number }[]; startIndex: number }`
    - Keep only `ACTIVE` and `OUT_OF_STOCK` products.
    - Group by the product's vehicle-type category.
    - Order the groups by `displayOrder` when present, otherwise by the cheapest price in each group, ascending.
    - Sort by price ascending inside each group.
    - `startIndex` is the index of the most expensive item overall.
    - Products whose type is unknown go last.

- [ ] **Step 1: Write the failing tests.** Use the 14 seeded products (copy names, prices and category ids from `../ace-motors/src/main/resources/db/migration/V4__seed_data.sql` and `V6__vehicle_types_seed_data.sql`).
  - The section order is Micromobilidade, Motos, Carros, Embarcações, Helicópteros, Jatos executivos (cheapest-first fallback).
  - Ace Heritage V12 (INACTIVE) is excluded.
  - `startIndex` points at Ace Altitude 600.
  - Within Carros the order is Silverline E, Apex RS, Stormbreaker, Voltage R, Monarch V16.
  - The home page: ArrowRight moves the current index by 1; clicking the "Motos" rail item sets the current index to that section's `startIndex`; the rail marks the section containing the current item as active (`aria-current="true"`). When `ProductService.all()` errors, the page shows "Não foi possível abrir a coleção agora." and a "Tentar novamente" button that refetches.
- [ ] **Step 2: Run them to see them fail.** Expected: FAIL.
- [ ] **Step 3:** Implement per spec 6.1 and the chosen mockup.
  - Layout:
    - The current item is a large `hero` stage, about 42% of the width.
    - Its neighbors are about 26% wide at opacity .55.
    - Moving uses a GSAP x-translation tween of .8 s (`power3.out`), or an instant jump when reduced.
  - Controls:
    - Arrow keys work while the corridor has focus (`tabindex="0"`, `role="region"`, `aria-roledescription="carrossel"`, `aria-label="Coleção Ace Motors"`).
    - Previous/next buttons with aria-labels "Veículo anterior" and "Próximo veículo".
    - Pointer drag with a 60px threshold.
    - Mouse wheel horizontal delta.
  - The current item shows its name (Bodoni hero size), tagline, "A partir de" + `.gold-text` price, and the CTA link "Conhecer o <name sem 'Ace '>" to `/colecao/:id` with a `--gold-line` border.
  - The counter reads "4 / 14" (Jost 12px at 50%).
  - The rail is a `--deep` band with a gold top line; the active item has a gold underline.
  - The signature light-up plays once on load.
  - Below 768px the corridor becomes CSS scroll-snap with one vehicle per screen (no GSAP), and the rail scrolls horizontally.
  - Error state: "Não foi possível abrir a coleção agora." plus "Tentar novamente".
  - Route title: none (shows "Ace Motors").
- [ ] **Step 4: Run the tests again.** Expected: PASS. Then run `npx ng serve` and check keyboard, drag, rail jumps and reduced motion (emulate it in devtools).
- [ ] **Step 5: Commit.** Run `git add -A && git commit -m "feat(showcase): add home gallery corridor with category rail"`.

### Task 10: Image prompt guide, Docker deploy and README

**Files:**
- Create: `docs/image-prompt-guide.md`, `Dockerfile`, `nginx.conf`, `.dockerignore`
- Modify: `README.md`

- [ ] **Step 1:** Write `docs/image-prompt-guide.md`, in English, with the prompts themselves also in English.
  - One base style block: studio, pure dark charcoal `#121212` background, a single soft white beam from straight above, a warm golden reflection pool on a glossy black floor, no text, no logos, no people, photorealistic, 3:2.
  - Fixed gallery slots: 1 profile (cover), 2 three-quarter front, 3 interior, 4 detail.
  - One ready-to-paste prompt per seeded vehicle (14), using its name, description and category.
  - Delivery: WebP, 2400×1600, under 5 MB, as the API requires.
- [ ] **Step 2:** Write the `Dockerfile`: stage 1 `node:24-alpine` runs `npm ci && npx ng build`; stage 2 `nginx:alpine` copies `dist/ace-motors-web/browser` to `/usr/share/nginx/html`. In `nginx.conf`, `try_files $uri $uri/ /index.html;` and long cache for hashed assets.
- [ ] **Step 3: Verify.** Run `docker build -t ace-motors-web . && docker run --rm -p 8081:80 ace-motors-web`, then `curl -s -o /dev/null -w "%{http_code}" localhost:8081/colecao/4`. Expected: `200` (SPA fallback).
- [ ] **Step 4:** Update `README.md`: requirements, `npm install`, setting `clientSecret`, `npx ng serve` (API on 8080), `npx ng test`, Docker. Link to the spec, the plans and `docs/backend-changes/`.
- [ ] **Step 5: Commit.** Run `git add -A && git commit -m "docs: add image prompt guide, Docker deploy and README"`.
