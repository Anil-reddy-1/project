import type { ReactNode } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const sizeClasses = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  // Legacy aliases
  medium: 'max-w-lg',
  lg: 'max-w-2xl',
  large: 'max-w-2xl',
  xl: 'max-w-4xl',
};

/**
 * Modal built on Radix Dialog: focus is trapped and restored to the trigger,
 * Escape closes, and the page behind is inert. Props are unchanged.
 */
export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'md',
}: ModalProps) {
  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[60] bg-ink/50 data-[state=open]:animate-fade-in" />
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 pointer-events-none">
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className={`pointer-events-auto relative flex flex-col bg-surface rounded-t-card sm:rounded-card shadow-soft border border-line w-full ${
              (sizeClasses as Record<string, string>)[size] ?? sizeClasses.md
            } max-h-[92vh] sm:max-h-[90vh] data-[state=open]:animate-slide-up focus:outline-none`}
          >
            <div className="flex items-start justify-between px-5 sm:px-6 py-4 sm:py-5 border-b border-line shrink-0">
              <div className="min-w-0">
                <DialogPrimitive.Title className="font-display text-xl font-semibold text-ink leading-tight">
                  {title}
                </DialogPrimitive.Title>
                {subtitle && <p className="text-sm text-ink-2 mt-0.5">{subtitle}</p>}
              </div>
              <DialogPrimitive.Close
                aria-label="Close dialog"
                className="p-2 hover:bg-sunk rounded-ctl text-ink-2 hover:text-ink transition-colors shrink-0 ml-4 -mt-1 -mr-2"
              >
                <X className="w-5 h-5" />
              </DialogPrimitive.Close>
            </div>
            <div className="px-5 sm:px-6 py-4 sm:py-5 overflow-y-auto flex-1 min-h-0">{children}</div>
            {footer && (
              <div className="flex items-center justify-end gap-2.5 px-5 sm:px-6 py-4 border-t border-line bg-sunk/60 rounded-b-card shrink-0">
                {footer}
              </div>
            )}
          </DialogPrimitive.Content>
        </div>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
