# Retail + Wholesale (Bundle) Pricing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let admins define one wholesale bundle (units + price) per product, and let buyers purchase either single units (retail) or the bundle, with correct cart, stock, order and audit behaviour.

**Architecture:** Add nullable `bundle_*` columns to `products`, a `purchase_type` discriminator to `cart_items` / `order_items`, and one pure module (`bundlePricing.js`) that owns all bundle maths and validation. Cart and order code stay keyed by `productId`; `purchaseType` (default `'unit'`) is added as an optional parameter everywhere so existing callers keep working. Stock is always counted in units: `quantity × bundle_size` for bundle lines.

**Tech Stack:** Node/Express 5, PostgreSQL (`pg`, Joi), Jest (backend, `tests/**/*.test.js`); React + TypeScript, Vitest (frontend, colocated `*.test.ts(x)`).

**Spec:** [docs/superpowers/specs/2026-12-13-retail-wholesale-bundle-pricing-design.md](../specs/2026-12-13-retail-wholesale-bundle-pricing-design.md)

## Global Constraints
- One bundle per product; `bundle_size` integer **>= 2**; `bundle_size` and `bundle_price` are **both set or both null**. `bundle_display_price` is optional and requires a bundle.
- Columns: `products.bundle_size INTEGER`, `products.bundle_price DECIMAL(15,2)`, `products.bundle_display_price DECIMAL(15,2)`; `price_history.previous_bundle_price / new_bundle_price DECIMAL(15,2)`, `previous_bundle_size / new_bundle_size INTEGER`; `cart_items.purchase_type` and `order_items.purchase_type VARCHAR(10) NOT NULL DEFAULT 'unit' CHECK IN ('unit','bundle')`; `order_items.bundle_size INTEGER`.
- `cart_items` unique key becomes `(user_id, product_id, purchase_type)`.
- Bundle line: `quantity` = number of bundles; order `unit_price` = bundle price at purchase time; `total_price` = quantity × bundle price. Stock units = `quantity × bundle_size`.
- Prices always recomputed server-side from the product row; the client never supplies a price.
- `cost_price` and any margin figure never appear in buyer-facing responses (only when `includeCost` is true, as today).
- `min_order_quantity` applies to unit lines only.
- Bundle margin = `(bundle_price − cost_price × bundle_size) / bundle_price × 100`, compared with `minimum_margin_percent`.
- Existing products/carts migrate as "no bundle" / `purchase_type='unit'`; the legacy `products.wholesale_price` column is left untouched.
- Migrations are idempotent (`ADD COLUMN IF NOT EXISTS`), added both to `createTables.js` and as a numbered SQL file.

## Review Focus
1. Same product in cart as units **and** as a bundle: stock check and deduction must sum units across both lines (stock 10; 6 units + 1 bundle of 5 must be rejected, not each passed separately). Owned by Task 5.
2. Admin removes or changes a bundle while it sits in a buyer's cart: cart line is flagged `bundleUnavailable` and checkout is blocked with a clear message; if only the price changed, checkout charges the *current* bundle price. Owned by Tasks 4 and 5.
3. Half-set or invalid bundle input (`bundleSize: 1`, price without size, size without price, negative price) is rejected with 400, never stored. Owned by Tasks 1 and 3.
4. Bundle dearer than buying the same units at retail: allowed, but "Save ₹X" must be `null` (never negative or zero) and the admin UI warns. Owned by Tasks 1 and 8.
5. Missing `cost_price`: bundle margin is `null`, no alert, no `NaN` anywhere. Owned by Tasks 1 and 3.
6. Order history of a bundle order must keep showing the snapshot (size, price) after the admin later edits or removes the bundle. Owned by Task 5.

---

### Task 1: Bundle pricing module (pure functions)

**Files:**
- Create: `backend/src/utils/bundlePricing.js`
- Test: `backend/tests/unit/bundlePricing.test.js`

**Interfaces:**
- Produces:
  - `validateBundleInput({ bundleSize, bundlePrice, bundleDisplayPrice }): void` — throws `ValidationError` (from `src/utils/error`) per Global Constraints. Treats `undefined`/`null` as "unset"; both unset is valid (no bundle).
  - `computeBundleMetrics({ bundleSize, bundlePrice, bundleDisplayPrice, sellingPrice, displayPrice, costPrice, minimumMarginPercent }): BundleMetrics | null` — returns `null` when `bundleSize`/`bundlePrice` unset. `BundleMetrics = { size, price, displayPrice, perUnitPrice, discountPercent, savingsVsRetail, marginPercent, belowMarginFloor }`. Money values rounded to 2 dp. `discountPercent` base is `bundleDisplayPrice`, else `displayPrice × size`, else `null`. `savingsVsRetail = sellingPrice × size − price`, `null` if `<= 0`. `marginPercent` is `null` without a cost; `belowMarginFloor` is `false` when margin or floor is `null`.
  - `bundleUnits(quantity: number, bundleSize: number): number` — `quantity × bundleSize`.

