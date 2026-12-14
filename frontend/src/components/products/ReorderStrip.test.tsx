import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const addToCart = vi.fn().mockResolvedValue(undefined);
vi.mock('../../firebase', () => ({ auth: {}, default: {} }));
vi.mock('../../context/CartContext', () => ({ useCart: () => ({ refreshCart: vi.fn().mockResolvedValue(undefined) }) }));
vi.mock('../../services/cart.service', () => ({ cartService: { addToCart: (...a: unknown[]) => addToCart(...a) } }));
vi.mock('../../utils/toast', () => ({ showErrorToast: vi.fn(), showSuccessToast: vi.fn() }));
vi.mock('../../services/order.service', () => ({
  orderService: {
    getMyOrders: vi.fn().mockResolvedValue({
      data: {
        orders: [
          {
            id: 'o1', orderNumber: 'ORD-1', orderStatus: 'delivered', createdAt: '2026-12-01T00:00:00Z',
            items: [
              { id: 'i1', productId: 'p1', productName: 'Glycel', quantity: 2, totalPrice: 3536, purchaseType: 'bundle', bundleSize: 12 },
              { id: 'i2', productId: 'p1', productName: 'Glycel', quantity: 3, totalPrice: 1842, purchaseType: 'unit', bundleSize: null },
            ],
          },
        ],
      },
    }),
  },
}));

import { ReorderStrip } from './ReorderStrip';

describe('ReorderStrip with bundle lines', () => {
  it('shows the pack and re-adds bundle lines as bundles', async () => {
    render(<MemoryRouter><ReorderStrip /></MemoryRouter>);
    expect(await screen.findByText('Pack of 12 × 2')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /add all to cart/i }));
    expect(addToCart).toHaveBeenCalledWith('p1', 2, 'bundle');
    expect(addToCart).toHaveBeenCalledWith('p1', 3, 'unit');
  });
});
