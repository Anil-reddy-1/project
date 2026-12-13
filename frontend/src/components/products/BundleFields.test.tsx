import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BundleFields, type BundleFieldsValue } from './BundleFields';

const empty: BundleFieldsValue = { bundleSize: '', bundlePrice: '', bundleDisplayPrice: '' };

function renderFields(value: BundleFieldsValue, extra: Record<string, number> = {}, onChange = vi.fn()) {
  render(<BundleFields value={value} onChange={onChange} {...extra} />);
  return onChange;
}

describe('BundleFields', () => {
  it('previews per-unit price and saving against the selling price', () => {
    renderFields({ bundleSize: '3', bundlePrice: '1768', bundleDisplayPrice: '' }, { sellingPrice: 614 });
    expect(screen.getByText(/₹589\.33 \/ unit/)).toBeInTheDocument();
    expect(screen.getByText(/Save ₹74/)).toBeInTheDocument();
  });

  it('warns when the bundle costs more than buying singles', () => {
    renderFields({ bundleSize: '3', bundlePrice: '2000', bundleDisplayPrice: '' }, { sellingPrice: 614 });
    expect(screen.getByText(/costs more than buying singles/i)).toBeInTheDocument();
  });

  it('warns when the bundle margin is below the floor', () => {
    renderFields(
      { bundleSize: '3', bundlePrice: '1768', bundleDisplayPrice: '' },
      { sellingPrice: 614, costPrice: 540, minimumMarginPercent: 40 },
    );
    expect(screen.getByText(/below the minimum margin/i)).toBeInTheDocument();
  });

  it('shows no margin line and never NaN without a cost price', () => {
    const { container } = render(
      <BundleFields value={{ bundleSize: '3', bundlePrice: '1768', bundleDisplayPrice: '' }} onChange={vi.fn()} sellingPrice={614} />,
    );
    expect(screen.queryByText(/margin/i)).not.toBeInTheDocument();
    expect(container.textContent).not.toMatch(/NaN/);
  });

  it('shows a validation message when only the size is filled', () => {
    renderFields({ bundleSize: '3', bundlePrice: '', bundleDisplayPrice: '' });
    expect(screen.getByRole('alert')).toHaveTextContent(/both/i);
  });

  it('Remove bundle emits empty size, price and MRP', () => {
    const onChange = renderFields({ bundleSize: '3', bundlePrice: '1768', bundleDisplayPrice: '2000' });
    fireEvent.click(screen.getByRole('button', { name: /remove bundle/i }));
    expect(onChange).toHaveBeenCalledWith(empty);
  });

  it('emits the merged value when typing', () => {
    const onChange = renderFields({ bundleSize: '3', bundlePrice: '', bundleDisplayPrice: '' });
    fireEvent.change(screen.getByLabelText(/bundle price/i), { target: { value: '1768' } });
    expect(onChange).toHaveBeenCalledWith({ bundleSize: '3', bundlePrice: '1768', bundleDisplayPrice: '' });
  });
});
