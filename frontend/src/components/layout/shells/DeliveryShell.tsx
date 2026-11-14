import type { ReactNode } from 'react';
import { User } from 'lucide-react';
import { NotificationBell } from '../../NotificationBell';
import { BrandMark, BottomTabBar, UserMenu } from './ShellParts';
import { DELIVERY_TABS } from './nav-config';

/** Delivery partner shell: mobile-first, bottom tabs at every width, large touch targets. */
export function DeliveryShell({ children }: { children: ReactNode; title?: string; subtitle?: string }) {
  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-4">
          <BrandMark subtitle="Delivery" to="/delivery/dashboard" compact />
          <div className="ml-auto flex items-center gap-1">
            <NotificationBell />
            <UserMenu links={[{ path: '/buyer/profile', label: 'My profile', icon: User }]} />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 pb-28 pt-5">
        <div className="admin-page-enter">{children}</div>
      </main>
      <BottomTabBar items={DELIVERY_TABS} hideFrom="never" />
    </div>
  );
}
