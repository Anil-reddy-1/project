import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { CartItemCard } from './CartItemCard';
import type { CartItem } from '../../types/cart.types';

const bundle = { size: 3, price: 1768, displayPrice: 2814, perUnitPrice: 589.33, discountPercent: 37.17, savingsVsRetail: 74 };

const make = (over: Partial<CartItem> = {}, product: Partial<CartItem['product']> = {}): CartItem =>
  ({
    cartItemId: 'c1',
    quantity: 2,
    purchaseType: 'bundle',
    unitsRequired: 6,
    linePrice: 1768,
    bundleUnavailable: false,
    addedAt: '',
    updatedAt: '',
    product: {
      id: 'p1', sku: 'GLY-1', name: 'Glycel', categoryTags: [], quantity: 100, unit: 'ltr', minStock: 0,
      minOrderQuantity: 4, price: 614, sellingPrice: 614, displayPrice: 938, status: 'active', images: [],
      availableQuantity: 100, stockStatus: 'healthy', hasStockIssue: false, createdAt: '', updatedAt: '',
      bundle,
      ...product,
    },
    ...over,
  }) as CartItem;

const handlers = () => ({
  onQuantityChange: vi.fn().mockResolvedValue(undefined),
  onRemove: vi.fn().mockResolvedValue(undefined),
  onSaveForLater: vi.fn().mockResolvedValue(undefined),
  onMoveToWishlist: vi.fn().mockResolvedValue(undefined),
});

const renderItem = (item: CartItem, h = handlers()) => {
  render(
    <MemoryRouter>
      <CartItemCard item={item} {...h} />
    </MemoryRouter>,
  );
  return h;
};

describe('CartItemCard bundle line', () => {
  it('shows the pack label, bundle total and per-bundle price', () => {
    renderItem(make());
    expect(screen.getAllByText('Pack of 3 × 2').length).toBeGreaterThan(0);
    expect(screen.getAllByText('₹3536.00').length).toBeGreaterThan(0);
  });

  it('does not show a Below MOQ warning for a bundle quantity under the product MOQ', () => {
    renderItem(make());
    expect(screen.queryByText(/below moq/i)).toBeNull();
  });

  it('hides Save for later and Wishlist for bundle lines but keeps Remove', () => {
    renderItem(make());
    expect(screen.queryByTitle('Save for later')).toBeNull();
    expect(screen.queryByTitle('Move to wishlist')).toBeNull();
    expect(screen.getByTitle('Remove from cart')).toBeInTheDocument();
  });

  it('keeps Save for later and Wishlist on unit lines', () => {
    renderItem(make({ purchaseType: 'unit', unitsRequired: 2, linePrice: 614 }, { bundle: null }));
    expect(screen.getByTitle('Save for later')).toBeInTheDocument();
    expect(screen.getByTitle('Move to wishlist')).toBeInTheDocument();
  });

  it('reports quantity changes and removal with the bundle purchase type', async () => {
    const h = renderItem(make());
    await userEvent.click(screen.getByRole('button', { name: 'Increase quantity' }));
    expect(h.onQuantityChange).toHaveBeenLastCalledWith('p1', 3, 'bundle');
    await userEvent.click(screen.getByRole('button', { name: 'Decrease quantity' }));
    expect(h.onQuantityChange).toHaveBeenLastCalledWith('p1', 1, 'bundle');
    await userEvent.click(screen.getByTitle('Remove from cart'));
    expect(h.onRemove).toHaveBeenCalledWith('p1', 'bundle');
  });

  it('flags an unavailable bundle, disables the quantity controls, and still allows removal', async () => {
    const h = renderItem(make({ bundleUnavailable: true, linePrice: 0, unitsRequired: 0 }, { bundle: null, hasStockIssue: true }));
    expect(screen.getByText(/no longer available as you added it/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Decrease quantity' })).toBeDisabled();
    expect(screen.getByRole('spinbutton')).toBeDisabled();
    await userEvent.click(screen.getByTitle('Remove from cart'));
    expect(h.onRemove).toHaveBeenCalledWith('p1', 'bundle');
  });

  it('unit lines still report the unit purchase type', async () => {
    const h = renderItem(make({ purchaseType: 'unit', quantity: 5, unitsRequired: 5, linePrice: 614 }, { bundle: null }));
    await userEvent.click(screen.getByRole('button', { name: 'Increase quantity' }));
    expect(h.onQuantityChange).toHaveBeenLastCalledWith('p1', 6, 'unit');
  });
});
