# Retail + Wholesale (Bundle) Pricing — Short Design

Date: 2026-12-13 · Size: small change (extends the existing pricing model) · Status: awaiting approval

## Intent and why
Products today have one buyer-facing price. The business wants two:
- **Retail price**: price of a single unit (what exists today: `selling_price`, `display_price`).
- **Wholesale price**: price of a **bundle** of units. The admin decides the bundle size and types in the bundle price.

Buyers see both on the same product and choose single unit or bundle (reference: BigHaat "Multipack" cards: pack size, % off, bundle price, per-unit price, "Save ₹X").

## Goals
- Admin can optionally define one bundle per product: units per bundle, bundle price, optional bundle MRP.
- Buyers can add a bundle to the cart and order it; totals, stock and order records are correct.
- Bundle prices get the same protections as retail: audit history and margin alert.

## Non-goals
- Several bundles per product (one only; see Approaches).
- Size variants of one product (1 ltr / 5 ltr); each size stays its own product.
- Separate wholesale-only buyer accounts or per-customer price tiers. Bundles are open to every buyer.
- Auto-deriving the bundle price from the unit price. The admin sets it.

## Anti-goals
- `cost_price` or margin data must never reach buyer responses (existing rule).
- A bundle price must never be silently applied to a retail line or vice versa.

## Approaches considered
- **A. Columns on `products` (chosen).** `bundle_size`, `bundle_price`, `bundle_display_price`. Null `bundle_size` = no bundle. Smallest change; matches how `selling_price` / `display_price` work today; price history and margin logic extend directly. Cost: going to several bundles later needs a migration.
- **B. `product_bundles` table limited to one row per product.** Easier to extend later, but needs a new model, joins in product/cart/pricing queries, and its own history. More work for flexibility not needed.

Chosen: A, as the user directed.

## Design

**Data**
- `products`: add `bundle_size INTEGER` (>= 2, nullable), `bundle_price DECIMAL(15,2)` (nullable), `bundle_display_price DECIMAL(15,2)` (nullable). Constraint: size and price are both set or both null.
- `price_history`: add `previous/new_bundle_price`, `previous/new_bundle_size`.
- `cart_items`: add `purchase_type` (`'unit'` | `'bundle'`, default `'unit'`). Unique key becomes `(user_id, product_id, purchase_type)` so the same product can be in the cart as units and as bundles.
- `order_items`: add `purchase_type` and `bundle_size` (snapshot). For a bundle line, `quantity` = number of bundles, `unit_price` = the bundle price at purchase time, `total_price` = quantity × bundle price.
- Idempotent migration in the style of the existing `ALTER TABLE ... IF NOT EXISTS` blocks in [createTables.js](../../../backend/src/models/createTables.js), plus a numbered SQL file in `backend/migrations/`.

**Behaviour**
- Stock check and deduction use units: a bundle line consumes `quantity × bundle_size` units. Stock warnings and "available" counts are in units.
- Cart and checkout recompute prices server-side from the product row (never trust client prices); a bundle line on a product whose bundle has since been removed is flagged and blocked at checkout.
- `min_order_quantity` applies to retail units only. (Builder's call: bundles ignore it, since a bundle is already a bulk quantity.)
- Derived values, computed on read like the existing discount fields: bundle per-unit price, bundle discount % vs. bundle MRP (or vs. `display_price × bundle_size` when no bundle MRP is set), "Save ₹X" vs. buying the same units at retail.
- Margin alert: bundle margin = (`bundle_price` − `cost_price × bundle_size`) / `bundle_price`, checked against `minimum_margin_percent`.

**API (admin)**
- Extend `PUT /pricing/:id` and `PUT /pricing/bulk` validation to accept the bundle fields and write `price_history`.
- Extend product create/update and `GET /pricing` / `GET /pricing/stats` / CSV export to include bundle fields. Cart and order endpoints accept `purchaseType`.
- Buyer-facing product/cart responses include bundle fields but not cost.

**Frontend**
- Admin: bundle section in the product form and pricing screen (size, bundle price, bundle MRP; shows live per-unit price and margin; warns below the margin floor).
- Buyer: bundle card under the unit price on the product card/detail (design per the reference screenshot); add-to-cart for unit or bundle; cart lines show "Pack of N × qty"; order details show the same from the snapshot.

**Tests**
- Backend: price/margin derivation, stock deduction for bundles, cart uniqueness per purchase type, order snapshot.
- Frontend (vitest, as existing): ProductCard with and without a bundle, cart line rendering.

## Calls made by me (please check)
- New `bundle_*` columns instead of reusing the existing, unused `products.wholesale_price` column (its meaning, per-unit or per-bundle, is undefined and nothing reads it). It stays untouched; remove it later if you want.
- The legacy `wholesaler` to `buyer` role mapping in `ensureUser.js` is left alone.
- `min_order_quantity` does not apply to bundles.
- Existing products and carts migrate with no bundle and `purchase_type = 'unit'`; behaviour for them is unchanged.

## Left to the builder
Exact column/constraint names, migration numbering, component layout details, and copy.
