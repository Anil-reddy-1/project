import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ProductCard } from './ProductCard';
import type { Product } from '../../types';

const base: Product = {
  id: 'p1',
  sku: 'RICE-25',
  name: 'Sona Masoori Rice',
  categoryTags: ['Grains'],
  quantity: 100,
  unit: 'bag',
  minStock: 10,
  minOrderQuantity: 2,
  price: 1100,
  sellingPrice: 1100,
  displayPrice: 1240,
  discountAmount: 140,
  discountPercent: 11.3,
  status: 'active',
  images: [],
  stockStatus: 'healthy',
  createdAt: '',
  updatedAt: '',
};

const renderCard = (props: Partial<React.ComponentProps<typeof ProductCard>> = {}, product: Product = base) =>
  render(
    <MemoryRouter>
      <ProductCard product={product} {...props} />
    </MemoryRouter>,
  );

describe('ProductCard', () => {
  it('shows price, MRP, savings and stock', () => {
    renderCard({ onAddToCart: vi.fn() });
    expect(screen.getByText('₹1,100')).toBeInTheDocument();
    expect(screen.getByText('₹1,240')).toBeInTheDocument();
    expect(screen.getByText('11% off', { selector: 'span.rounded-full' })).toBeInTheDocument();
    expect(screen.getByText('In stock')).toBeInTheDocument();
  });

  it('adds with the minimum order quantity', async () => {
    const onAddToCart = vi.fn();
    renderCard({ onAddToCart });
    await userEvent.click(screen.getByRole('button', { name: /add to cart/i }));
    expect(onAddToCart).toHaveBeenCalledWith('p1', 2);
  });

  it('turns into a quantity stepper when in cart and reports changes (0 removes)', async () => {
    const onSetQuantity = vi.fn();
    renderCard({ isInCart: true, cartQuantity: 1, onSetQuantity, onAddToCart: vi.fn() });
    expect(screen.queryByRole('button', { name: /add to cart/i })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Increase quantity' }));
    expect(onSetQuantity).toHaveBeenLastCalledWith('p1', 2);
    await userEvent.click(screen.getByRole('button', { name: 'Decrease quantity' }));
    expect(onSetQuantity).toHaveBeenLastCalledWith('p1', 0);
  });

  it('caps the stepper at available stock', () => {
    renderCard({ isInCart: true, cartQuantity: 100, onSetQuantity: vi.fn() });
    expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeDisabled();
  });

  it('cannot add an out-of-stock product', () => {
    renderCard({ onAddToCart: vi.fn() }, { ...base, quantity: 0, stockStatus: 'out' });
    expect(screen.getByRole('button', { name: /out of stock/i })).toBeDisabled();
  });

  it('renders cleanly without MRP, discount or images', () => {
    const { container } = renderCard(
      { onAddToCart: vi.fn() },
      { ...base, displayPrice: null, discountAmount: null, discountPercent: null },
    );
    expect(container.querySelector('s')).toBeNull();
    expect(container.textContent).not.toMatch(/NaN|undefined|null/);
    expect(container.querySelector('img')).toHaveAttribute('src', '/placeholder-product.png');
  });

  it('wishlist toggle reports the current state', async () => {
    const onWishlistToggle = vi.fn();
    renderCard({ onWishlistToggle, isInWishlist: true });
    await userEvent.click(screen.getByRole('button', { name: 'Remove from wishlist' }));
    expect(onWishlistToggle).toHaveBeenCalledWith('p1', true);
  });
});

describe('ProductCard wholesale bundle', () => {
  const bundle = { size: 3, price: 3200, displayPrice: 3720, perUnitPrice: 1066.67, discountPercent: 14, savingsVsRetail: 100 };

  it('shows the bundle card and reports adding the bundle', async () => {
    const onAddBundle = vi.fn();
    renderCard({ onAddToCart: vi.fn(), onAddBundle }, { ...base, bundle });
    expect(screen.getByText('Pack of 3')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /add pack of 3/i }));
    expect(onAddBundle).toHaveBeenCalledWith('p1');
  });

  it('renders exactly as before for a product without a bundle', () => {
    renderCard({ onAddToCart: vi.fn(), onAddBundle: vi.fn() }, { ...base, bundle: null });
    expect(screen.queryByText(/Pack of/)).toBeNull();
  });

  it('disables the bundle when the product is out of stock or has fewer units than one bundle', () => {
    const { unmount } = renderCard({ onAddBundle: vi.fn() }, { ...base, bundle, quantity: 0, stockStatus: 'out' });
    expect(screen.getByRole('button', { name: /add pack of 3/i })).toBeDisabled();
    unmount();
    renderCard({ onAddBundle: vi.fn() }, { ...base, bundle, quantity: 2 });
    expect(screen.getByRole('button', { name: /add pack of 3/i })).toBeDisabled();
  });

  it('does not show a bundle card without an onAddBundle handler (e.g. wishlist remove view)', () => {
    renderCard({ onAddToCart: vi.fn() }, { ...base, bundle });
    expect(screen.queryByText(/Pack of/)).toBeNull();
  });
});
