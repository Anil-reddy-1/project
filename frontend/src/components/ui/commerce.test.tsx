import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QuantityStepper } from './QuantityStepper';
import { PriceBlock, formatINR } from './PriceBlock';
import { StockPill } from './StockPill';
import { Timeline } from './Timeline';
import { TIMELINE_STEPS } from '../../lib/status';

describe('QuantityStepper', () => {
  it('increments and decrements within bounds', async () => {
    const onChange = vi.fn();
    render(<QuantityStepper value={3} min={1} max={5} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Increase quantity' }));
    expect(onChange).toHaveBeenLastCalledWith(4);
    await userEvent.click(screen.getByRole('button', { name: 'Decrease quantity' }));
    expect(onChange).toHaveBeenLastCalledWith(2);
  });

  it('disables at the limits so quantity can never leave [min, max]', () => {
    const { rerender } = render(<QuantityStepper value={5} min={1} max={5} onChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeDisabled();
    rerender(<QuantityStepper value={1} min={1} max={5} onChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Decrease quantity' })).toBeDisabled();
  });

  it('min 0 lets the stepper reach zero (used to remove a cart line)', async () => {
    const onChange = vi.fn();
    render(<QuantityStepper value={1} min={0} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Decrease quantity' }));
    expect(onChange).toHaveBeenCalledWith(0);
  });

  it('tolerates a NaN value and announces the number', () => {
    render(<QuantityStepper value={Number.NaN} min={0} onChange={() => {}} />);
    expect(screen.getByText('0')).toHaveAttribute('aria-live', 'polite');
  });

  it('disables both buttons when disabled', () => {
    render(<QuantityStepper value={2} onChange={() => {}} disabled />);
    expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Decrease quantity' })).toBeDisabled();
  });
});

describe('PriceBlock', () => {
  it('formats Indian digit grouping', () => {
    expect(formatINR(1234567)).toBe('₹12,34,567');
    expect(formatINR(1100)).toBe('₹1,100');
  });

  it('shows MRP strike-through and percent off only when MRP is higher', () => {
    const { container, rerender } = render(<PriceBlock price={1100} mrp={1240} unit="bag" />);
    expect(container.querySelector('s')).toHaveTextContent('₹1,240');
    expect(screen.getByText('11% off')).toBeInTheDocument();
    rerender(<PriceBlock price={1100} mrp={1100} />);
    expect(container.querySelector('s')).toBeNull();
    rerender(<PriceBlock price={1100} mrp={900} />);
    expect(container.querySelector('s')).toBeNull();
    rerender(<PriceBlock price={1100} />);
    expect(container.querySelector('s')).toBeNull();
  });

  it('never prints NaN or undefined for bad input', () => {
    const { container } = render(<PriceBlock price={Number.NaN} mrp={Number.NaN} />);
    expect(container.textContent).not.toMatch(/NaN|undefined/);
  });

  it('renders the tier hint when given', () => {
    render(<PriceBlock price={100} tierHint="Buy 10+ · ₹90 each" />);
    expect(screen.getByText('Buy 10+ · ₹90 each')).toBeInTheDocument();
  });
});

describe('StockPill', () => {
  it('shows out of stock, low and in stock states with text (not colour alone)', () => {
    const { rerender } = render(<StockPill stock={0} />);
    expect(screen.getByText('Out of stock')).toBeInTheDocument();
    rerender(<StockPill stock={12} lowThreshold={20} />);
    expect(screen.getByText('Only 12 left')).toBeInTheDocument();
    rerender(<StockPill stock={500} />);
    expect(screen.getByText('In stock')).toBeInTheDocument();
  });

  it('renders nothing for a non-numeric stock value', () => {
    const { container } = render(<StockPill stock={Number.NaN} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('Timeline', () => {
  it('marks earlier steps done and the current step in progress', () => {
    render(<Timeline steps={TIMELINE_STEPS} current={2} />);
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(4);
    expect(items[0]).toHaveTextContent('(done)');
    expect(items[1]).toHaveTextContent('(done)');
    expect(items[2]).toHaveAttribute('aria-current', 'step');
    expect(items[3]).toHaveTextContent('(upcoming)');
  });

  it('treats the final step as done when reached', () => {
    render(<Timeline steps={TIMELINE_STEPS} current={3} />);
    expect(screen.getAllByRole('listitem')[3]).toHaveTextContent('(done)');
  });

  it('handles unknown and cancelled orders without a stepper', () => {
    const { rerender } = render(<Timeline steps={TIMELINE_STEPS} current={null} />);
    expect(screen.getByText('Status unavailable')).toBeInTheDocument();
    rerender(<Timeline steps={TIMELINE_STEPS} current={null} cancelled />);
    expect(screen.getByText('This order was cancelled.')).toBeInTheDocument();
    expect(screen.queryByRole('listitem')).toBeNull();
  });
});
