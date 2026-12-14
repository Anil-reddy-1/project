import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ArrowRight, Package } from 'lucide-react';
import { DashboardLayout } from '../../components/layout';
import { ProductCard } from '../../components/products';
import { ReorderStrip } from '../../components/products/ReorderStrip';
import { useMostOrdered } from '../../components/products/useMostOrdered';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useProducts } from '../../hooks/useProducts';
import { useWishlist } from '../../hooks/useWishlist';
import { usePageMeta } from '../../hooks/usePageMeta';
import { findCartLine } from '../../lib/bundle';

const CATEGORIES = [
  { label: 'All', value: null },
  { label: 'Snacks & Pantry', value: 'Snacks & Pantry' },
  { label: 'Beverages', value: 'Beverages' },
  { label: 'Dairy', value: 'Dairy' },
  { label: 'Grains & Pulses', value: 'Grains & Pulses' },
  { label: 'Oils & Spices', value: 'Oils & Spices' },
];

const PAGE_FILTERS = { page: 1, limit: 8, sortBy: 'created_at', sortOrder: 'DESC' } as const;

export function BuyerHome() {
  usePageMeta({
    title: 'Shop',
    description: 'Browse wholesale rice, oils, pulses, spices and more with bulk pricing from Ganga Jamuna Wholesale.',
    noindex: true,
  });
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const { products, loading, error, fetchProducts } = useProducts({ ...PAGE_FILTERS }, false);
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { cartItems, addToCart, updateQuantity, removeFromCart, isInCart } = useCart();

  const { products: mostOrdered } = useMostOrdered(4);
  const firstName = user?.name?.split(' ')[0] ?? 'there';

  useEffect(() => {
    fetchProducts({ ...PAGE_FILTERS, categoryTags: selectedCategory ? [selectedCategory] : undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) navigate(`/buyer/products?search=${encodeURIComponent(searchQuery.trim())}`);
  };

  // Single-unit and bundle lines of the same product are separate cart lines
  const cartQuantity = (productId: string) => findCartLine(cartItems, productId, 'unit')?.quantity || 0;
  const bundleQuantity = (productId: string) => findCartLine(cartItems, productId, 'bundle')?.quantity || 0;
  const setQuantity = async (productId: string, quantity: number) => {
    if (quantity <= 0) await removeFromCart(productId);
    else await updateQuantity(productId, quantity);
  };

  const renderCard = (product: (typeof products)[number]) => (
    <ProductCard
      key={product.id}
      product={product}
      isInWishlist={isInWishlist(product.id)}
      isInCart={isInCart(product.id)}
      cartQuantity={cartQuantity(product.id)}
      onWishlistToggle={(id, inList) => toggleWishlist(id, inList)}
      onAddToCart={(id, qty) => addToCart(id, qty)}
      onAddBundle={(id) => addToCart(id, 1, 'bundle')}
      bundleCartQuantity={bundleQuantity(product.id)}
      onSetQuantity={setQuantity}
      onViewCart={() => navigate('/buyer/cart')}
    />
  );

  return (
    <DashboardLayout title="Store" subtitle="Home">
      <div className="space-y-10 sm:space-y-12">
        {/* Greeting + search */}
        <section className="rounded-card bg-forest p-6 text-gold-tint sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-tint">Wholesale marketplace</p>
          <h1 className="mt-3 max-w-xl font-display text-4xl font-medium leading-[1.1] text-white sm:text-5xl">
            Welcome back, {firstName}.
          </h1>
          <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-gold-tint/85">
            Warehouse pricing on verified bulk stock. Bulk discounts are applied automatically at checkout.
          </p>
          <form onSubmit={handleSearch} role="search" className="mt-6 flex max-w-lg flex-col gap-2.5 min-[420px]:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, brands or SKUs…"
                aria-label="Search products"
                className="h-12 w-full rounded-ctl border border-transparent bg-surface pl-11 pr-4 text-sm text-ink placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-gold"
              />
            </div>
            <button
              type="submit"
              className="h-12 rounded-ctl bg-gold-btn px-7 text-sm font-semibold text-white transition-colors hover:bg-gold-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              Search
            </button>
          </form>
        </section>

        <ReorderStrip />

        {mostOrdered.length > 0 && (
          <section aria-labelledby="most-ordered-title">
            <div className="mb-5">
              <p className="shop-eyebrow">Fast movers for you</p>
              <h2 id="most-ordered-title" className="mt-1 font-display text-2xl font-semibold text-ink sm:text-3xl">
                Your most ordered
              </h2>
              <p className="mt-1 text-sm text-ink-2">The products you buy most often, ready to reorder.</p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{mostOrdered.map(renderCard)}</div>
          </section>
        )}

        {/* Category chips + latest arrivals */}
        <section aria-labelledby="latest-title">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="shop-eyebrow">{selectedCategory ? 'Department' : 'New in'}</p>
              <h2 id="latest-title" className="mt-1 font-display text-2xl font-semibold text-ink sm:text-3xl">
                {selectedCategory ?? 'Latest wholesale arrivals'}
              </h2>
            </div>
            <Link
              to={selectedCategory ? `/buyer/products?category=${encodeURIComponent(selectedCategory)}` : '/buyer/products'}
              className="text-sm font-semibold text-forest underline-offset-4 hover:underline"
            >
              View catalogue
            </Link>
          </div>

          <div className="-mx-4 mb-6 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="group" aria-label="Browse by category">
            <div className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
              {CATEGORIES.map(({ label, value }) => {
                const active = selectedCategory === value;
                return (
                  <button
                    type="button"
                    key={label}
                    onClick={() => setSelectedCategory(value)}
                    aria-pressed={active}
                    className={`h-11 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors ${
                      active ? 'border-forest bg-forest text-white' : 'border-line bg-surface text-ink hover:bg-sunk'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {error && products.length === 0 ? (
            <ErrorState message="We could not load products." onRetry={() => fetchProducts({ ...PAGE_FILTERS, categoryTags: selectedCategory ? [selectedCategory] : undefined })} />
          ) : loading ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4" aria-busy="true" aria-label="Loading products">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-80 animate-pulse rounded-card bg-sunk" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              icon={Package}
              title="Nothing here just yet"
              description="No products are currently listed in this category."
              actionLabel="View all products"
              onAction={() => setSelectedCategory(null)}
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {products.slice(0, 8).map(renderCard)}
            </div>
          )}

          <div className="mt-8 text-center">
            <Link to="/buyer/products" className="shop-btn-primary px-8">
              Explore the full catalogue
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
