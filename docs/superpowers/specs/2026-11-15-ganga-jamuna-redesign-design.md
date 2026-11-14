# Ganga Jamuna Wholesale – Full UI/UX Redesign ("Heritage Ledger")

Status: DRAFT for approval. Nothing is implemented until this is approved.

## 1. Intent and why
Replace the app's two mismatched visual systems (blue/slate staff dashboards, ivory/ink/brass buyer storefront) with one new identity across all four roles: **clean, smooth, modern and classic**. Buyer shopping is the top priority; Admin, Supervisor and Delivery Partner get a consistent, professional redesign suited to how each is actually used (admin on desktop, supervisor on tablet/desktop, delivery on a phone). Add real page titles and meta descriptions, which are currently missing.

The owner chose a *completely new* look (not an evolution of the current buyer palette) and picked direction **A – Heritage Ledger** after seeing three mockups (`.superpowers/brainstorm/.../compare-three-directions.html`).

## 2. Goals
- One design language, tokenised, applied to every page of every role.
- Buyer: effortless discovery, clear price and stock, one-tap add to cart, frictionless checkout, understandable order tracking, mobile-first.
- Staff roles: dense but calm operational UIs; supervisor and delivery become task-queue UIs, not generic sidebar dashboards.
- Thoughtful loading, empty and error states everywhere; subtle meaningful motion; accessible (WCAG AA contrast, visible focus, keyboard, `prefers-reduced-motion`).
- Per-route `<title>` and meta description; sensible defaults and social tags in `index.html`.

## 3. Non-goals / anti-goals
- No changes to backend, APIs, DB schema, auth, role permissions or business logic. No new APIs, no mock data replacing real integrations.
- No feature removal. (Dead code listed in §9 may be deleted only if verified unused.)
- Anti-goals: generic AI-dashboard look (glass, gradients, glows, stat-card grids for their own sake); a redesign that is "a new colour scheme" only; breaking COD verification, cart/stock/price logic, sockets or notifications.

## 4. Constraints
React 19 + TypeScript + Vite + Tailwind 3 + Radix + framer-motion (all already installed); Firebase auth; existing routes, `ProtectedRoute` role rules and service/hook/context files stay as they are. Redesign is applied to the **view layer** (pages, layouts, `components/ui`, feature components). No frontend test suite exists, so verification = `tsc -b`, lint, and manual/browser walkthroughs of each workflow at mobile and desktop widths.

