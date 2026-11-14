import { Link, useLocation } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { ADMIN_NAV, isNavActive } from './shells/nav-config';
import { BrandMark } from './shells/ShellParts';

interface SidebarProps {
  open?: boolean;
  onClose?: () => void;
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const { pathname } = useLocation();
  return (
    <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 py-2">
      {ADMIN_NAV.map((section, idx) => (
        <div key={idx} className="mb-1">
          {section.title && (
            <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-3">
              {section.title}
            </p>
          )}
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const active = isNavActive(pathname, item);
              const Icon = item.icon;
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-10 items-center gap-3 rounded-ctl px-3 text-sm transition-colors ${
                      active
                        ? 'bg-forest-tint font-semibold text-forest'
                        : 'font-medium text-ink-2 hover:bg-sunk hover:text-ink'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-forest' : 'text-ink-3'}`} aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** Admin sidebar: fixed at >=1024px, slide-over drawer below. */
export function Sidebar({ open = false, onClose }: SidebarProps) {
  return (
    <>
      <aside className="fixed left-0 top-0 z-30 hidden h-full w-64 flex-col border-r border-line bg-surface lg:flex">
        <div className="flex h-16 shrink-0 items-center border-b border-line px-4">
          <BrandMark subtitle="Admin" to="/admin/dashboard" />
        </div>
        <NavList />
      </aside>

      <Dialog.Root open={open} onOpenChange={(o) => !o && onClose?.()}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[60] bg-ink/50 data-[state=open]:animate-fade-in lg:hidden" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed left-0 top-0 z-[60] flex h-full w-72 max-w-[85vw] flex-col bg-surface shadow-soft focus:outline-none lg:hidden"
          >
            <Dialog.Title className="sr-only">Navigation</Dialog.Title>
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-4">
              <BrandMark subtitle="Admin" to="/admin/dashboard" />
              <Dialog.Close aria-label="Close navigation" className="rounded-ctl p-2 text-ink-2 hover:bg-sunk">
                <X className="h-5 w-5" />
              </Dialog.Close>
            </div>
            <NavList onNavigate={onClose} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
