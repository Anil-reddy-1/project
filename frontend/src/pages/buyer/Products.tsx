/**
 * Products Catalog Page (Buyer)
 * Browse and search products with category filtering and cart integration
 */

import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Grid, List, Search, X, ChevronLeft, ChevronRight, PackageSearch, SlidersHorizontal } from 'lucide-react';
import { DashboardLayout } from '../../components/layout';
import { ProductCard } from '../../components/products';
import { LoadingSpinner, Drawer, ErrorState } from '../../components/ui';
import { useProducts } from '../../hooks/useProducts';
import { useWishlist } from '../../hooks/useWishlist';
import { useCart } from '../../context/CartContext';
import type { ProductFilters } from '../../types';
import { usePageMeta } from '../../hooks/usePageMeta';
import { findCartLine } from '../../lib/bundle';

export function Products() {
  usePageMeta({
    title: 'Products',
    description: 'Search and filter the full Ganga Jamuna Wholesale catalogue by category, price and stock.',
    noindex: true,
  });
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlSearch = searchParams.get('search') ?? '';
  const urlCategory = searchParams.get('category');
  const [filters, setFilters] = useState<ProductFilters>({
    page: 1,
    limit: 12,
    sortBy: 'created_at',
    sortOrder: 'DESC',
    categoryTags: urlCategory ? [urlCategory] : undefined,
    search: urlSearch || undefined,
  });
  const [searchQuery, setSearchQuery] = useState(urlSearch);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filterOpen, setFilterOpen] = useState(false);
  const [priceMinInput, setPriceMinInput] = useState('');
  const [priceMaxInput, setPriceMaxInput] = useState('');
  // The buyer endpoint has no stock filter, so this hides sold-out items on the loaded page.
  const [hideOutOfStock, setHideOutOfStock] = useState(false);

  const selectedCategory = filters.categoryTags?.[0] || null;

  const handleCategorySelect = (category: string | null) => {
    setFilters((prev) => ({
      ...prev,
      categoryTags: category ? [category] : undefined,
      page: 1,
    }));
  };

  // Hooks
  const { products, loading, error, pagination, fetchProducts } = useProducts(
    filters,
    false // Buyer view - active products only
  );
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { cartItems, addToCart, updateQuantity, removeFromCart, isInCart } = useCart();

  // Derive available categories from products
  const availableCategories = useMemo(() => {
    if (products.length === 0) return [];
    const categories = new Set<string>();
    products.forEach((product) => {
      product.categoryTags?.forEach((tag) => categories.add(tag));
    });
    return Array.from(categories).sort();
  }, [products]);

  // Keep the search box in sync when the header search navigates here (?search=)
  useEffect(() => {
    setSearchQuery(urlSearch);
  }, [urlSearch]);

  // Apply search with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => ({
        ...prev,
        search: searchQuery || undefined,
        page: 1,
      }));
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);



  // Fetch products when filters change
  useEffect(() => {
    fetchProducts(filters);
  }, [filters, fetchProducts]);

  // Handle wishlist toggle
  const handleWishlistToggle = async (productId: string, currentlyInWishlist: boolean) => {
    await toggleWishlist(productId, currentlyInWishlist);
  };

  // Handle add to cart
  const handleAddToCart = async (productId: string, quantity?: number) => {
    await addToCart(productId, quantity);
  };

  // Stepper: set quantity, 0 removes the line
  const handleSetQuantity = async (productId: string, quantity: number) => {
    if (quantity <= 0) await removeFromCart(productId);
    else await updateQuantity(productId, quantity);
  };

  // Handle view cart
  const handleViewCart = () => {
    navigate('/buyer/cart');
  };

  // Get cart quantity for a product
  const getCartQuantity = (productId: string): number => {
    // Single-unit line only; the bundle line of the same product is tracked separately
    return findCartLine(cartItems, productId, 'unit')?.quantity || 0;
  };

  const getBundleQuantity = (productId: string): number =>
    findCartLine(cartItems, productId, 'bundle')?.quantity || 0;

  // Add one wholesale bundle
  const handleAddBundle = async (productId: string) => {
    await addToCart(productId, 1, 'bundle');
  };

  const SORTS: Record<string, { label: string; sortBy: ProductFilters['sortBy']; sortOrder: 'ASC' | 'DESC' }> = {
    new: { label: 'Newest first', sortBy: 'created_at', sortOrder: 'DESC' },
    price_asc: { label: 'Price: low to high', sortBy: 'price', sortOrder: 'ASC' },
    price_desc: { label: 'Price: high to low', sortBy: 'price', sortOrder: 'DESC' },
    name: { label: 'Name: A to Z', sortBy: 'name', sortOrder: 'ASC' },
  };
  const currentSort =
    Object.entries(SORTS).find(([, v]) => v.sortBy === filters.sortBy && v.sortOrder === filters.sortOrder)?.[0] ?? 'new';

  const handleSortChange = (key: string) => {
    const v = SORTS[key];
    setFilters((prev) => ({ ...prev, sortBy: v.sortBy, sortOrder: v.sortOrder, page: 1 }));
  };

  const applyPriceFilter = () => {
    const min = parseFloat(priceMinInput);
    const max = parseFloat(priceMaxInput);
    setFilters((prev) => ({
      ...prev,
      priceMin: Number.isFinite(min) && min >= 0 ? min : undefined,
      priceMax: Number.isFinite(max) && max >= 0 ? max : undefined,
      page: 1,
    }));
    setFilterOpen(false);
  };

  const clearFilters = () => {
    setPriceMinInput('');
    setPriceMaxInput('');
    setHideOutOfStock(false);
    setFilters((prev) => ({ ...prev, priceMin: undefined, priceMax: undefined, page: 1 }));
    setFilterOpen(false);
  };

  const activeFilterCount =
    (filters.priceMin !== undefined || filters.priceMax !== undefined ? 1 : 0) + (hideOutOfStock ? 1 : 0);
  const visibleProducts = hideOutOfStock ? products.filter((p) => p.quantity > 0) : products;

  // Handle page change
  const handlePageChange = (page: number) => {
    setFilters((prev) => ({ ...prev, page }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading && products.length === 0) {
    return (
      <DashboardLayout>
        <div className="py-24 flex items-center justify-center">
          <LoadingSpinner />
        </div>
      </DashboardLayout>
    );
  }

  const pageButtonBase =
    'h-10 min-w-10 px-3 rounded-full text-sm font-semibold tabular-nums transition-colors flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40';

  return (
    <DashboardLayout>
      <div className="space-y-8 sm:space-y-10">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
          <div className="max-w-2xl">
            <p className="shop-eyebrow">The catalogue</p>
            <h1 className="shop-title mt-2">Wholesale catalogue</h1>
            <p className="shop-subtitle mt-2">
              {pagination?.total || 0} verified products from our warehouse, ready for dispatch.
            </p>
          </div>

          {/* View Mode Toggle */}
          <div className="inline-flex self-start sm:self-auto items-center gap-1 p-1 bg-surface rounded-full border border-line" role="group" aria-label="Layout">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                viewMode === 'grid'
                  ? 'bg-forest text-white'
                  : 'text-ink-2 hover:text-ink hover:bg-sunk'
              }`}
              title="Grid view"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                viewMode === 'list'
                  ? 'bg-forest text-white'
                  : 'text-ink-2 hover:text-ink hover:bg-sunk'
              }`}
              title="List view"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </header>

        <div className="shop-rule" />

        {/* Search + Category Filter */}
        <div className="space-y-5">
          <div className="relative max-w-2xl">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, SKU or category…"
              aria-label="Search products"
              className="shop-input pl-11 pr-11 rounded-full"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-ink-3 hover:text-ink hover:bg-sunk transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {availableCategories.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-2 mb-3">
                Shop by department
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleCategorySelect(null)}
                  aria-pressed={selectedCategory === null}
                  className={`h-9 px-4 rounded-full text-[13px] font-medium border transition-colors ${
                    selectedCategory === null
                      ? 'bg-forest text-white border-forest'
                      : 'bg-surface text-ink border-line hover:border-line hover:text-ink'
                  }`}
                >
                  All departments
                </button>
                {availableCategories.map((category) => (
                  <button
                    type="button"
                    key={category}
                    onClick={() => handleCategorySelect(category)}
                    aria-pressed={selectedCategory === category}
                    className={`h-9 px-4 rounded-full text-[13px] font-medium border transition-colors ${
                      selectedCategory === category
                        ? 'bg-forest text-white border-forest'
                        : 'bg-surface text-ink border-line hover:border-line hover:text-ink'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Toolbar: filters + sort */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            className="inline-flex h-11 items-center gap-2 rounded-ctl border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-sunk"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filters
            {activeFilterCount > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-forest px-1 text-xs text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
          <label className="inline-flex items-center gap-2 text-sm text-ink-2">
            <span>Sort</span>
            <select
              value={currentSort}
              onChange={(e) => handleSortChange(e.target.value)}
              className="h-11 rounded-ctl border border-line bg-surface px-3 text-sm font-medium text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
            >
              {Object.entries(SORTS).map(([key, v]) => (
                <option key={key} value={key}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Error State */}
        {error && <ErrorState message={error} onRetry={() => fetchProducts(filters)} />}

        {/* Products Grid/List */}
        {products.length === 0 && !loading && !error ? (
          <div className="shop-card px-6 py-16 sm:py-20 text-center">
            <div className="w-14 h-14 mx-auto rounded-full border border-line bg-paper flex items-center justify-center mb-5">
              <PackageSearch className="w-6 h-6 text-ink-3" />
            </div>
            <h3 className="shop-heading">No products found</h3>
            <p className="shop-subtitle mt-2 max-w-sm mx-auto">
              {searchQuery || selectedCategory
                ? 'Try adjusting your search or category filter'
                : 'No products available at the moment'}
            </p>
          </div>
        ) : (
          <>
            {visibleProducts.length === 0 && products.length > 0 && !loading && (
              <p role="status" className="rounded-card border border-line bg-surface px-5 py-6 text-center text-sm text-ink-2">
                Every item on this page is out of stock. Go to another page, or clear the filter to see them.
              </p>
            )}
            <div
              className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6'
                  : 'grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6'
              }
            >
              {visibleProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isInWishlist={isInWishlist(product.id)}
                  isInCart={isInCart(product.id)}
                  cartQuantity={getCartQuantity(product.id)}
                  onWishlistToggle={handleWishlistToggle}
                  onAddToCart={handleAddToCart}
                  onAddBundle={handleAddBundle}
                  bundleCartQuantity={getBundleQuantity(product.id)}
                  onSetQuantity={handleSetQuantity}
                  onViewCart={handleViewCart}
                />
              ))}
            </div>

            {/* Pagination */}
            {pagination && pagination.pages > 1 && (
              <nav className="flex flex-wrap items-center justify-center gap-2 pt-6" aria-label="Pagination">
                <button
                  type="button"
                  disabled={filters.page === 1}
                  onClick={() => handlePageChange(filters.page! - 1)}
                  aria-label="Previous page"
                  className="shop-btn-outline h-10 px-4"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="hidden min-[400px]:inline">Previous</span>
                </button>

                <div className="flex items-center gap-1.5">
                  {Array.from({ length: pagination.pages }, (_, i) => i + 1)
                    .filter((page) => {
                      // Show first, last, current, and adjacent pages
                      return (
                        page === 1 ||
                        page === pagination.pages ||
                        Math.abs(page - filters.page!) <= 1
                      );
                    })
                    .map((page, idx, arr) => (
                      <div key={page} className="flex items-center gap-1.5">
                        {/* Add ellipsis */}
                        {idx > 0 && arr[idx - 1] !== page - 1 && (
                          <span className="px-1 text-ink-3">…</span>
                        )}
                        <button
                          type="button"
                          onClick={() => handlePageChange(page)}
                          aria-current={filters.page === page ? 'page' : undefined}
                          aria-label={`Page ${page}`}
                          className={`${pageButtonBase} ${
                            filters.page === page
                              ? 'bg-forest text-white'
                              : 'bg-surface border border-line text-ink hover:border-line hover:text-ink'
                          }`}
                        >
                          {page}
                        </button>
                      </div>
                    ))}
                </div>

                <button
                  type="button"
                  disabled={filters.page === pagination.pages}
                  onClick={() => handlePageChange(filters.page! + 1)}
                  aria-label="Next page"
                  className="shop-btn-outline h-10 px-4"
                >
                  <span className="hidden min-[400px]:inline">Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </nav>
            )}
          </>
        )}

        {/* Results Info */}
        {pagination && products.length > 0 && (
          <p className="text-center text-xs tracking-wide text-ink-2 tabular-nums">
            Showing {(filters.page! - 1) * filters.limit! + 1} to{' '}
            {Math.min(filters.page! * filters.limit!, pagination.total)} of{' '}
            {pagination.total} products
          </p>
        )}
      </div>
      <Drawer open={filterOpen} onOpenChange={setFilterOpen} title="Filters" side="bottom">
        <div className="space-y-6">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-ink">Price per unit (₹)</legend>
            <div className="flex items-center gap-3">
              <input
                type="number"
                inputMode="decimal"
                min={0}
                value={priceMinInput}
                onChange={(e) => setPriceMinInput(e.target.value)}
                placeholder="Min"
                aria-label="Minimum price"
                className="shop-input"
              />
              <span className="text-ink-3" aria-hidden="true">–</span>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                value={priceMaxInput}
                onChange={(e) => setPriceMaxInput(e.target.value)}
                placeholder="Max"
                aria-label="Maximum price"
                className="shop-input"
              />
            </div>
          </fieldset>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink">
            <input
              type="checkbox"
              checked={hideOutOfStock}
              onChange={(e) => setHideOutOfStock(e.target.checked)}
              className="h-5 w-5 accent-forest"
            />
            Hide out-of-stock items
          </label>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={clearFilters} className="shop-btn-outline flex-1">
              Clear
            </button>
            <button type="button" onClick={applyPriceFilter} className="shop-btn-primary flex-1">
              Apply
            </button>
          </div>
        </div>
      </Drawer>
    </DashboardLayout>
  );
}
