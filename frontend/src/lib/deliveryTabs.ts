export type DeliveryTab = 'today' | 'completed' | 'history';

interface TabDelivery {
  status: string;
  deliveredAt?: string | null;
}

const ACTIVE = ['assigned', 'accepted', 'in_transit'];

function isSameLocalDay(iso: string | null | undefined, now: Date): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  return (
    !Number.isNaN(d.getTime()) &&
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

/**
 * Today: everything still to do (active or cash still to return) plus what was delivered today.
 * Completed: successfully delivered (cash already returned).
 * History: everything.
 */
export function filterByTab<T extends TabDelivery>(
  deliveries: T[],
  tab: DeliveryTab,
  isCashPendingReturn: (d: T) => boolean,
  now: Date = new Date(),
): T[] {
  switch (tab) {
    case 'today':
      return deliveries.filter(
        (d) =>
          ACTIVE.includes(d.status) ||
          isCashPendingReturn(d) ||
          (d.status === 'delivered' && isSameLocalDay(d.deliveredAt, now)),
      );
    case 'completed':
      return deliveries.filter((d) => d.status === 'delivered' && !isCashPendingReturn(d));
    default:
      return deliveries;
  }
}
