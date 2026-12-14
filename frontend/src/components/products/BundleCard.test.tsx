import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BundleCard } from './BundleCard';
import type { ProductBundle } from '../../types';

const bundle: ProductBundle = {
  size: 3,
  price: 1768,
  displayPrice: 2814,
  perUnitPrice: 589.33,
  discountPercent: 37.17,
  savingsVsRetail: 74,
};

describe('BundleCard', () => {
  it('shows pack size, price, MRP, per-unit price, discount and saving (reference example)', () => {
    render(<BundleCard bundle={bundle} onAdd={vi.fn()} />);
    expect(screen.getByText('Pack of 3')).toBeInTheDocument();
    expect(screen.getByText('₹1,768')).toBeInTheDocument();
    expect(screen.getByText('₹2,814')).toBeInTheDocument();
    expect(screen.getByText('₹589.33 / unit')).toBeInTheDocument();
    expect(screen.getByText('37% off')).toBeInTheDocument();
    expect(screen.getByText('Save ₹74')).toBeInTheDocument();
  });

  it('omits the discount chip, MRP and saving when they are null, without printing null/NaN', () => {
    const { container } = render(
      <BundleCard bundle={{ ...bundle, displayPrice: null, discountPercent: null, savingsVsRetail: null }} onAdd={vi.fn()} />,
    );
    expect(screen.queryByText(/off$/)).toBeNull();
    expect(screen.queryByText(/^Save/)).toBeNull();
    expect(container.querySelector('s')).toBeNull();
    expect(container.textContent).not.toMatch(/NaN|undefined|null/);
  });

  it('calls onAdd when the add button is clicked', async () => {
    const onAdd = vi.fn();
    render(<BundleCard bundle={bundle} onAdd={onAdd} />);
    await userEvent.click(screen.getByRole('button', { name: /add pack of 3/i }));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it('disables the add button when disabled', async () => {
    const onAdd = vi.fn();
    render(<BundleCard bundle={bundle} onAdd={onAdd} disabled />);
    const btn = screen.getByRole('button', { name: /add pack of 3/i });
    expect(btn).toBeDisabled();
    await userEvent.click(btn);
    expect(onAdd).not.toHaveBeenCalled();
  });

  it('shows how many packs are already in the cart', () => {
    render(<BundleCard bundle={bundle} onAdd={vi.fn()} inCartQuantity={2} />);
    expect(screen.getByText('2 in cart')).toBeInTheDocument();
  });
});
