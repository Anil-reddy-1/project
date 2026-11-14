export interface OrderLike {
  orderStatus: string;
  items?: { productId: string; quantity: number }[];
}

/** Product ids ordered most (by total quantity) across non-cancelled orders. */
export function topProductIds(orders: OrderLike[], limit = 4): string[] {
  const totals = new Map<string, number>();
  for (const order of orders) {
    if (order.orderStatus === 'cancelled') continue;
    for (const item of order.items ?? []) {
      if (!item.productId) continue;
      totals.set(item.productId, (totals.get(item.productId) ?? 0) + (Number(item.quantity) || 0));
    }
  }
  return [...totals.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id]) => id);
}
