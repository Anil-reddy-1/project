import type { PurchaseType } from '../types/product.types';

interface CartLineRef {
  product: { id: string };
  purchaseType: PurchaseType;
}

/** Stable identity of a cart line: the same product can be in the cart as units and as bundles. */
export function cartLineKey(item: CartLineRef): string {
  return `${item.product.id}:${item.purchaseType}`;
}

/** "Pack of 3 × 2": bundle size and how many bundles. */
export function formatBundleLabel(size: number, quantity: number): string {
  return `Pack of ${size} × ${quantity}`;
}

/** Find the cart line for a product and purchase type (unit by default). */
export function findCartLine<T extends CartLineRef>(
  items: T[],
  productId: string,
  purchaseType: PurchaseType = 'unit',
): T | undefined {
  return items.find((i) => i.product.id === productId && i.purchaseType === purchaseType);
}
