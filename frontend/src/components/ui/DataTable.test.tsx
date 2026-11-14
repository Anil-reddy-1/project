import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DataTable } from './DataTable';

interface Row {
  id: string;
  name: string;
  sku: string;
  qty: number;
  note: string;
}
const rows: Row[] = [
  { id: 'a', name: 'Rice', sku: 'R-1', qty: 4, note: 'fast mover' },
  { id: 'b', name: 'Oil', sku: 'O-1', qty: 0, note: 'reorder' },
];
const columns = [
  { key: 'name', header: 'Product', priority: 'high' as const },
  { key: 'qty', header: 'Qty', priority: 'high' as const },
  { key: 'sku', header: 'SKU' },
  { key: 'note', header: 'Note' },
];

describe('DataTable', () => {
  it('renders a table with every column for tablet and up', () => {
    render(<DataTable columns={columns} data={rows} keyExtractor={(r) => r.id} />);
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Product',
      'Qty',
      'SKU',
      'Note',
    ]);
    expect(within(table).getAllByRole('row')).toHaveLength(3);
  });

  it('shows only priority columns on the phone card and opens the rest in a drawer', async () => {
    render(<DataTable columns={columns} data={rows} keyExtractor={(r) => r.id} />);
    const cardButtons = screen.getAllByRole('button').filter((b) => b.textContent?.includes('Rice'));
    expect(cardButtons).toHaveLength(1);
    expect(cardButtons[0]).not.toHaveTextContent('R-1'); // hidden column
    await userEvent.click(cardButtons[0]);
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('R-1');
    expect(dialog).toHaveTextContent('fast mover');
  });

  it('calls onRowClick instead of opening the drawer when provided', async () => {
    const onRowClick = vi.fn();
    render(<DataTable columns={columns} data={rows} keyExtractor={(r) => r.id} onRowClick={onRowClick} />);
    const card = screen.getAllByRole('button').find((b) => b.textContent?.includes('Oil'))!;
    await userEvent.click(card);
    expect(onRowClick).toHaveBeenCalledWith(rows[1]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows loading, empty and error states', async () => {
    const { rerender } = render(<DataTable columns={columns} data={[]} isLoading />);
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
    rerender(<DataTable columns={columns} data={[]} emptyMessage="No orders yet" />);
    expect(screen.getByText('No orders yet')).toBeInTheDocument();
    const onRetry = vi.fn();
    rerender(<DataTable columns={columns} data={rows} error="Boom" onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Boom');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('supports row selection', async () => {
    const onSelectRow = vi.fn();
    render(
      <DataTable
        columns={columns}
        data={rows}
        keyExtractor={(r) => r.id}
        selectable
        selectedRows={new Set(['a'])}
        onSelectRow={onSelectRow}
      />,
    );
    const table = screen.getByRole('table');
    const boxes = within(table).getAllByRole('checkbox', { name: 'Select row' });
    expect(boxes[0]).toBeChecked();
    await userEvent.click(boxes[1]);
    expect(onSelectRow).toHaveBeenCalledWith('b');
  });
});
