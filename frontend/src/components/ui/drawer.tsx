import type { ReactNode } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';

interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** 'right' = side panel on >=768px, bottom sheet on phones. 'bottom' = bottom sheet at every width. */
  side?: 'right' | 'bottom';
  children: ReactNode;
}

/** Focus-trapped slide-in panel (Radix Dialog). Esc closes; focus returns to the trigger. */
export function Drawer({ open, onOpenChange, title, side = 'right', children }: DrawerProps) {
  const position =
    side === 'bottom'
      ? 'inset-x-0 bottom-0 max-h-[88vh] rounded-t-card data-[state=open]:animate-slide-up'
      : 'inset-x-0 bottom-0 max-h-[88vh] rounded-t-card data-[state=open]:animate-slide-up md:inset-y-0 md:right-0 md:left-auto md:bottom-auto md:max-h-none md:w-[440px] md:rounded-none md:rounded-l-card';
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[60] bg-ink/50 data-[state=open]:animate-fade-in" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className={`fixed z-[60] flex flex-col bg-surface border border-line shadow-soft focus:outline-none ${position}`}
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-line shrink-0">
            <DialogPrimitive.Title className="font-display text-xl font-semibold text-ink">
              {title}
            </DialogPrimitive.Title>
            <DialogPrimitive.Close
              aria-label="Close panel"
              className="p-2 -mr-2 rounded-ctl text-ink-2 hover:bg-sunk hover:text-ink transition-colors"
            >
              <X className="w-5 h-5" />
            </DialogPrimitive.Close>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
