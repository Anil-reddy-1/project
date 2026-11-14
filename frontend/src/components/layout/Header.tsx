import { Menu } from 'lucide-react';
import { NotificationBell } from '../NotificationBell';
import { UserMenu } from './shells/ShellParts';
import { User } from 'lucide-react';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  onMenuClick?: () => void;
}

/** Admin top bar: menu button (below 1024px), page title, notifications, account menu. */
export function Header({ title = 'Dashboard', subtitle, onMenuClick }: HeaderProps) {
  return (
    <header className="fixed left-0 right-0 top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-line bg-surface/95 px-3 backdrop-blur sm:px-5 lg:left-64">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          aria-label="Open navigation"
          onClick={onMenuClick}
          className="grid h-11 w-11 place-items-center rounded-ctl text-ink-2 hover:bg-sunk lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-semibold leading-tight text-ink">{title}</p>
          {subtitle && <p className="hidden truncate text-xs text-ink-2 sm:block">{subtitle}</p>}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <NotificationBell />
        <UserMenu links={[{ path: '/buyer/profile', label: 'My profile', icon: User }]} />
      </div>
    </header>
  );
}