- [ ] **Step 1: Write failing tests** in `bundlePricing.test.js`: (a) the spec example — size 3, price 1768, selling 614, display 938 → `perUnitPrice` 589.33, `savingsVsRetail` 74 (614×3−1768), `discountPercent` ≈ 37.17 via display×size = 2814; (b) explicit `bundleDisplayPrice` overrides the display×size base; (c) bundle dearer than retail → `savingsVsRetail === null`; (d) `costPrice` missing → `marginPercent === null`, `belowMarginFloor === false`; (e) cost 400, size 3, price 1768 → margin ≈ 32.13, floor 40 → `belowMarginFloor === true`; (f) `validateBundleInput` throws for `{bundleSize:1,bundlePrice:10}`, `{bundleSize:3}`, `{bundlePrice:10}`, `{bundleSize:3,bundlePrice:-1}`, `{bundleSize:2.5,bundlePrice:10}`, `{bundleDisplayPrice:50}` alone; passes for `{}` and `{bundleSize:null,bundlePrice:null}`; (g) `bundleUnits(2,5) === 10`.
- [ ] **Step 2:** Run `cd backend && npx jest tests/unit/bundlePricing.test.js` → FAIL (module missing).
- [ ] **Step 3:** Implement the three functions in `backend/src/utils/bundlePricing.js` (CommonJS, no DB access).
- [ ] **Step 4:** Re-run the test file → PASS.
- [ ] **Step 5:** `git add backend/src/utils/bundlePricing.js backend/tests/unit/bundlePricing.test.js && git commit -m "feat(pricing): add bundle pricing maths and validation"`

---

### Task 2: Database schema and migration

**Files:**
- Modify: `backend/src/models/createTables.js` (extend the existing `ALTER TABLE ... IF NOT EXISTS` block near line 536–562; also replace the `cart_items` unique constraint, see below)
- Create: `backend/migrations/008_bundle_pricing.sql`
- Modify: `backend/migrations/README.md` (add a 008 entry in the existing format)

**Interfaces:**
- Produces: the columns and constraints listed in Global Constraints. Later tasks assume `cart_items` has `purchase_type` and unique `(user_id, product_id, purchase_type)`, and `order_items` has `purchase_type`, `bundle_size`.

- [ ] **Step 1:** Add to `products`: the three bundle columns plus `CHECK ((bundle_size IS NULL) = (bundle_price IS NULL))` and `CHECK (bundle_size IS NULL OR bundle_size >= 2)` (named constraints, added only if absent via a `DO $$ ... IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = ...)` block).
- [ ] **Step 2:** Add `price_history` bundle columns; add `purchase_type` to `cart_items` and `order_items`, `bundle_size` to `order_items`.
- [ ] **Step 3:** Replace the cart unique key: drop the auto-named `cart_items_user_id_product_id_key` constraint if present, add unique index `uq_cart_items_user_product_type ON cart_items(user_id, product_id, purchase_type)`. (`ON CONFLICT` in Task 4 targets these three columns.) Mirror all of it in `008_bundle_pricing.sql`.
- [ ] **Step 4: Verify** — run `node scripts/runMigration.js` (read the script first for its arguments) twice against the dev DB; second run must be a no-op without errors. Then `node scripts/checkTables.js` or a `psql`/`pool.query` check of `information_schema.columns` showing every new column, and an `INSERT` of `bundle_size=1` into a scratch product failing the CHECK.
- [ ] **Step 5:** Commit `feat(db): add bundle pricing columns and purchase_type`.

---

### Task 3: Product model, admin pricing API and validation

**Files:**
- Modify: `backend/src/models/productModel.js` (`mapProductRow` :11, `createProduct` :65, `updateProduct` :351, `getAllPricingData` :752, `getPricingStats` :861, `updateProductPricing` :904, `getPriceHistory` :1121)
- Modify: `backend/src/middleware/validateRequest.js` (`updatePrice` :103; add the same optional bundle keys to the product create/update schemas in `productValidation.js`)
- Modify: `backend/src/controller/pricingController.js` (pass bundle fields through; include in CSV export and stats)
- Test: `backend/tests/unit/productBundleMapping.test.js`, `backend/tests/integration/bundle-pricing.test.js`

