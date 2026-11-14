# Ganga Jamuna Redesign ("Heritage Ledger") Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give all four roles (Buyer, Admin, Supervisor, Delivery) one new "Heritage Ledger" visual identity, plus per-page meta titles/descriptions, without changing any backend, API, permission or business logic.

**Architecture:** Tokens-first. Phase 0 builds CSS-variable tokens, self-hosted fonts, shared primitives, a canonical status module, a `usePageMeta` hook and four role shells. Phases 1-4 then restyle the view layer role by role (Buyer → Admin → Supervisor → Delivery); service/hook/context files are not edited. Phase 5 is cross-role QA.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind 3 (+tailwindcss-animate), Radix UI, framer-motion, lucide-react, react-hot-toast, Recharts. New deps only: `@fontsource-variable/newsreader`, `@fontsource-variable/hanken-grotesk`, `@fontsource-variable/jetbrains-mono`.

**Spec:** `docs/superpowers/specs/2026-11-15-ganga-jamuna-redesign-design.md` (approved). Visual reference: `.superpowers/brainstorm/1745-1794680800/content/direction-a-heritage-ledger.html`.

## Global Constraints

- Do not edit `frontend/src/services/*`, `hooks/*`, `context/*`, `utils/cartCalculations.ts`, or anything under `backend/`. If a page needs data these don't provide, derive it client-side from existing service calls; if impossible, omit the feature and report it. Never add endpoints or mock data.
- Do not change routes, `allowedRoles`, or `ProtectedRoute` behaviour in `App.tsx` (only the `/toast-demo` removal in Task 0.7 and wiring of shells).
- Palette (exact): paper `#FAF8F4`, surface `#FFFFFF`, sunk `#F3EFE7`, line `#E7E1D5`; ink `#1B2A26`, ink-2 `#4A5A55`, ink-3 `#5A6762`; forest `#1F3D36`, forest-2 `#2B5248`, forest-tint `#E6EEEA`; gold `#B8893B` (decorative only), gold-ink `#7E5A1C` (gold text), gold-btn `#8F6A25` (gold button fill), gold-tint `#F6ECD6`; in-stock `#23694A`, low `#935F10`, out/error `#A3382A`, info `#3E6A8A`.
- Fonts: Newsreader (display headings only), Hanken Grotesk (UI), JetBrains Mono tabular (prices, IDs, quantities). Self-hosted via @fontsource; remove the Google Fonts `@import`s from `index.css`.
- Radius: 12px cards, 10px controls, pills for chips/status. 1px `line` borders; one soft shadow; no glows, glass or gradients (except the subtle hero/image tint in the mockup).
- Motion: 150-250ms ease-out; every animation disabled under `prefers-reduced-motion`.
- Accessibility: all text ≥4.5:1 contrast; functional text ≥12px (11px only for tab/status micro-labels); visible focus ring on every interactive element; touch targets ≥44px on Buyer/Delivery/Supervisor mobile views.
- Responsive: every role usable at 360, 768 and 1280px wide, **including Admin on 360px** (tables become card/list rows or prioritised columns + row drawer, never sideways-scroll-only).
- Meta titles follow `"<Page> · Ganga Jamuna Wholesale"`; authenticated pages set `robots: noindex`; only `/login`, `/signup`, `/forgot-password` are indexable.
- Backend order statuses are authoritative: `pending, confirmed, preparing, packed, assigned, in_transit, delivered, completed, cancelled`.
- Verification (there is no frontend test suite): `cd frontend && npx tsc -b && npm run lint` must pass, and the page's real workflow is exercised in a browser (`npm run dev`) at 360 and 1280px with the backend running. Commit after each task.

## Review Focus