## 5. Approaches considered
- **Direction (look):** A Heritage Ledger (warm paper, forest green, gold) – **chosen**; B Quiet Navy (modern but least "classic", closest to common SaaS); C Ivory & Ink (extension of today's buyer look, rejected: the owner wants a new look).
- **Build strategy:**
  1. *Tokens-first, layered rollout* (recommended, chosen): build tokens + primitives once, then restyle role by role in the order Buyer → Admin → Supervisor → Delivery. Consistency by construction, each phase shippable.
  2. *Page-by-page rewrite without a shared base*: faster to first screen, but re-creates today's inconsistency. Rejected.
  3. *Swap in a third-party component kit*: fights the existing Radix/Tailwind setup and the custom identity. Rejected.

## 6. Design system (decided in the mockup; values are the starting point)
**Colour tokens** (CSS variables, mapped into Tailwind): paper `#FAF8F4`, surface `#FFFFFF`, sunk `#F3EFE7`, line `#E7E1D5`; ink `#1B2A26`, ink-2 `#4A5A55`, ink-3 `#5A6762`; forest `#1F3D36` (brand/primary), forest-tint `#E6EEEA`; gold `#B8893B` (decorative only), gold-ink `#7E5A1C` (gold text), gold-btn `#8F6A25` (button fill); status: in-stock `#23694A`, low `#935F10`, out/error `#A3382A`, info `#3E6A8A`. Order-status colours: Pending, Packing, Out for delivery, Delivered, Cancelled (each with tint + text pair meeting 4.5:1). Gold is a small accent only (prices emphasis, active states, key CTA), never large fills. Dark mode is out of scope (existing `darkMode: class` setting is left alone).
**Typography:** headings Newsreader (serif, display only: page titles, hero, section heads); UI text **Hanken Grotesk** (builder's/designer's call replacing Inter, which design checks flag as overused – see Open calls); numbers, prices, IDs in JetBrains Mono with tabular figures. Minimum functional text size 12px (11px only for tab/status micro-labels).
**Shape and depth:** 12px card radius, 10px controls, pills for chips/status; 1px warm hairline borders; one soft elevation shadow for hover/overlays; no glows or glass.
**Motion:** 150–250ms ease-out for state changes; page fade/slide of ~8px; card hover lift; add-to-cart stepper with spring; skeleton loaders; all motion off under `prefers-reduced-motion`.
**Primitives to build/unify** in `components/ui`: Button (primary forest, accent gold, ghost, danger), Input/Select/Textarea, Checkbox/Switch, Dialog + Drawer/Sheet (merge the overlapping `Modal`/`dialog`), DataTable (sort, filter bar, pagination, row actions, empty/loading/error), StatusBadge (single source for order/stock/payment statuses), PageHeader, StatTile, EmptyState, ErrorState, Skeleton, Stepper/Timeline, Toast styling (react-hot-toast), Quantity stepper, Price block (MRP strike-through, savings, tier hint), Stock pill.
**Layout shells:** `BuyerShell` (top nav + search on desktop, bottom tab bar + sticky cart bar on mobile), `AdminShell` (refined sidebar + header), `SupervisorShell` (queue-first, tablet/desktop), `DeliveryShell` (mobile-first, bottom tabs, large touch targets). A single `DashboardLayout` chooses by role; fix the current case where an admin visiting buyer pages gets the admin sidebar around buyer content only if that is consistent with today's behaviour (preserve it unless clearly a bug).

## 7. Role designs (wireframe-level; see mockup)
**Buyer (priority).** Home: search, category chips, "Reorder your usual" from order history, fast movers, promo strip. Catalogue: chip + filter sheet (category, price, stock), sort, 4-col desktop / 2-col mobile cards each showing unit size, MRP strike-through, savings %, bulk-tier hint, stock pill, and `add` → `− qty +` stepper in place. Product detail: gallery, price tiers, stock line, sticky bottom add-to-cart on mobile. Cart: drawer/page with stock warnings, saved-for-later, sticky total. Checkout: single page – address, payment (COD/credit as the API supports), summary with bulk savings, sticky "Place order". Addresses, wishlist, profile restyled with the same components. Orders list with status filters; order details with a vertical tracking timeline (Placed → Packed → Out for delivery → Delivered), delivery partner name + call action, COD status as today.
**Admin.** Sidebar groups (Catalogue, Operations, People, Insights); dashboard = greeting, 4 KPI tiles, recent orders, 7-day sales, restock list; all management pages move to the shared table/filter-bar/drawer pattern (users, staff, products, stock/low-stock, pricing, orders + details, deliveries, supplier debts/payments, analytics/reports). Audit history: the audit backend/UI currently found is limited – the plan will surface what exists (see Open items); a new audit view needs backend data that must already exist, no new APIs.
**Supervisor.** Queue-first dashboard (columns follow the real backend order statuses, e.g. pending/confirmed → packed → assigned; stacked on phones), order detail with the existing single "Mark as Packed" action (the backend has no per-item packed flag, so **no packing checklist** is designed), partner assignment, status updates, history.
**Delivery partner.** Mobile-first: today's progress, "Next stop" card with call/navigate, stop list, delivery detail with customer info and COD collection, completed/history tabs, bottom tab bar.
**Auth pages** (login/signup/forgot/unauthorized): restyled in the same identity.

## 8. Meta titles and descriptions
- `index.html`: replace `<title>frontend</title>` with a real default title and description, `theme-color`, Open Graph/Twitter tags, canonical-friendly structure.
- A small `usePageMeta({ title, description, noindex? })` hook (React 19 native `<title>/<meta>` support or an effect fallback; no new dependency), called once per route/page. Titles follow `"Page · Ganga Jamuna Wholesale"`, descriptions are unique per page. Public auth pages are indexable; every authenticated page sets `robots: noindex`. Full title/description table is part of the plan.

## 9. Phased plan
0. **Foundations:** commit/stash the uncommitted analytics work first; tokens (CSS vars + Tailwind), fonts, primitives, shells, `usePageMeta`, `index.html` meta; delete verified-dead code (`Navbar.tsx`, duplicate `components/auth/ProtectedRoute.tsx`, `pages/buyer/Dashboard.tsx`, `ToastDemo` + `/toast-demo`, only if unreferenced; `RoleManagement.tsx` is **kept** and flagged to the owner – unrouted, not deleted).
1. **Buyer** (home, catalogue, detail, cart, checkout, addresses, orders, order detail, wishlist, profile) + auth pages. Mobile first.
2. **Admin** (dashboard, then each management page).
3. **Supervisor.**
4. **Delivery partner.**
5. **Cross-role QA:** responsive 360/768/1280, keyboard + focus, contrast, reduced motion, empty/loading/error states, meta tags on every route.
Each phase: inspect the existing page + hooks, restyle the view layer, run `tsc -b` + lint, walk the real workflows in a browser, fix, then move on.

## 10. Risks to existing functionality (and mitigation)
Cart/stock/price maths and `useCheckout` (keep logic files untouched; test add/update/remove, stock limits, bulk tiers, place order); COD verification and order status sync (recently changed; test after every order-related restyle); Socket.IO notifications and `NotificationBell`; role guards (admin allowed on buyer/delivery/supervisor routes – keep as is); Recharts analytics pages with uncommitted edits; very large admin pages (600–900 lines) – extract shared parts carefully; no automated frontend tests, so regression risk is managed by per-workflow manual checks and small commits.

## 11. Decided by the owner vs. my calls
Owner decided: new look for whole app; clean/smooth/modern/classic; direction A; meta titles/descriptions; phased plan; preserve all functionality.
My calls (please check): UI font Hanken Grotesk instead of Inter; no dark mode; supervisor queue-first and delivery mobile-first layouts; unrouted `RoleManagement` kept and flagged, not deleted or routed; deleting only verified-dead files in Phase 0; paper colour stays `#FAF8F4`.

## 12. Answers recorded after builder review
- **Status vocabulary:** the backend's order status values are authoritative (e.g. `packed`, `assigned`, `delivered`, `cancelled`, `confirmed`). One `StatusBadge`/timeline mapping is built from the real enum in Phase 0; the mockup labels (Pending/Packing/Ready) are illustrative only.
- **Admin on buyer pages (today's behaviour):** `DashboardLayout` chooses the shell by role, so an admin visiting buyer pages gets the admin sidebar around buyer content. Preserved as is.
- **Packing checklist:** removed from scope (no backend support; local-only state would mislead).
- **Missing-data features** (reorder-usual, fast movers, tier hints, "next stop"): **owner decided:** derive client-side from existing endpoints (extra calls and some limits accepted), never new APIs; if a feature turns out too costly or impossible that way, it is dropped and flagged, not faked.
- **Fonts:** self-host via `@fontsource` packages (no runtime Google Fonts request; better on mobile data). My call.
- **SEO:** client-side titles/tags only; no pre-rendering or hosting change. My call.
- **Modal/dialog merge:** done incrementally per role (count call sites first), not all in Phase 0. My call.
- **Review points:** owner reviews the running app at the end of each phase before the next starts. My call.

- **Admin on phones (owner decided):** admin pages must work fully on phones (360px+), not just desktop/tablet. Tables adapt (card/list rows or prioritised columns with row drawers) instead of sideways scrolling; this increases Phase 2 effort and QA is run at 360/768/1280 for every role.
- **Uncommitted analytics work (owner decided):** committed as-is before the redesign starts, so restyling builds on it.

## 13. Open items for the builder
Exact title/description copy per route; which admin pages already expose audit data; confirm payment options and delivery-slot fields the checkout API actually supports (design only shows what exists); breakpoints and exact spacing scale; icon set (keep lucide-react).
