import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { orderService, type Order } from '../../services/order.service';
import { cartService } from '../../services/cart.service';
import { useCart } from '../../context/CartContext';
import { formatINR } from '../ui/PriceBlock';
import { formatBundleLabel } from '../../lib/bundle';
import { showErrorToast, showSuccessToast } from '../../utils/toast';

/**
 * "Reorder your usual": built from the buyer's latest delivered/completed order
 * (existing /orders/me endpoint). Renders nothing when there is no such order or the request fails.
 */
export function ReorderStrip() {
  const { refreshCart } = useCart();
  const [order, setOrder] = useState<Order | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let alive = true;
    orderService
      .getMyOrders({ page: 1, limit: 10 })
      .then((res) => {
        if (!alive) return;
        const orders = res?.data?.orders ?? [];
        const last = orders.find(
          (o) => (o.orderStatus === 'delivered' || o.orderStatus === 'completed') && (o.items?.length ?? 0) > 0
        );
        setOrder(last ?? null);
      })
      .catch(() => alive && setOrder(null));
    return () => {
      alive = false;
    };
  }, []);

  if (!order) return null;

  const items = order.items.slice(0, 4);
  const more = order.items.length - items.length;

  const addAll = async () => {
    setAdding(true);
    let added = 0;
    for (const item of order.items) {
      try {
        await cartService.addToCart(item.productId, item.quantity, item.purchaseType ?? 'unit');
        added += 1;
      } catch {
        /* unavailable or out of stock: skipped, reported below */
      }
    }
    await refreshCart();
    setAdding(false);
    if (added === order.items.length) showSuccessToast(`Added ${added} item${added === 1 ? '' : 's'} to your cart`);
    else if (added > 0) showErrorToast(`Added ${added} of ${order.items.length} items; the rest are unavailable right now`);
    else showErrorToast('Those items are not available right now');
  };

  return (
    <section aria-labelledby="reorder-title" className="rounded-card border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="reorder-title" className="font-display text-xl font-semibold text-ink">
            Reorder your usual
          </h2>
          <p className="mt-0.5 text-sm text-ink-2">
            From order <span className="font-mono">#{order.orderNumber}</span> ·{' '}
            {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
          </p>
        </div>
        <Link to={`/buyer/orders/${order.id}`} className="text-sm font-semibold text-forest underline-offset-4 hover:underline">
          View order
        </Link>
      </div>
      <ul className="mt-3 divide-y divide-line">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 py-2.5 text-sm">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-ink">{item.productName}</span>
              <span className="text-xs text-ink-2">
                {item.purchaseType === 'bundle' && item.bundleSize
                  ? formatBundleLabel(item.bundleSize, item.quantity)
                  : `Qty ${item.quantity}`}
              </span>
            </span>
            <span className="font-mono tabular-nums text-ink">{formatINR(item.totalPrice)}</span>
          </li>
        ))}
        {more > 0 && <li className="py-2.5 text-xs text-ink-2">+ {more} more item{more === 1 ? '' : 's'}</li>}
      </ul>
      <button
        type="button"
        onClick={addAll}
        disabled={adding}
        className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-ctl border border-line bg-surface text-sm font-semibold text-ink transition-colors hover:bg-sunk disabled:opacity-60"
      >
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        {adding ? 'Adding…' : 'Add all to cart'}
      </button>
    </section>
  );
}