**Interfaces:**
- Consumes: `validateBundleInput`, `computeBundleMetrics` (Task 1).
- Produces:
  - `mapProductRow(row, includeCost)` now returns `product.bundle: { size, price, displayPrice, perUnitPrice, discountPercent, savingsVsRetail } | null`; when `includeCost` is true, also `marginPercent`, `belowMarginFloor`. No cost data otherwise.
  - Request body fields (product create/update and `PUT /pricing/:id`): `bundleSize`, `bundlePrice`, `bundleDisplayPrice` — each `Joi.number()...allow(null)`; `bundleSize` `Joi.number().integer().min(2).allow(null)`. Sending both `bundleSize: null, bundlePrice: null` clears the bundle.
  - `updateProductPricing(id, { costPrice, displayPrice, sellingPrice, minimumMarginPercent, bundleSize, bundlePrice, bundleDisplayPrice }, reason, changedBy)` writes `price_history` rows with `previous/new_bundle_price` and `previous/new_bundle_size` when either changed.
  - `GET /pricing` items include the `bundle` object (with cost fields); the `hasDiscount`/`minMargin`/`maxMargin` filters keep their retail meaning; stats gain `lowMarginBundleCount`.

- [ ] **Step 1: Write failing tests.** Unit (`productBundleMapping.test.js`): `mapProductRow` with a bundle row returns `bundle` without `marginPercent`; with `includeCost=true` it includes it; row without bundle → `bundle === null`; row with cost null → `marginPercent === null` (Review Focus 5). Integration (`bundle-pricing.test.js`, follow the harness in `tests/integration/order-flow.test.js`): admin `PUT /pricing/:id` with `{bundleSize:3,bundlePrice:1768}` → 200 and `GET /products/:id` shows `bundle.perUnitPrice === 589.33` and no `costPrice`; `{bundleSize:1,bundlePrice:10}` → 400; `{bundleSize:3}` alone → 400; `{bundleSize:null,bundlePrice:null}` clears; a `price_history` row exists with `new_bundle_price` 1768; a buyer token gets 403 on the endpoint.
- [ ] **Step 2:** Run `npx jest tests/unit/productBundleMapping.test.js tests/integration/bundle-pricing.test.js` → FAIL.
- [ ] **Step 3:** Implement. Call `validateBundleInput` on the merged result of (incoming ∪ existing row) inside `updateProductPricing` / `updateProduct` so a partial update (price only) cannot leave a half-set bundle; map `ValidationError` to HTTP 400 via the existing error handler. Extend `getAllPricingData` select and mapping; add bundle columns to the CSV in `exportPricing`.
- [ ] **Step 4:** Re-run the two test files, then `npm test` for regressions → PASS.
- [ ] **Step 5:** Commit `feat(pricing): admin-managed bundle price on products with history`.

---

### Task 4: Cart backend with purchase type

**Files:**
- Modify: `backend/src/models/cartModel.js` (`addToCart` :12, `getUserCart` :42, `updateCartItem` :135, `removeFromCart` :166, `getCartCount`, `isInCart`)
- Modify: `backend/src/controller/cartController.js` (`addToCart`, `updateCartItem`, `removeFromCart`), `backend/src/routes/cart.routes.js` (no new routes)
- Test: `backend/tests/integration/cart-bundle.test.js`

**Interfaces:**
- Consumes: `bundleUnits`, `mapProductRow` bundle shape (Tasks 1, 3).
- Produces:
  - `addToCart(userId, productId, quantity, purchaseType = 'unit')`, `updateCartItem(userId, productId, quantity, purchaseType = 'unit')`, `removeFromCart(userId, productId, purchaseType = 'unit')`, `isInCart(userId, productId, purchaseType = 'unit')`. `ON CONFLICT (user_id, product_id, purchase_type)`.
  - HTTP: `POST /cart` body `{ productId, quantity, purchaseType? }`; `PUT /cart/:productId` body `{ quantity, purchaseType? }`; `DELETE /cart/:productId?purchaseType=bundle`. Invalid `purchaseType` → 400. Adding `purchaseType:'bundle'` for a product with no bundle → 400 "This product has no bundle".
  - `getUserCart` items keep their current shape and add: `purchaseType: 'unit'|'bundle'`, `unitsRequired: number`, `linePrice: number` (price of ONE cart quantity: selling price, or bundle price), `bundleUnavailable: boolean` (bundle line whose product has no bundle now). Stock status/`hasStockIssue` are computed from `unitsRequired` vs available units, and for the same product across both lines combined. `min_order_quantity` check is skipped for bundle lines. Save-for-later and move-to-cart remain unit-only (a bundle line cannot be saved for later; responds 400).

