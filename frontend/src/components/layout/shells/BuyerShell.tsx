import { type ReactNode, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShoppingCart, Search } from 'lucide-react';
import { useCart } from '../../../context/CartContext';
import { NotificationBell } from '../../NotificationBell';
import { BrandMark, BottomTabBar, UserMenu } from './ShellParts';
import { BUYER_ACCOUNT_LINKS, BUYER_LINKS, BUYER_TABS, isNavActive } from './nav-config';

interface BuyerShellProps {
  children: ReactNode;
  /** Override search bar placeholder */
  searchPlaceholder?: string;
  /** Fired when user submits global search (defaults to navigating to the catalogue). */
  onSearch?: (query: string) => void;
}

/** Buyer shell: airy top bar with search on desktop; bottom tab bar + search row on phones. */
export function BuyerShell({ children, searchPlaceholder = 'Search products…', onSearch }: BuyerShellProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { cartCount } = useCart();
  const [query, setQuery] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearch) onSearch(query);
    else if (query.trim()) navigate(`/buyer/products?search=${encodeURIComponent(query.trim())}`);
  };

  const searchField = (name: string) => (
    <form onSubmit={submit} role="search" className="relative">
      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
      <input
        name={name}
        aria-label="Search products"
        autoComplete="off"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={searchPlaceholder}
        className="h-11 w-full rounded-full border border-transparent bg-sunk pl-10 pr-4 text-sm text-ink placeholder:text-ink-3 focus:border-forest focus:bg-surface focus:outline-none focus:ring-2 focus:ring-forest/20"
      />
    </form>
  );

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex h-16 items-center gap-4">
            <BrandMark subtitle="Wholesale" to="/buyer/home" compact />
            <div className="hidden max-w-md flex-1 md:block">{searchField('catalog-search')}</div>
            <nav aria-label="Main" className="ml-2 hidden items-center gap-1 lg:flex">
              {BUYER_LINKS.map((item) => {
                const active = isNavActive(location.pathname, item);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    aria-current={active ? 'page' : undefined}
                    className={`relative flex min-h-10 items-center px-3 text-sm transition-colors ${
                      active ? 'font-semibold text-forest' : 'font-medium text-ink-2 hover:text-ink'
                    }`}
                  >
                    {item.label}
                    {active && <span className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-gold" aria-hidden="true" />}
                  </Link>
                );
              })}
            </nav>
            <div className="ml-auto flex items-center gap-1">
              <NotificationBell />
              <Link
                to="/buyer/cart"
                aria-label={`Cart${cartCount > 0 ? `, ${cartCount} items` : ''}`}
                className="relative grid h-11 w-11 place-items-center rounded-full text-ink-2 transition-colors hover:bg-sunk hover:text-ink"
              >
                <ShoppingCart className="h-5 w-5" aria-hidden="true" />
                {cartCount > 0 && (
                  <span className="absolute right-0.5 top-0.5 grid min-w-[18px] place-items-center rounded-full bg-gold-btn px-1 text-[11px] font-semibold leading-[18px] text-white ring-2 ring-surface">
                    {cartCount > 99 ? '99+' : cartCount}
                  </span>
                )}
              </Link>
              <UserMenu links={BUYER_ACCOUNT_LINKS} />
            </div>
          </div>
          <div className="pb-3 md:hidden">{searchField('catalog-search-mobile')}</div>
        </div>
      </header>

      <main className="flex-1">
        <div className="admin-page-enter mx-auto w-full max-w-7xl px-4 pb-28 pt-6 sm:px-6 md:pb-12 md:pt-8">{children}</div>
      </main>

      <footer className="hidden border-t border-line bg-surface md:block">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-6 text-sm text-ink-2">
          <div>
            <p className="font-display text-base font-semibold text-ink">Ganga Jamuna Wholesale</p>
            <p className="mt-0.5">Trusted wholesale supplies, delivered with OTP-verified handover.</p>
          </div>
          <nav aria-label="Footer" className="flex gap-5">
            <Link to="/buyer/products" className="hover:text-ink">Products</Link>
            <Link to="/buyer/orders" className="hover:text-ink">Track order</Link>
            <Link to="/buyer/addresses" className="hover:text-ink">Addresses</Link>
            <Link to="/buyer/profile" className="hover:text-ink">Profile</Link>
          </nav>
          <p className="w-full text-xs text-ink-3">© 2026 Ganga Jamuna Wholesale. All rights reserved.</p>
        </div>
      </footer>

      <BottomTabBar items={BUYER_TABS} />
    </div>
  );
}
