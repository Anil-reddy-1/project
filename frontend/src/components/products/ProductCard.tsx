/**
 * ProductCard — storefront card with price, stock and in-place cart stepper.
 * Add → becomes "− qty +" once the product is in the cart (when onSetQuantity is provided).
 */

import { useState } from 'react';
import { Heart, ShoppingCart, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Product } from '../../types';
import { getPrimaryImageUrl } from '../../utils/productUtils';
import { PriceBlock } from '../ui/PriceBlock';
import { StockPill } from '../ui/StockPill';
import { QuantityStepper } from '../ui/QuantityStepper';
import { BundleCard } from './BundleCard';

interface ProductCardProps {
  product: Product;
  isInWishlist?: boolean;
  isInCart?: boolean;
  cartQuantity?: number;
  onWishlistToggle?: (productId: string, isInWishlist: boolean) => void;
  onAddToCart?: (productId: string, quantity?: number) => void;
  /** Called with the new quantity from the stepper; 0 means remove from cart. */
  onSetQuantity?: (productId: string, quantity: number) => void | Promise<void>;
  onViewCart?: () => void;
  showRemoveButton?: boolean;
  /** Adds one wholesale bundle to the cart. The bundle card is only shown when this is provided. */
  onAddBundle?: (productId: string) => void | Promise<void>;
  /** Number of this product's bundles already in the cart */
  bundleCartQuantity?: number;
}

const stop = (e: React.SyntheticEvent) => {
  e.preventDefault();
  e.stopPropagation();
};