- [ ] **Step 1: Write failing tests.** (a) add the same product as unit and as bundle → two separate rows; adding bundle twice increments one row; (b) `getUserCart` for bundle line (size 5, qty 2) → `unitsRequired === 10`, `linePrice === bundle price`; (c) stock 10, unit qty 6 + bundle(5) qty 1 → both lines `hasStockIssue === true` (Review Focus 1); (d) admin clears the bundle → line has `bundleUnavailable === true` (Review Focus 2); (e) `purchaseType:'bundle'` on non-bundle product → 400; (f) `DELETE ...?purchaseType=bundle` removes only the bundle row; (g) save-for-later of a bundle line → 400.
- [ ] **Step 2:** Run `npx jest tests/integration/cart-bundle.test.js` → FAIL.
- [ ] **Step 3:** Implement. Compute combined units per product in JS after the query (group by `product.id`).
- [ ] **Step 4:** Re-run the file and the existing cart tests → PASS.
- [ ] **Step 5:** Commit `feat(cart): support bundle lines alongside unit lines`.

---

### Task 5: Order placement and order records

**Files:**
- Modify: `backend/src/services/orderService.js` (`placeOrder` :47, `validateOrderPlacement` :761, order mapping in `getOrderDetails`/`getOrderByNumber`/`cancelOrder` stock restore at :700 — restore must use units)
- Modify: `backend/src/models/orderModel.js` (item insert ~:100, item mapping ~:51)
- Test: `backend/tests/integration/order-bundle.test.js`

**Interfaces:**
- Consumes: cart items with `purchaseType`, `unitsRequired`, `linePrice`, `bundleUnavailable` (Task 4); `bundleUnits`.
- Produces: order items gain `purchaseType` and `bundleSize` (null for unit lines); `unitPrice` holds the per-cart-quantity price (`linePrice`); `totalPrice = quantity × unitPrice`. `placeOrder` throws `BadRequestError` naming the product when a line is `bundleUnavailable`.

- [ ] **Step 1: Write failing tests.** (a) bundle(3)×2 at 1768 → order total 3536, item `purchaseType:'bundle'`, `bundleSize:3`, `unitPrice:1768`, stock reduced by 6; (b) stock 10 with unit×6 + bundle(5)×1 → `placeOrder` rejects, nothing deducted, cart intact (Review Focus 1); (c) bundle removed by admin before checkout → rejected with product name in the message; bundle price changed before checkout → charged the new price (Review Focus 2); (d) after admin edits then clears the bundle, `getOrderDetails` still returns the original `bundleSize` and `unitPrice` (Review Focus 6); (e) cancelling a bundle order restores `quantity × bundleSize` units; (f) mixed unit + bundle order for different products totals correctly.
- [ ] **Step 2:** Run `npx jest tests/integration/order-bundle.test.js` → FAIL.
- [ ] **Step 3:** In `placeOrder`: build `itemsToValidate` by **summing `unitsRequired` per `productId`** before `stockModel.validateStockAvailability`; price each line from `linePrice`; insert `purchase_type`/`bundle_size`; deduct stock **once per product** with the summed units. In cancel/restore paths, derive units from the stored `bundle_size`.
- [ ] **Step 4:** Re-run the new file plus `tests/integration/order-flow.test.js` and `order-with-address.test.js` → PASS.
- [ ] **Step 5:** Commit `feat(orders): place and record bundle purchases with unit-correct stock`.

---

### Task 6: Frontend types, services and cart state

**Files:**
- Modify: `frontend/src/types/product.types.ts`, `frontend/src/types/cart.types.ts`, `frontend/src/services/cart.service.ts`, `frontend/src/services/pricing.service.ts`, `frontend/src/context/CartContext.tsx`, `frontend/src/hooks/useCart.ts`, `frontend/src/utils/cartCalculations.ts`
- Create: `frontend/src/lib/bundle.ts`
- Test: `frontend/src/lib/bundle.test.ts`, `frontend/src/utils/cartCalculations.test.ts`

