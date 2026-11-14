import { Link, useLocation, useNavigate } from 'react-router-dom';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { LogOut, ChevronDown } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { isNavActive, type NavItem } from './nav-config';

export function initials(name?: string): string {
  if (!name) return '?';
  return name
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

/** "GJ" monogram + wordmark. */
export function BrandMark({ subtitle, to, compact = false }: { subtitle: string; to: string; compact?: boolean }) {
  return (
    <Link to={to} className="flex min-w-0 items-center gap-2.5 rounded-ctl">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-ctl bg-forest font-display text-sm font-semibold text-gold-tint">
        GJ
      </span>
      <span className={`${compact ? 'hidden sm:block' : ''} min-w-0 leading-tight`}>
        <span className="block truncate font-display text-[17px] font-semibold text-ink">Ganga Jamuna</span>
        <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-ink">{subtitle}</span>
      </span>
    </Link>
  );
}

interface MenuLink {
  path: string;
  label: string;
  icon: LucideIcon;
}

/** Avatar menu: optional links + Sign out. Radix handles focus, arrow keys and Esc. */
export function UserMenu({ links = [] }: { links?: MenuLink[] }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label="Open account menu"
        className="flex min-h-11 items-center gap-2 rounded-full px-1.5 py-1 transition-colors hover:bg-sunk"
      >
        <span className="grid h-9 w-9 place-items-center rounded-full bg-forest text-xs font-semibold text-gold-tint">
          {initials(user?.name)}
        </span>
        <span className="hidden max-w-[110px] truncate text-sm font-medium text-ink sm:block">
          {user?.name?.split(' ')[0] ?? 'Account'}
        </span>
        <ChevronDown className="hidden h-3.5 w-3.5 text-ink-3 sm:block" aria-hidden="true" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-[70] w-60 overflow-hidden rounded-card border border-line bg-surface py-1.5 shadow-soft data-[state=open]:animate-scale-in"
        >
          <div className="border-b border-line px-4 py-3">
            <p className="truncate font-display text-[15px] font-semibold text-ink">{user?.name ?? 'User'}</p>
            <p className="truncate text-xs text-ink-2">{user?.email}</p>
          </div>
          {links.map(({ path, label, icon: Icon }) => (
            <DropdownMenu.Item key={path} asChild>
              <Link
                to={path}
                className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink outline-none data-[highlighted]:bg-sunk"
              >
                <Icon className="h-4 w-4 text-gold-ink" aria-hidden="true" />
                {label}
              </Link>
            </DropdownMenu.Item>
          ))}
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          <DropdownMenu.Item
            onSelect={handleLogout}
            className="flex cursor-pointer items-center gap-2.5 px-4 py-2.5 text-sm text-bad outline-none data-[highlighted]:bg-[#F6E1DC]"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/** Fixed bottom tab bar for phones. Pages must leave bottom padding (see shells' main). */
export function BottomTabBar({
  items,
  badges = {},
  hideFrom = 'md',
}: {
  items: NavItem[];
  /** path -> badge count */
  badges?: Record<string, number | undefined>;
  hideFrom?: 'md' | 'never';
}) {
  const { pathname } = useLocation();
  return (
    <nav
      aria-label="Primary"
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur pb-[env(safe-area-inset-bottom)] ${
        hideFrom === 'md' ? 'md:hidden' : ''
      }`}
    >
      <ul className="mx-auto flex max-w-2xl items-stretch justify-around">
        {items.map((item) => {
          const active = isNavActive(pathname, item);
          const badge = badges[item.path];
          const Icon = item.icon;
          return (
            <li key={item.path} className="flex-1">
              <Link
                to={item.path}
                aria-current={active ? 'page' : undefined}
                className={`relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium transition-colors ${
                  active ? 'text-forest' : 'text-ink-2'
                }`}
              >
                <span className="relative">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {badge ? (
                    <span className="absolute -right-2.5 -top-1.5 grid min-w-[16px] place-items-center rounded-full bg-gold-btn px-1 text-[11px] font-semibold leading-4 text-white">
                      {badge > 99 ? '99+' : badge}
                    </span>
                  ) : null}
                </span>
                <span className={active ? 'font-semibold' : ''}>{item.label}</span>
                {active && <span className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-gold" aria-hidden="true" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
