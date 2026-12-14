import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../../components/layout', () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('../../hooks/usePageMeta', () => ({ usePageMeta: () => undefined }));
vi.mock('../../services', () => ({
  pricingService: {
    getAllPrices: vi.fn().mockResolvedValue([
      {
        id: 'p1', productId: 'p1', sku: 'SKU1', productName: 'Rice', sellingPrice: 614, costPrice: 400,
        bundleSize: 3, bundlePrice: 1768,
        bundle: { size: 3, price: 1768, displayPrice: null, perUnitPrice: 589.33, discountPercent: null,
          savingsVsRetail: 74, marginPercent: 32.1, belowMarginFloor: true },
      },
    ]),
    getStats: vi.fn().mockResolvedValue({ totalProducts: 1, lowMarginProducts: 2, lowMarginBundleCount: 5, productsOnOffer: 0 }),
  },
}));

import { PricingManagement } from './PricingManagement';

describe('PricingManagement bundle UI', () => {
  it('shows the low-margin bundle count as its own stat card and the bundle column', async () => {
    render(<MemoryRouter><PricingManagement /></MemoryRouter>);
    const title = await screen.findByText('LOW MARGIN BUNDLES');
    expect(title).toBeVisible();
    // value rendered next to the title, in a sibling of the LOW MARGIN ALERTS card (not nested inside its svg)
    expect(title.closest('svg')).toBeNull();
    await waitFor(() => expect(screen.getAllByText(/3 × ₹1768\.00/).length).toBeGreaterThan(0));
    expect(screen.getAllByText(/Bundle below min margin/).length).toBeGreaterThan(0);
  });
});