- Cart with an out-of-stock or over-stock line, and a product with no MRP / no image / no bulk tiers: card, cart and checkout must render without broken layout or NaN prices.
- Orders with an unknown/new status string: StatusBadge and timeline fall back to a neutral badge, never crash.
- Empty states: new buyer (no orders, no addresses, empty wishlist), admin with zero data, delivery partner with no assignments.
- API failure / slow network on every list page: skeleton → ErrorState with retry, never a blank page.
- Admin viewing buyer, supervisor and delivery routes (allowed by route guards): shell and navigation must still be coherent and not trap the admin.
- Long names and large numbers (₹ values in lakhs, 40-char product names, 3-line addresses) on 360px.
- Keyboard-only use: dialogs trap/restore focus, the quantity stepper and filter sheet are operable.

---

## File Structure

New (all under `frontend/src/`):
- `styles/tokens.css` – CSS variables, base element styles, reduced-motion rule (imported by `index.css`)
- `lib/status.ts` – canonical status → label/tone/step mapping
- `hooks/usePageMeta.ts` – title/description/robots setter
- `components/ui/` additions: `drawer.tsx`, `data-table` rework in `DataTable.tsx`, `ErrorState.tsx`, `QuantityStepper.tsx`, `PriceBlock.tsx`, `StockPill.tsx`, `Timeline.tsx`, `StatTile.tsx` (replaces `StatsCard` usage over time)
- `components/layout/shells/`: `BuyerShell.tsx`, `AdminShell.tsx`, `SupervisorShell.tsx`, `DeliveryShell.tsx`, plus `nav-config.ts` (per-role nav items moved out of `Sidebar.tsx`)

Modified: `tailwind.config.js`, `index.css`, `index.html`, `package.json`, `components/ui/*` (restyle in place, keep export names), `components/layout/DashboardLayout.tsx`, every page under `pages/**`, feature components under `components/{cart,address,products,charts,admin}`.