export function ProductCard({
  product,
  isInWishlist = false,
  isInCart = false,
  cartQuantity = 0,
  onWishlistToggle,
  onAddToCart,
  onSetQuantity,
  onViewCart,
  showRemoveButton = false,
  onAddBundle,
  bundleCartQuantity = 0,
}: ProductCardProps) {
  const [isWishlistLoading, setIsWishlistLoading] = useState(false);
  const [isCartLoading, setIsCartLoading] = useState(false);
  const [isQtyPending, setIsQtyPending] = useState(false);

  const handleWishlistClick = async (e: React.MouseEvent) => {
    stop(e);
    if (!onWishlistToggle || isWishlistLoading) return;
    setIsWishlistLoading(true);
    try {
      await onWishlistToggle(product.id, isInWishlist);
    } catch {
      /* the wishlist hook reports the failure */
    } finally {
      setIsWishlistLoading(false);
    }
  };

  const handleAddToCart = async (e: React.MouseEvent) => {
    stop(e);
    if (!onAddToCart || isCartLoading) return;
    setIsCartLoading(true);
    try {
      // Add with MOQ as default quantity
      await onAddToCart(product.id, product.minOrderQuantity || 1);
    } catch {
      /* the cart hook reports the failure */
    } finally {
      setIsCartLoading(false);
    }
  };

  const handleSetQuantity = async (n: number) => {
    if (!onSetQuantity || isQtyPending) return;
    setIsQtyPending(true);
    try {
      await onSetQuantity(product.id, n);
    } catch {
      /* the cart hook reports the failure */
    } finally {
      setIsQtyPending(false);
    }
  };

  const isOutOfStock = product.quantity === 0;
  const isLowStock = product.stockStatus === 'low';
  const price = product.sellingPrice ?? product.price;
  const maxQty = product.quantity > 0 ? product.quantity : undefined;
  const showStepper = isInCart && cartQuantity > 0 && !showRemoveButton && !!onSetQuantity;
  const showBundle = !!product.bundle && !!onAddBundle && !showRemoveButton;
  // A bundle can only be bought while a whole bundle is in stock
  const bundleDisabled = !product.bundle || product.quantity < product.bundle.size;

  return (
    <div className="group relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-soft">
      {/* Image */}
      <div className="relative aspect-[4/3] overflow-hidden bg-sunk">
        <img
          src={getPrimaryImageUrl(product, '/placeholder-product.png')}
          alt={product.name}
          width="480"
          height="360"
          loading="lazy"
          className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${isOutOfStock ? 'opacity-60' : ''}`}
        />

        {product.discountPercent && product.discountPercent > 0 ? (
          <span className="absolute left-3 top-3 rounded-full bg-forest px-2.5 py-1 text-xs font-semibold text-white">
            {Math.round(product.discountPercent)}% off
          </span>
        ) : null}

        {!showRemoveButton && onWishlistToggle && (
          <button
            type="button"
            onClick={handleWishlistClick}
            disabled={isWishlistLoading}
            className="absolute right-3 top-3 z-20 grid h-11 w-11 place-items-center rounded-full border border-line bg-surface/95 transition-colors hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/40 disabled:opacity-60"
            aria-label={isInWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
            aria-pressed={isInWishlist}
          >
            <Heart className={`h-4 w-4 transition-colors ${isInWishlist ? 'fill-gold text-gold-ink' : 'text-ink-2'}`} />
          </button>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex min-h-5 items-center justify-between gap-2">
          {product.categoryTags?.length > 0 && (
            <span className="truncate text-xs font-semibold uppercase tracking-[0.14em] text-gold-ink">
              {product.categoryTags[0]}
            </span>
          )}
          {product.minOrderQuantity > 1 && (
            <span className="ml-auto shrink-0 text-xs text-ink-2">MOQ {product.minOrderQuantity}</span>
          )}
        </div>

        <h3 className="line-clamp-2 font-display text-[17px] font-medium leading-snug text-ink">
          <Link
            to={`/buyer/products/${product.id}`}
            className="after:absolute after:inset-0 after:rounded-card after:content-[''] focus:outline-none focus-visible:after:ring-2 focus-visible:after:ring-forest/40"
          >
            {product.name}
          </Link>
        </h3>
        <p className="mt-1 text-xs text-ink-2">SKU {product.sku}</p>

        <div className="mt-3">
          <StockPill stock={product.quantity} lowThreshold={isLowStock ? product.quantity : 0} />
        </div>

        <div className="mt-auto pt-4">
          <PriceBlock
            price={price}
            mrp={product.displayPrice ?? undefined}
            unit={product.unit}
          />
          {product.discountAmount && product.discountAmount > 0 ? (
            <p className="mt-0.5 text-xs font-medium text-[#1B5A3F]">You save ₹{product.discountAmount.toLocaleString('en-IN')}</p>
          ) : null}
        </div>

        {showBundle && product.bundle && (
          <div className="mt-3">
            <BundleCard
              bundle={product.bundle}
              onAdd={() => onAddBundle?.(product.id)}
              disabled={bundleDisabled}
              inCartQuantity={bundleCartQuantity}
            />
          </div>
        )}

        {/* Actions */}
        <div className="mt-4 flex gap-2">
          {showRemoveButton && onWishlistToggle && (
            <button
              type="button"
              onClick={handleWishlistClick}
              disabled={isWishlistLoading}
              className="relative z-20 h-11 flex-1 rounded-ctl border border-line bg-surface px-3 text-sm font-semibold text-ink transition-colors hover:border-bad/40 hover:text-bad focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isWishlistLoading ? '…' : 'Remove'}
            </button>
          )}

          {showStepper ? (
            <div className="relative z-20 w-full space-y-1.5">
              <QuantityStepper
                value={cartQuantity}
                min={0}
                max={maxQty}
                onChange={handleSetQuantity}
                disabled={isQtyPending}
                unit={product.unit}
              />
              {onViewCart && (
                <button
                  type="button"
                  onClick={(e) => {
                    stop(e);
                    onViewCart();
                  }}
                  className="relative z-20 flex w-full items-center justify-center gap-1.5 text-xs font-semibold text-forest underline-offset-4 hover:underline"
                >
                  <Check className="h-3.5 w-3.5 text-ok" aria-hidden="true" />
                  In cart · View cart
                </button>
              )}
            </div>
          ) : isInCart && !showRemoveButton ? (
            <button
              type="button"
              onClick={(e) => {
                stop(e);
                onViewCart?.();
              }}
              className="relative z-20 flex h-11 w-full items-center justify-center gap-1.5 rounded-ctl border border-forest/30 bg-surface px-4 text-sm font-semibold text-forest transition-colors hover:border-forest hover:bg-paper focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
            >
              <Check className="h-4 w-4 text-ok" aria-hidden="true" />
              View cart ({cartQuantity})
            </button>
          ) : (
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isOutOfStock || isCartLoading || !onAddToCart}
              className={`${showRemoveButton ? 'flex-1' : 'w-full'} relative z-20 flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-ctl px-2 text-sm font-semibold transition-colors sm:px-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/40 ${
                isOutOfStock || isCartLoading || !onAddToCart
                  ? 'cursor-not-allowed bg-sunk text-ink-3'
                  : 'bg-forest text-white hover:bg-forest-2'
              }`}
            >
              {isCartLoading ? (
                '…'
              ) : (
                <>
                  <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                  {isOutOfStock ? 'Out of stock' : 'Add to cart'}
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
