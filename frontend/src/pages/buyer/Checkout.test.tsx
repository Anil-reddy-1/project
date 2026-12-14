import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { CartItem } from '../../types/cart.types';

const bundle = { size: 3, price: 1768, displayPrice: null, perUnitPrice: 589.33, discountPercent: null, savingsVsRetail: 74 };
const product = {
  id: 'p1', sku: 'GLY-1', name: 'Glycel', categoryTags: [], quantity: 100, unit: 'ltr', minStock: 0,
  minOrderQuantity: 1, price: 614, sellingPrice: 614, displayPrice: 614, status: 'active', images: [],
  availableQuantity: 100, stockStatus: 'healthy', hasStockIssue: false, createdAt: '', updatedAt: '', bundle,
};
const items = [
  { cartItemId: 'c1', quantity: 2, purchaseType: 'bundle', unitsRequired: 6, linePrice: 1768, bundleUnavailable: false, product },
] as unknown as CartItem[];

vi.mock('../../components/layout', () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('../../firebase', () => ({ auth: {}, default: {} }));
vi.mock('../../hooks/usePageMeta', () => ({ usePageMeta: () => undefined }));
vi.mock('../../context/CartContext', () => ({
  useCart: () => ({ cartItems: items, loading: false, refreshCart: vi.fn() }),
}));
vi.mock('../../hooks/useCheckout', () => ({
  useCheckout: () => ({
    placeOrder: vi.fn(), validateOrder: vi.fn(), loading: false, validating: false, validationErrors: [],
  }),
}));
vi.mock('../../services/address.service', () => ({
  addressService: { getAddressList: vi.fn().mockResolvedValue([{ id: 'a1', isDefault: true, fullName: 'A', phone: '1', addressLine1: 'x', city: 'c', state: 's', pincode: '1', label: 'Home' }]) },
}));

import { Checkout } from './Checkout';

describe('Checkout with a bundle line', () => {
  it('charges and displays the bundle price, not the retail price times quantity', async () => {
    const { container } = render(<MemoryRouter><Checkout /></MemoryRouter>);
    await screen.findByText('Glycel', {}, { timeout: 3000 }).catch((e) => { console.log('DOM:', container.textContent?.slice(0, 300)); throw e; });
    // 2 bundles x ₹1768 = ₹3536 (retail x qty would be ₹1228)
    expect(container.textContent).toContain('₹3536.00');
    expect(container.textContent).not.toContain('₹1228.00');
    expect(container.textContent).toContain('Pack of 3 × 2');
    // units to be delivered: 6, not 2
    expect(container.textContent).toMatch(/6 units/);
  });
});