Deleted only if grep shows zero references: `components/Navbar.tsx`, `components/ProtectedRoute.tsx` (the duplicate; `components/auth/ProtectedRoute.tsx` and `App.tsx`'s import decide which is live), `pages/buyer/Dashboard.tsx`, `components/ToastDemo.tsx`. `pages/admin/RoleManagement.tsx` is kept.

---

# Phase 0 – Foundations

### Task 0.1: Tokens, Tailwind mapping and self-hosted fonts

**Files:**
- Create: `frontend/src/styles/tokens.css`
- Modify: `frontend/src/index.css` (remove 3 Google Fonts `@import`s, import tokens, drop the old `:root` HSL block, keep utilities used by pages), `frontend/tailwind.config.js`, `frontend/src/main.tsx` (import the three `@fontsource-variable/*` packages), `frontend/package.json`

**Interfaces:**
- Produces: Tailwind color names `paper, surface, sunk, line, ink (DEFAULT/2/3), forest (DEFAULT/2/tint), gold (DEFAULT/ink/btn/tint), ok, low, bad, info`; font families `font-display` (Newsreader), `font-sans` (Hanken Grotesk), `font-mono` (JetBrains Mono); radius `rounded-card` (12px), `rounded-ctl` (10px); shadow `shadow-soft`; the existing `background/foreground/border/primary/destructive/muted/accent/card/popover` shadcn names remapped to the new tokens so existing Radix components keep working; legacy `ivory/ink/brass` and blue `primary` scales are removed only in the Phase that stops using them (Task 5.3 greps for leftovers).
- [ ] **Step 1:** `cd frontend && npm i @fontsource-variable/newsreader @fontsource-variable/hanken-grotesk @fontsource-variable/jetbrains-mono`.
- [ ] **Step 2:** Create `tokens.css` defining each Global-Constraints colour as `--paper` etc. (hex), map the shadcn HSL variable names (`--background`, `--card`, `--border`, `--ring`, `--primary` = forest, `--destructive` = bad, `--muted`, `--accent`) onto them, set `body` to paper/ink/Hanken Grotesk 15px, add `@media (prefers-reduced-motion: reduce){*{animation-duration:.01ms!important;transition-duration:.01ms!important}}` and a global `:focus-visible` ring (2px forest, 2px offset).
- [ ] **Step 3:** Extend `tailwind.config.js` `theme.extend` with the names in Interfaces; keep `darkMode: ["class"]` untouched.
- [ ] **Step 4:** Run `npx tsc -b && npm run lint && npm run build`. Expected: all pass.
- [ ] **Step 5:** `npm run dev`, open `/login`: body text is Hanken Grotesk on paper `#FAF8F4`; devtools Network shows no `fonts.googleapis.com` request.
- [ ] **Step 6:** Commit `feat(ui): heritage ledger tokens and self-hosted fonts`.

### Task 0.2: Canonical status module

**Files:**
- Create: `frontend/src/lib/status.ts`
- Modify: `frontend/src/components/ui/StatusBadge.tsx`

**Interfaces:**
- Produces: `type Tone = 'pending'|'progress'|'transit'|'success'|'danger'|'neutral'`; `getOrderStatus(status: string): { key: string; label: string; tone: Tone; step: 0|1|2|3|null }` (pending/confirmed/preparing → "Placed"-side tones; packed → "Packed"; assigned/in_transit → "Out for delivery"; delivered/completed → "Delivered"; cancelled → danger, `step: null`; unknown → label = title-cased input, tone `neutral`, step `null`); `TIMELINE_STEPS: readonly ['Placed','Packed','Out for delivery','Delivered']`; `statusToneClasses: Record<Tone,{bg:string;text:string;dot:string}>` using the Global-Constraints status colours with tints (each pair ≥4.5:1).
- `StatusBadge` keeps its existing props (`status`, `variant`, `dot`, `size`, `label`) and export; internally uses `statusToneClasses`, and for non-order strings (`active`, `in stock`, `low stock`, `overdue`, …) keeps today's variant resolution. Minimum size 11px.
- [ ] **Step 1:** Write `getOrderStatus` covering all nine statuses and the fallback.
- [ ] **Step 2:** Rework `StatusBadge` colours onto the tone classes; keep all current callers compiling.
- [ ] **Step 3:** In a scratch `.tsx` route or temporary console call, render all nine statuses plus `"weird_status"`; confirm labels/colours, no exception. Remove the scratch code.
- [ ] **Step 4:** `npx tsc -b && npm run lint`. Expected: pass.
- [ ] **Step 5:** Commit `feat(ui): canonical order status mapping`.

### Task 0.3: usePageMeta hook and index.html

**Files:**
- Create: `frontend/src/hooks/usePageMeta.ts` (export from `hooks/index.ts`)
- Modify: `frontend/index.html`

**Interfaces:**
- Produces: `usePageMeta(opts: { title: string; description: string; noindex?: boolean }): void`. Sets `document.title` to `"${title} · Ganga Jamuna Wholesale"`, upserts `<meta name="description">`, `<meta name="robots" content="noindex,nofollow">` (removed again when `noindex` false), and `og:title`/`og:description`; restores defaults on unmount.
- `index.html`: `<title>Ganga Jamuna Wholesale · Order groceries & staples in bulk</title>`, a ≤160-char description, `theme-color #1F3D36`, `og:type/site_name/title/description`, `twitter:card summary`, `lang="en"`, keep favicon.
- [ ] **Step 1:** Implement the hook with a `useEffect` keyed on `title, description, noindex`.
- [ ] **Step 2:** Update `index.html`.
- [ ] **Step 3:** Temporarily call the hook on `Login` and confirm in devtools: title "Sign in · Ganga Jamuna Wholesale", description present, no robots tag; with `noindex` the robots tag appears and disappears on navigation. (The permanent calls land per page in later tasks.)
- [ ] **Step 4:** `npx tsc -b && npm run lint`; commit `feat(seo): usePageMeta hook and default meta tags`.

### Task 0.4: Core primitives restyle (Button, Input, Select, Card, Badge, Skeleton, Dialog/Modal, Toast)

**Files:**
- Modify: `components/ui/button.tsx`, `input.tsx`, `select.tsx`, `label.tsx`, `card.tsx`, `badge.tsx`, `skeleton.tsx`, `dialog.tsx`, `Modal.tsx`, `alert.tsx`, `EmptyState.tsx`, `LoadingSpinner.tsx`, `FullScreenLoader.tsx`, `PageHeader.tsx`, `ActionButton.tsx`, `SearchBar.tsx`, `FilterSelect.tsx`; react-hot-toast options in `App.tsx` `<Toaster />` (style only).
- Create: `components/ui/ErrorState.tsx`, `components/ui/drawer.tsx`

**Interfaces:**
- Keep every current export name and prop signature (pages depend on them). `Button` variants: `default` (forest), `accent` (gold-btn, white text), `outline`/`ghost`, `destructive` (bad); sizes `default|sm|lg|icon`; min height 44px for `lg` and on touch.
- Produces: `ErrorState({ title?: string; message?: string; onRetry?: () => void })`; `Drawer({ open: boolean; onOpenChange: (o: boolean) => void; title: string; side?: 'right'|'bottom'; children })` built on `@radix-ui/react-dialog` (right panel on ≥768px, bottom sheet on phones for `side="bottom"`), focus-trapped, Esc closes.
- `Modal` and `dialog` share the same Radix styling (only 2 files import `Modal`, 0 import `dialog` directly – restyle both, do not merge APIs).
- [ ] **Step 1:** Restyle each primitive to tokens (no hardcoded `slate/blue/gray` classes inside `components/ui`).
- [ ] **Step 2:** Build `ErrorState` and `Drawer`.
- [ ] **Step 3:** Check keyboard: Tab order, Esc to close, focus returns to trigger for `Modal` and `Drawer`.
- [ ] **Step 4:** `grep -rnE "(bg|text|border)-(slate|gray|blue|indigo)-" frontend/src/components/ui` returns nothing.
- [ ] **Step 5:** `npx tsc -b && npm run lint`; commit `feat(ui): restyle core primitives, add ErrorState and Drawer`.

### Task 0.5: Commerce and data primitives

**Files:**
- Create: `components/ui/QuantityStepper.tsx`, `PriceBlock.tsx`, `StockPill.tsx`, `Timeline.tsx`, `StatTile.tsx`
- Modify: `components/ui/DataTable.tsx`, `StatsCard.tsx` (re-export/alias to `StatTile` so existing imports work)

**Interfaces:**
- `QuantityStepper({ value: number; min?: number; max?: number; onChange: (n: number) => void; disabled?: boolean; size?: 'sm'|'md' })` – forest pill, ± buttons ≥44px on touch, `aria-label`s "Decrease/Increase quantity", value announced with `aria-live="polite"`, clamps to `[min,max]`.
- `PriceBlock({ price: number; mrp?: number; unit?: string; tierHint?: string; size?: 'sm'|'md'|'lg' })` – mono price (₹, Indian grouping via `toLocaleString('en-IN')`), MRP strike-through and "% off" only when `mrp > price`, tier hint chip in gold-tint; renders with no `mrp`/`tierHint` without gaps; never prints NaN.
- `StockPill({ stock: number; lowThreshold?: number })` → "In stock" (ok) / "Only N left" (low, when `stock <= lowThreshold`, default 20) / "Out of stock" (bad); text + icon, not colour alone.
- `Timeline({ steps: readonly string[]; current: number | null; cancelled?: boolean })` vertical, uses `TIMELINE_STEPS`; `current: null` renders a neutral "Status unavailable".
- `StatTile({ label: string; value: string; delta?: string; tone?: 'up'|'down'|'warn'|'neutral'; onClick?: () => void })`.
- `DataTable<T>` keeps its current generic props; adds a responsive mode: below 768px each row renders as a stacked card showing columns flagged `priority: 'high'` (new optional column field) with the rest in a row-tap `Drawer`; loading → skeleton rows, empty → `EmptyState`, error → `ErrorState`.
- [ ] **Step 1:** Implement the five components and the `DataTable` responsive mode, preserving existing prop names.
- [ ] **Step 2:** In a temporary scratch route render: stepper at min/max, price with/without MRP and tier hint, stock 0/12/500, timeline current 0..3/null/cancelled, a DataTable at 360px and 1280px (loading, empty, error, data). Remove the scratch route.
- [ ] **Step 3:** `npx tsc -b && npm run lint`; commit `feat(ui): commerce and data primitives`.

### Task 0.6: Role shells and navigation

**Files:**
- Create: `components/layout/shells/{BuyerShell,AdminShell,SupervisorShell,DeliveryShell}.tsx`, `components/layout/shells/nav-config.ts`
- Modify: `components/layout/DashboardLayout.tsx`, `Sidebar.tsx`, `Header.tsx`, `BuyerLayout.tsx` (becomes a thin re-export of `BuyerShell` so imports keep working), `components/layout/index.ts`

**Interfaces:**
- `DashboardLayout({ children, title?, subtitle? })` keeps its signature and call sites. Shell choice is **by user role exactly as today**: `buyer` → `BuyerShell`; everyone else (admin, supervisor, delivery) → their role's shell, where an admin on any non-admin route still gets `AdminShell`.
- `nav-config.ts` exports `NAV: Record<'admin'|'buyer'|'supervisor'|'delivery', NavSection[]>` where `NavSection = { title?: string; items: { path: string; label: string; icon: LucideIcon; badge?: () => string|number|undefined }[] }`. Admin sections: Dashboard; Catalogue (Products, Pricing & Margins, Stock); Operations (Orders, Deliveries, Supplier debts); People (Staff, Users); Insights (Analytics). Existing paths only (no new routes); `/admin/stock` is added to the nav because the route already exists.
- `BuyerShell`: sticky top bar with logo, search (submits to `/buyer/products?search=`), wishlist, `NotificationBell`, cart count (from `useCart().cartCount`), profile menu; on <768px a bottom tab bar (Shop, Wishlist, Orders, Account) and a content bottom padding so the tab bar never covers content.
- `AdminShell`: 256px sidebar ≥1024px; below that, a header menu button opening the sidebar as an overlay drawer; breadcrumbs/page title in the header.
- `SupervisorShell`: top bar + horizontal tabs (Dashboard, Orders, Products) on ≥768px, bottom tab bar on phones. `DeliveryShell`: top bar with partner name + bottom tab bar (Today, Deliveries, Account) always; delivery/supervisor profile link stays `/buyer/profile`.
- [ ] **Step 1:** Move the four nav arrays out of `Sidebar.tsx` into `nav-config.ts` (same paths/labels except noted).
- [ ] **Step 2:** Build the four shells; wire `DashboardLayout`.
- [ ] **Step 3:** Browser check, for each of the four roles at 360 and 1280px: every nav link goes to its route, active state highlights, logout works, cart count and notification bell still update, no horizontal page scroll. As admin, open `/buyer/home`, `/delivery/dashboard`, `/supervisor/dashboard`: admin shell present and the admin can navigate back.
- [ ] **Step 4:** `npx tsc -b && npm run lint`; commit `feat(layout): role shells and nav config`.

### Task 0.7: Dead-code cleanup

**Files:** per File Structure "Deleted only if zero references".
- [ ] **Step 1:** For each of `Navbar.tsx`, duplicate `components/ProtectedRoute.tsx` vs `components/auth/ProtectedRoute.tsx`, `pages/buyer/Dashboard.tsx`, `ToastDemo.tsx`: `grep -rn "<name>" frontend/src`. Delete only files with no importers; for `ProtectedRoute` keep the one `App.tsx` imports (`./components/ProtectedRoute`).
- [ ] **Step 2:** Remove the `/toast-demo` route and `ToastDemo` import from `App.tsx`.
- [ ] **Step 3:** `npx tsc -b && npm run lint && npm run build`; commit `chore: remove unused components and demo route`. Report to the owner that `RoleManagement.tsx` is unrouted and was left in place.

**Phase 0 review point:** owner checks a shell + the primitives in the browser before Phase 1 starts.

---

# Phase 1 – Buyer (mobile first)

Per-task common steps: read the existing page and its hooks first; restyle the view only; add `usePageMeta`; test the workflow at 360 and 1280px; `npx tsc -b && npm run lint`; commit. Each task's "Check" lists what must still work.

### Task 1.1: Auth pages (Login, Signup, ForgotPassword, Unauthorized)
**Files:** `pages/Login.tsx`, `Signup.tsx`, `ForgotPassword.tsx`, `Unauthorized.tsx`, `auth.css`.
**Meta:** Login "Sign in" / "Sign in to Ganga Jamuna Wholesale to order groceries and staples in bulk at wholesale prices."; Signup "Create account" / "Open a Ganga Jamuna Wholesale buyer account to order in bulk with trade pricing and doorstep delivery."; Forgot "Reset password" / "Reset your Ganga Jamuna Wholesale password by email."; Unauthorized "Access denied" (noindex). Only these first three are indexable.
- [ ] Restyle (split layout on desktop: brand panel left in forest with serif tagline, form right; single column on phones). **Check:** email/password and Google sign-in, signup, password reset, validation errors, redirect-after-login by role.

### Task 1.2: Buyer Home + catalogue + filters
**Files:** `pages/buyer/Home.tsx`, `Products.tsx`, `components/products/ProductCard.tsx`, `ProductFilters.tsx`.
**Interfaces:** `ProductCard` keeps its props; renders `StockPill`, `PriceBlock` (MRP + savings + bulk tier hint only if the product data already carries them), and `QuantityStepper` that replaces the "Add" button once the item is in the cart (via existing `useCart`). Out-of-stock → disabled "Notify me" is **not** built (no backend); show disabled "Out of stock".
- Home: search, category chips (existing category data), "Reorder your usual" built from the existing buyer orders service (latest delivered order's items → "Add all to cart" using existing cart calls; section hidden if no orders or request fails), fast movers from the existing products listing, existing banners/promos kept. If the orders service cannot supply items for the reorder strip, drop it and report.
- Catalogue: filter `Drawer` (bottom sheet on phones) with the existing filters, sort, 2-col mobile / 4-col desktop grid, skeleton + empty + error states, pagination/infinite scroll exactly as today.
**Meta:** Home "Shop" / "Browse wholesale rice, oils, pulses, spices and more with bulk pricing from Ganga Jamuna Wholesale."; Products "Products" / "Search and filter the full Ganga Jamuna Wholesale catalogue by category, price and stock."; all `noindex`.
- [ ] Implement. **Check:** search, every filter, sort, add / increment / decrement / remove from cart on the card, cart badge updates, wishlist heart still toggles, out-of-stock card cannot be added, card with no MRP/image renders cleanly.

### Task 1.3: Product detail
**Files:** `pages/buyer/ProductDetails.tsx`, `components/products/ImageGallery.tsx`.
- Gallery, `PriceBlock` (large), tier list if the data has it, `StockPill`, description, wishlist, quantity + sticky bottom add-to-cart bar on phones.
**Meta:** title = product name (fallback "Product"), description = first 150 chars of product description (fallback generic), `noindex`.
- [ ] Implement. **Check:** quantity respects stock max, add-to-cart toast, missing images fallback to `public/placeholder-product.png`, bad product id → ErrorState with back link.

### Task 1.4: Cart
**Files:** `pages/buyer/Cart.tsx`, `components/cart/*` (CartItemCard, SavedItemsSection, SavedItemCard, InvoiceSidebar, StockWarning, EmptyCartState, CartLoadingSkeleton, AddressSelector).
- Line items with `QuantityStepper`, stock warnings inline, saved-for-later, sticky summary bar on phones / sidebar on desktop (subtotal, savings, delivery, total via existing `utils/cartCalculations.ts` untouched).
**Meta:** "Your cart", noindex.
- [ ] Implement. **Check:** change qty, remove, save for later / move back, stock-exceeded line blocks checkout as today, totals identical to pre-redesign for the same cart (compare before/after numbers), empty cart state links to catalogue.

### Task 1.5: Checkout
**Files:** `pages/buyer/Checkout.tsx`, `components/address/*`, `components/cart/AddressSelector.tsx`.
- Single page: address (select/add via existing `AddressForm`), payment options exactly as the existing checkout supports (do not add options), summary, sticky "Place order · ₹total".
**Meta:** "Checkout", noindex.
- [ ] Implement. **Check:** place an order end to end with COD (including the existing COD/verification flow and its notifications), no address → inline prompt to add one, double-click on Place order does not create two orders (existing guard preserved), success navigates as today.

### Task 1.6: Addresses, Wishlist, Profile
**Files:** `pages/buyer/Addresses.tsx`, `Wishlist.tsx`, `Profile.tsx`, `components/address/{AddressCard,AddressForm}.tsx`.
**Meta:** "Addresses", "Wishlist", "Profile" (+ one-line descriptions), noindex. Profile is also used by supervisor/delivery – it must look right inside their shells.
- [ ] Implement. **Check:** add/edit/delete/default address, geolocation helper still works, wishlist add/remove and move-to-cart, profile edit saves, empty states for each.

### Task 1.7: Orders, Order details, tracking
**Files:** `pages/buyer/Orders.tsx`, `OrderDetails.tsx`.
- Orders list with status filter chips (from `lib/status.ts`), cards on phones/table on desktop; details with `Timeline` driven by `getOrderStatus(...).step`, delivery partner name + call link (only if the existing order payload includes them), items, totals, address, payment/COD state and OTP display exactly as today, reorder button only if Task 1.2 reorder logic exists.
**Meta:** "Your orders" / "Order #<id>", noindex.
- [ ] Implement. **Check:** every status in the nine-value list renders (use existing orders; for rare ones read a status mapping unit by temporarily forcing the value in dev), cancelled order shows cancelled state not a timeline, real-time status updates via socket still refresh the page, unknown status → neutral badge.

**Phase 1 review point:** owner walks the whole buyer journey (browse → cart → checkout → track) in the browser.

---

# Phase 2 – Admin (works fully at 360px)

Common steps as Phase 1. Every admin table uses the responsive `DataTable` (priority columns + row `Drawer` on phones). Meta for every admin page: `"<Page> · Ganga Jamuna Wholesale"` + one-line description, `noindex`.

### Task 2.1: Admin dashboard
**Files:** `pages/admin/Dashboard.tsx`, `components/charts/*` (restyle with palette: forest bars, gold highlight, neutral grid; keep Recharts and current data hooks including the just-committed trend work).
- Greeting, 4 `StatTile`s, recent orders, 7-day sales chart, restock list – using only data the page already loads.
**Meta:** "Dashboard". **Check:** numbers equal pre-redesign values; chart tooltips; loading/error/empty per panel.

### Task 2.2: Orders and order details
**Files:** `pages/admin/Orders.tsx`, `OrderDetails.tsx`, `components/admin/AssignDeliveryModal.tsx`.
**Check:** filters/search/pagination, status updates, assign delivery partner, COD verification actions, links to details; 360px card rows + drawer.

### Task 2.3: Products and Stock
**Files:** `pages/admin/ProductManagement.tsx`, `StockManagement.tsx`, `components/products/{ProductFormModal,ImageUploadZone}.tsx`.
**Check:** create/edit/delete product with image upload, low-stock indicators and alerts, stock adjustment; form usable at 360px.

### Task 2.4: Pricing management
**Files:** `pages/admin/PricingManagement.tsx` (886 lines – extract any repeated table/form into local components if it simplifies the restyle).
**Check:** price/MRP/margin edits save, discounts display, validation messages.

### Task 2.5: Users, Staff, Roles
**Files:** `pages/admin/UserManagement.tsx`, `StaffManagement.tsx`, `RoleManagement.tsx` (restyle only; stays unrouted).
**Check:** list/search/filter, create/edit/deactivate, role assignment, permission gates (`PermissionGate`) unchanged.

### Task 2.6: Deliveries and Supplier debts
**Files:** `pages/admin/DeliveryManagement.tsx`, `DebtManagement.tsx`.
**Check:** assignments, partner status, debt creation, payments recorded, overdue badges.

### Task 2.7: Analytics and reports (+ audit surfacing)
**Files:** `pages/admin/Analytics.tsx`, `components/charts/*`.
- Restyle only. Audit history: search the existing pages/services for audit/history data (`grep -ri audit frontend/src backend/src`); if a UI already shows it, restyle it; if no API exists, do not build it and report to the owner.
**Check:** date ranges, each chart/report renders and exports as today.

**Phase 2 review point:** owner reviews admin at desktop and phone width.

---

# Phase 3 – Supervisor

### Task 3.1: Supervisor dashboard and order queue
**Files:** `pages/supervisor/Dashboard.tsx`, `Orders.tsx`.
- Queue-first: columns by real statuses (pending/confirmed/preparing → packed → assigned/in_transit) on ≥1024px, stacked sections with counts on phones; cards show order id (mono), buyer, item count, age.
**Meta:** "Supervisor dashboard" / "Orders queue", noindex. **Check:** counts match lists, filters/search, open order, real-time refresh.

### Task 3.2: Order details and Products
**Files:** `pages/supervisor/OrderDetails.tsx` (793 lines), `Products.tsx`.
- Order detail keeps every existing action: item list, **single "Mark as Packed"** (no checklist – the backend has no per-item flag), OTP generation display, partner assignment, status updates. Products page restyled like the admin catalogue read view.
**Check:** pack an order end to end (OTP shown), assign a partner, order moves to the next column, history view, permission limits unchanged (supervisor cannot reach admin routes).

**Phase 3 review point.**

---

# Phase 4 – Delivery partner (mobile first)

### Task 4.1: Delivery dashboard and list
**Files:** `pages/delivery/Dashboard.tsx`, `Deliveries.tsx`.
- Today's progress bar (completed / assigned from existing data), "Next stop" card (call + navigate links using the existing address/phone/geo fields; navigate link only if coordinates or address exist), stop list, Today/Completed/History tabs using the existing filters.
**Meta:** "Today's deliveries" / "My deliveries", noindex. **Check:** counts match, empty state with no assignments, call/navigate links open correctly on a phone-size viewport.

### Task 4.2: Delivery details
**Files:** `pages/delivery/DeliveryDetails.tsx` (925 lines).
- Customer info, items, COD collection, OTP/handover and status updates exactly as today, large (≥48px) primary action pinned to the bottom on phones.
**Check:** accept/start/mark delivered with OTP, COD collected amount recorded, geolocation updates (`useGeolocation`) still fire, failure paths show toasts + ErrorState.

**Phase 4 review point.**

---

# Phase 5 – Cross-role QA and polish

### Task 5.1: Responsive and visual sweep
- [ ] For each role's every route at 360, 768, 1280px: no horizontal page scroll, no overlapped fixed bars, no text under 12px (11px only tab/status micro-labels), long names/large numbers truncate gracefully. Fix issues found and commit per fix group.

### Task 5.2: Accessibility sweep
- [ ] Keyboard-only walkthrough of login, add to cart, checkout, an admin table row drawer, supervisor pack, delivery complete; verify focus ring, dialog focus trap/return, `aria-live` on stepper and toasts, `prefers-reduced-motion` (devtools emulation) disables animation, contrast spot-check on badges, pills, gold text/buttons.

### Task 5.3: Token leftovers and meta audit
- [ ] `grep -rnE "(bg|text|border)-(slate|gray|blue|indigo|ivory|brass)" frontend/src` → replace remaining hits with tokens (except chart libraries' internal colours); then remove the unused legacy `ivory/ink/brass`/blue `primary` scales from `tailwind.config.js`.
- [ ] Load every route and assert document title + description per the meta copy (auth indexable, all else `noindex`); no route shows the default "Ganga Jamuna Wholesale · Order groceries…" title except the 404-redirect moment.
- [ ] Final: `npx tsc -b && npm run lint && npm run build`; add `.superpowers/` to `.gitignore`; commit `chore: final QA fixes`.
