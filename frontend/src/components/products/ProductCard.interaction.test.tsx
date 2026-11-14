import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ProductCard } from './ProductCard';
import type { Product } from '../../types';

const product: Product = {
  id: 'p1',
  sku: 'RICE-25',
  name: 'Sona Masoori Rice',
  categoryTags: ['Grains'],
  quantity: 100,
  unit: 'bag',
  minStock: 10,
  minOrderQuantity: 1,
  price: 1100,
  sellingPrice: 1100,
  displayPrice: 1240,
  status: 'active',
  images: [],
  stockStatus: 'healthy',
  createdAt: '',
  updatedAt: '',
};

const renderCard = (props: Partial<React.ComponentProps<typeof ProductCard>>) =>
  render(
    <MemoryRouter>
      <ProductCard product={product} {...props} />
    </MemoryRouter>,
  );

describe('ProductCard interaction semantics', () => {
  it('has a single link (the product name) and no button nested inside any link', () => {
    const { container } = renderCard({ onAddToCart: () => {}, onWishlistToggle: () => {}, isInWishlist: false });
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveTextContent('Sona Masoori Rice');
    expect(links[0]).toHaveAttribute('href', '/buyer/products/p1');
    expect(container.querySelector('a button, a input')).toBeNull();
  });

  it('locks the stepper while a quantity request is in flight, then unlocks', async () => {
    let release: () => void = () => {};
    const slow = () => new Promise<void>((resolve) => (release = resolve));
    renderCard({ isInCart: true, cartQuantity: 2, onSetQuantity: slow });
    await userEvent.click(screen.getByRole('button', { name: 'Increase quantity' }));
    expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Decrease quantity' })).toBeDisabled();
    release();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeEnabled());
  });

  it('survives a rejected cart update without an unhandled rejection', async () => {
    const failing = () => Promise.reject(new Error('stock changed'));
    renderCard({ isInCart: true, cartQuantity: 1, onSetQuantity: failing });
    await userEvent.click(screen.getByRole('button', { name: 'Increase quantity' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeEnabled());
  });
});
