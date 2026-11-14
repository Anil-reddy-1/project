import { useState } from 'react';
import type { ReactNode } from 'react';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { Drawer } from './drawer';

interface Column<T> {
  key: string;
  // Accept both 'header' (new) and 'label' (legacy)
  header?: string | ReactNode;
  label?: string | ReactNode;
  render?: (item: T) => ReactNode;
  className?: string;
  headerClassName?: string;
  width?: string;
  /** Columns marked 'high' stay visible on the phone card; the rest open in a drawer. */
  priority?: 'high';
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  onRowClick?: (item: T) => void;
  selectable?: boolean;
  selectedRows?: Set<string>;
  onSelectRow?: (id: string) => void;
  onSelectAll?: (selected: boolean) => void;
  emptyMessage?: string;
  isLoading?: boolean;
  /** Truthy shows an ErrorState (a string is used as its message). */
  error?: boolean | string;
  onRetry?: () => void;
  // Optional: falls back to index if not provided
  keyExtractor?: (item: T) => string;
}

function headerText<T>(c: Column<T>): ReactNode {
  return c.header ?? c.label ?? '';
}

/**
 * Table on >=768px; stacked cards on phones. A phone card shows the columns
 * flagged `priority: 'high'` (first three if none are flagged). Tapping a card
 * calls onRowClick if given, otherwise opens a drawer with every column.
 */
export function DataTable<T>({
  columns,
  data,
  onRowClick,
  selectable = false,
  selectedRows = new Set(),
  onSelectRow,
  onSelectAll,
  emptyMessage = 'No data available',
  isLoading = false,
  error,
  onRetry,
  keyExtractor,
}: DataTableProps<T>) {
  const [detail, setDetail] = useState<T | null>(null);

  const getKey = (item: T, idx: number) => (keyExtractor ? keyExtractor(item) : String(idx));
  const allSelected = data.length > 0 && data.every((item, idx) => selectedRows.has(getKey(item, idx)));
  const cell = (item: T, column: Column<T>) =>
    column.render ? column.render(item) : String((item as Record<string, unknown>)[column.key] || '—');

  const flagged = columns.filter((c) => c.priority === 'high');
  const cardColumns = flagged.length > 0 ? flagged : columns.slice(0, 3);
  const hasHidden = cardColumns.length < columns.length;

  if (error) {
    return <ErrorState message={typeof error === 'string' ? error : undefined} onRetry={onRetry} />;
  }

  if (isLoading) {
    return (
      <div className="w-full space-y-2 p-4" role="status" aria-label="Loading">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-12 animate-pulse rounded-ctl bg-sunk" />
        ))}
      </div>
    );
  }

  if (data.length === 0) {
    return <EmptyState title={emptyMessage} />;
  }

  const openRow = (item: T) => {
    if (onRowClick) onRowClick(item);
    else if (hasHidden) setDetail(item);
  };
  const tappable = Boolean(onRowClick) || hasHidden;

  return (
    <div className="w-full">
      {/* Phones: stacked cards */}
      <ul className="space-y-2 p-3 md:hidden">
        {data.map((item, rowIdx) => {
          const key = getKey(item, rowIdx);
          const isSelected = selectedRows.has(key);
          const body = (
            <>
              {selectable && (
                <input
                  type="checkbox"
                  aria-label="Select row"
                  checked={isSelected}
                  onChange={() => onSelectRow?.(key)}
                  onClick={(e) => e.stopPropagation()}
                  className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-forest"
                />
              )}
              <dl className="min-w-0 flex-1 space-y-1.5">
                {cardColumns.map((column, i) => (
                  <div key={column.key} className={i === 0 ? '' : 'flex items-baseline justify-between gap-3'}>
                    {i !== 0 && <dt className="shrink-0 text-xs text-ink-3">{headerText(column)}</dt>}
                    <dd className={`min-w-0 text-sm text-ink ${i === 0 ? 'font-semibold' : 'text-right'}`}>
                      {cell(item, column)}
                    </dd>
                  </div>
                ))}
              </dl>
            </>
          );
          return (
            <li key={key}>
              {tappable ? (
                <button
                  type="button"
                  onClick={() => openRow(item)}
                  className={`flex w-full items-start gap-3 rounded-card border p-3 text-left ${
                    isSelected ? 'border-forest bg-forest-tint' : 'border-line bg-surface'
                  }`}
                >
                  {body}
                </button>
              ) : (
                <div
                  className={`flex items-start gap-3 rounded-card border p-3 ${
                    isSelected ? 'border-forest bg-forest-tint' : 'border-line bg-surface'
                  }`}
                >
                  {body}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {/* Tablet and up: table */}
      <div className="hidden w-full overflow-x-auto md:block">
        <table className="w-full min-w-full text-left text-sm">
          <thead>
            <tr className="border-y border-line bg-sunk">
              {selectable && (
                <th className="w-10 px-5 py-3 text-center">
                  <input
                    type="checkbox"
                    aria-label="Select all rows"
                    checked={allSelected}
                    onChange={() => onSelectAll?.(!allSelected)}
                    className="h-4 w-4 cursor-pointer rounded accent-forest"
                  />
                </th>
              )}
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  style={column.width ? { width: column.width } : undefined}
                  className={`whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-2 ${column.headerClassName || ''}`}
                >
                  {headerText(column)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.map((item, rowIdx) => {
              const key = getKey(item, rowIdx);
              const isSelected = selectedRows.has(key);
              return (
                <tr
                  key={key}
                  onClick={() => onRowClick?.(item)}
                  className={`transition-colors ${
                    isSelected ? 'bg-forest-tint' : 'bg-surface hover:bg-paper'
                  } ${onRowClick ? 'cursor-pointer' : ''}`}
                >
                  {selectable && (
                    <td className="w-10 px-4 py-3 text-center">
                      <input
                        type="checkbox"
                        aria-label="Select row"
                        checked={isSelected}
                        onChange={() => onSelectRow?.(key)}
                        onClick={(e) => e.stopPropagation()}
                        className="h-4 w-4 cursor-pointer rounded accent-forest"
                      />
                    </td>
                  )}
                  {columns.map((column) => (
                    <td key={`${key}-${column.key}`} className={`px-4 py-3 text-ink ${column.className || ''}`}>
                      {cell(item, column)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Phone detail drawer: every column */}
      <Drawer open={detail !== null} onOpenChange={(o) => !o && setDetail(null)} title="Details" side="bottom">
        {detail !== null && (
          <dl className="space-y-3">
            {columns.map((column) => (
              <div key={column.key} className="flex items-baseline justify-between gap-4 border-b border-line pb-2 last:border-0">
                <dt className="shrink-0 text-xs text-ink-3">{headerText(column)}</dt>
                <dd className="min-w-0 text-right text-sm text-ink">{cell(detail, column)}</dd>
              </div>
            ))}
          </dl>
        )}
      </Drawer>
    </div>
  );
}