**Interfaces:**
- Produces:
  - `type PurchaseType = 'unit' | 'bundle'`.
  - `interface ProductBundle { size: number; price: number; displayPrice: number | null; perUnitPrice: number; discountPercent: number | null; savingsVsRetail: number | null; marginPercent?: number | null; belowMarginFloor?: boolean }`; `Product.bundle?: ProductBundle | null`.
  - `CartItem` gains `purchaseType: PurchaseType`, `unitsRequired: number`, `linePrice: number`, `bundleUnavailable: boolean`.
  - `cartLineKey(item: { product: { id: string }; purchaseType: PurchaseType }): string` → `` `${id}:${purchaseType}` `` in `lib/bundle.ts`, plus `formatBundleLabel(size: number, quantity: number): string` → `"Pack of 3 × 2"`.
  - `CartContext`/`cartService`: `addToCart(productId, quantity?, purchaseType?: PurchaseType)`, `updateQuantity(productId, quantity, purchaseType?: PurchaseType)`, `incrementQuantity/decrementQuantity(productId, currentQuantity, purchaseType?)`, `removeFromCart(productId, purchaseType?)`; all default to `'unit'`. Optimistic updates match on `cartLineKey`, not `product.id`. `isInCart(productId, purchaseType?)`.
  - `UpdatePricePayload`/`PriceData` in `pricing.service.ts` gain `bundleSize`, `bundlePrice`, `bundleDisplayPrice` (nullable).
  - `calculateInvoice`: subtotal from `linePrice × quantity`; MOQ violations only for `purchaseType === 'unit'`; `totalSavings` adds bundle `savingsVsRetail × quantity`.

- [ ] **Step 1: Write failing tests.** `bundle.test.ts`: `cartLineKey` differs for unit vs bundle of the same product; `formatBundleLabel(3,2) === 'Pack of 3 × 2'`. `cartCalculations.test.ts`: a bundle line with qty below the product's `minOrderQuantity` yields no MOQ violation, while the same quantity as a unit line does; subtotal uses `linePrice`; bundle `savingsVsRetail: null` contributes 0 savings (Review Focus 4).
- [ ] **Step 2:** `cd frontend && npx vitest run src/lib/bundle.test.ts src/utils/cartCalculations.test.ts` → FAIL.
- [ ] **Step 3:** Implement types, service signatures, context changes and `calculateInvoice` updates. Service calls send `purchaseType` in the body (add/update) or as a `?purchaseType=` query (delete).
- [ ] **Step 4:** Re-run both tests, then `npx tsc --noEmit` and `npx vitest run` → PASS, no type errors.
- [ ] **Step 5:** Commit `feat(frontend): bundle types, cart service and invoice maths`.

---

### Task 7: Buyer UI (product, cart, orders)

**Files:**
- Create: `frontend/src/components/products/BundleCard.tsx`
- Modify: `frontend/src/components/products/ProductCard.tsx`, `frontend/src/pages/buyer/ProductDetails.tsx`, `frontend/src/components/cart/CartItemCard.tsx`, `frontend/src/components/cart/index.ts`, `frontend/src/components/products/index.ts`, `frontend/src/pages/buyer/Cart.tsx`, `frontend/src/pages/buyer/OrderDetails.tsx`, `frontend/src/pages/admin/OrderDetails.tsx`, `frontend/src/pages/supervisor/OrderDetails.tsx`
- Test: `frontend/src/components/products/BundleCard.test.tsx`, extend `ProductCard.test.tsx`, create `frontend/src/components/cart/CartItemCard.test.tsx`

**Interfaces:**
- Consumes: `ProductBundle`, `PurchaseType`, `cartLineKey`, `formatBundleLabel`, cart context (Task 6).
- Produces: `BundleCard({ bundle, onAdd, disabled }: { bundle: ProductBundle; onAdd: () => void; disabled?: boolean })` rendering, per the reference screenshot: "Pack of {size}", `{discountPercent}% OFF` chip (hidden when null), bundle price with struck-through bundle MRP (hidden when null), `₹{perUnitPrice} / unit`, and "Save ₹{savingsVsRetail}" (hidden when null). Use existing design tokens/classes already used in `ProductCard.tsx`; no new colours.

