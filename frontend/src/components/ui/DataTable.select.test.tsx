import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DataTable } from './DataTable';

interface Row {
  id: string;
  name: string;
  price: number;
  note: string;
}
const rows: Row[] = [{ id: 'a', name: 'Rice', price: 1100, note: 'fast mover' }];

// Mirrors the admin Products/Pricing pages: first column is a caller-rendered checkbox.
const columns = [
  {
    key: 'select',
    header: <input type="checkbox" aria-label="Select all" />,
    render: (r: Row) => <input type="checkbox" aria-label={`Select ${r.name}`} data-testid="row-select" />,
  },
  { key: 'name', header: 'Product', priority: 'high' as const },
  { key: 'price', header: 'Price', priority: 'high' as const },
  { key: 'note', header: 'Note' },
];

describe('DataTable phone cards with a caller-rendered select column', () => {
  it('renders the checkbox beside the card, never inside the tappable card', () => {
    render(<DataTable columns={columns} data={rows} keyExtractor={(r) => r.id} />);
    const cardButton = screen.getAllByRole('button').find((b) => b.textContent?.includes('Rice'))!;
    expect(within(cardButton).queryByRole('checkbox')).toBeNull();
    // the card list owns one copy of the checkbox (the table has the other)
    expect(screen.getAllByTestId('row-select')).toHaveLength(2);
  });

  it('toggling the checkbox does not open the details drawer', async () => {
    render(<DataTable columns={columns} data={rows} keyExtractor={(r) => r.id} />);
    const list = screen.getAllByRole('list')[0];
    await userEvent.click(within(list).getByTestId('row-select'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('the product column is the card title and the drawer omits the select column', async () => {
    render(<DataTable columns={columns} data={rows} keyExtractor={(r) => r.id} />);
    const cardButton = screen.getAllByRole('button').find((b) => b.textContent?.includes('Rice'))!;
    expect(cardButton).toHaveTextContent('Rice');
    expect(cardButton).toHaveTextContent('1100');
    await userEvent.click(cardButton);
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('fast mover');
    expect(within(dialog).queryByRole('checkbox')).toBeNull();
  });

  it('still calls onRowClick when given', async () => {
    const onRowClick = vi.fn();
    render(<DataTable columns={columns} data={rows} keyExtractor={(r) => r.id} onRowClick={onRowClick} />);
    const cardButton = screen.getAllByRole('button').find((b) => b.textContent?.includes('Rice'))!;
    await userEvent.click(cardButton);
    expect(onRowClick).toHaveBeenCalledWith(rows[0]);
  });
});
