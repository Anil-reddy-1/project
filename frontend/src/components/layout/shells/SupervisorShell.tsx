import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { User } from 'lucide-react';
import { NotificationBell } from '../../NotificationBell';
import { BrandMark, BottomTabBar, UserMenu } from './ShellParts';
import { SUPERVISOR_TABS, isNavActive } from './nav-config';

/** Supervisor shell: top bar with tabs at >=768px, bottom tab bar on phones. */
export function SupervisorShell({ children }: { children: ReactNode; title?: string; subtitle?: string }) {
  const { pathname } = useLocation();
  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-4 px-4 sm:px-6">
          <BrandMark subtitle="Supervisor" to="/supervisor/dashboard" compact />
          <nav aria-label="Supervisor" className="ml-4 hidden items-center gap-1 md:flex">
            {SUPERVISOR_TABS.slice(0, 3).map((item) => {
              const active = isNavActive(pathname, item);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={active ? 'page' : undefined}
                  className={`relative flex min-h-10 items-center rounded-ctl px-3 text-sm transition-colors ${
                    active ? 'font-semibold text-forest' : 'font-medium text-ink-2 hover:bg-sunk hover:text-ink'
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
            <UserMenu links={[{ path: '/buyer/profile', label: 'My profile', icon: User }]} />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1400px] px-4 pb-24 pt-6 sm:px-6 md:pb-10">
        <div className="admin-page-enter">{children}</div>
      </main>
      <BottomTabBar items={SUPERVISOR_TABS} />
    </div>
  );
}