- [ ] **Step 1: Write failing tests.** `BundleCard`: renders the spec example (size 3, price 1768, per-unit 589.33, save 74, 37% off); omits "Save" and the OFF chip when those are null; calls `onAdd` on click; button disabled when `disabled`. `ProductCard`: product with `bundle` shows a `BundleCard` and clicking it calls `addToCart(id, 1, 'bundle')`; product with `bundle: null` renders exactly as before (existing tests stay green); bundle hidden/disabled when product is out of stock. `CartItemCard`: bundle line shows "Pack of 3 × 2" and the bundle total; a `bundleUnavailable` line shows a warning and its quantity controls are disabled; "Save for later" is not rendered for bundle lines; +/− calls the context with `'bundle'`.
- [ ] **Step 2:** `npx vitest run src/components` → FAIL.
- [ ] **Step 3:** Implement. Cart list `key` uses `cartLineKey`. In the three `OrderDetails` pages render bundle lines from the order snapshot (`purchaseType`, `bundleSize`, `unitPrice`) as `formatBundleLabel(bundleSize, quantity)`; unit lines unchanged.
- [ ] **Step 4:** `npx vitest run` and `npx tsc --noEmit` → PASS. Then start the app (`/run`), open a product with a bundle as a buyer on a ~390px-wide viewport and on desktop: bundle card matches the reference layout, add bundle and add unit both land as separate cart lines, checkout succeeds.
- [ ] **Step 5:** Commit `feat(buyer): show and buy wholesale bundles`.

---

### Task 8: Admin UI

**Files:**
- Modify: `frontend/src/components/products/ProductFormModal.tsx`, `frontend/src/pages/admin/PricingManagement.tsx`, `frontend/src/services/pricing.service.ts` (payload plumbing from Task 6 already typed)
- Create: `frontend/src/components/products/BundleFields.tsx`
- Test: `frontend/src/components/products/BundleFields.test.tsx`

**Interfaces:**
- Produces: `BundleFields({ value, onChange, sellingPrice, costPrice, minimumMarginPercent }: { value: { bundleSize: string; bundlePrice: string; bundleDisplayPrice: string }; onChange: (v) => void; sellingPrice?: number; costPrice?: number; minimumMarginPercent?: number })`. Shows live per-unit price, discount and margin (computed with the same formulas as `computeBundleMetrics`; extract a shared pure helper in `lib/bundle.ts`: `previewBundle(...)`), a warning when `savingsVsRetail` is not positive ("Bundle costs more than buying singles"), a warning when below the margin floor, and a "Remove bundle" action that sets both size and price to `null`. Inline validation message when only one of size/price is filled or size < 2.

- [ ] **Step 1: Write failing tests** for `BundleFields`: typing size 3 / price 1768 with selling 614 shows "₹589.33 / unit" and save ₹74; price 2000 shows the "costs more than buying singles" warning (Review Focus 4); cost 400 + floor 40 shows the margin-floor warning; no cost → no margin line and no `NaN` text (Review Focus 5); size without price shows the validation message; "Remove bundle" emits `null` size and price.
- [ ] **Step 2:** `npx vitest run src/components/products/BundleFields.test.tsx` → FAIL.
- [ ] **Step 3:** Implement and wire into `ProductFormModal` (create/edit submit payload) and the `PricingManagement` row editor (calls `pricingService.updatePrice` with bundle fields; table gains a "Bundle" column showing "3 × ₹1768" or "—", with a low-margin badge from `belowMarginFloor`).
- [ ] **Step 4:** `npx vitest run`, `npx tsc --noEmit`, then in the running app as admin: set a bundle, confirm it appears on the buyer product card; set size 1 → blocked with message; remove bundle → buyer card disappears.
- [ ] **Step 5:** Commit `feat(admin): manage bundle size and price`.

---

### Task 9: Docs and full verification

**Files:**
- Modify: `API_REFERENCE.md` (new fields on product/pricing/cart/order endpoints, `purchaseType` param), `CART_IMPLEMENTATION_SUMMARY.md` (one short section on bundle lines)

- [ ] **Step 1:** Update the docs to match what Tasks 3–5 actually return.
- [ ] **Step 2:** Run `cd backend && npm test` and `cd frontend && npx vitest run && npx tsc --noEmit && npm run lint --if-present`. Expected: all green; report any pre-existing failures separately rather than hiding them.
- [ ] **Step 3:** End-to-end in the browser (use the `/run` skill): admin sets bundle → buyer adds 1 unit and 1 bundle of the same product → cart shows two lines → place COD order → admin/supervisor order pages show "Pack of N × q" → stock dropped by units + bundle units. Then admin clears the bundle and the old order still shows its snapshot.
- [ ] **Step 4:** Commit `docs: document bundle pricing`.
