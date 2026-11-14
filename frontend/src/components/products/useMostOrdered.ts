import { useEffect, useState } from 'react';
import { orderService } from '../../services/order.service';
import { productService } from '../../services';
import type { Product } from '../../types';
import { topProductIds } from '../../lib/topProducts';

/**
 * The buyer's most-ordered products, from their own order history (existing /orders/me and
 * /products/:id endpoints). Returns an empty list when there is no history or a request fails.
 */
export function useMostOrdered(limit = 4): { products: Product[]; loading: boolean } {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await orderService.getMyOrders({ page: 1, limit: 20 });
        const ids = topProductIds(res?.data?.orders ?? [], limit);
        const found = await Promise.all(
          ids.map((id) =>
            productService
              .getProductById(id)
              .then((r) => r.data)
              .catch(() => null),
          ),
        );
        if (alive) setProducts(found.filter((p): p is Product => !!p && p.status === 'active'));
      } catch {
        if (alive) setProducts([]);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [limit]);

  return { products, loading };
}
