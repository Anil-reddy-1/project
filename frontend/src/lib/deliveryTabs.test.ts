import { describe, expect, it } from 'vitest';
import { filterByTab } from './deliveryTabs';

const now = new Date('2026-11-15T10:00:00');
const d = (id: string, status: string, deliveredAt?: string, cashPending = false) => ({ id, status, deliveredAt, cashPending });
const rows = [
  d('assigned', 'assigned'),
  d('accepted', 'accepted'),
  d('transit', 'in_transit'),
  d('doneToday', 'delivered', '2026-11-15T08:30:00'),
  d('doneEarlier', 'delivered', '2026-11-10T08:30:00'),
  d('cashDue', 'delivered', '2026-11-12T08:30:00', true),
  d('failed', 'failed'),
];
const cash = (r: (typeof rows)[number]) => r.cashPending;
const ids = (list: typeof rows) => list.map((r) => r.id);

describe('filterByTab', () => {
  it('today = active work, cash still to return, and what was delivered today', () => {
    expect(ids(filterByTab(rows, 'today', cash, now))).toEqual(['assigned', 'accepted', 'transit', 'doneToday', 'cashDue']);
  });

  it('completed = delivered with cash settled', () => {
    expect(ids(filterByTab(rows, 'completed', cash, now))).toEqual(['doneToday', 'doneEarlier']);
  });

  it('history = everything, including failed', () => {
    expect(filterByTab(rows, 'history', cash, now)).toHaveLength(rows.length);
  });

  it('tolerates a missing or invalid delivery date', () => {
    const odd = [d('noDate', 'delivered'), d('badDate', 'delivered', 'not-a-date')];
    expect(filterByTab(odd, 'today', () => false, now)).toEqual([]);
    expect(filterByTab([], 'today', () => false, now)).toEqual([]);
  });
});
