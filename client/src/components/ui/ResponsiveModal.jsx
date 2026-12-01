import React, { useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * Shared responsive modal/sheet wrapper:
 * - Phones (< 768px): full-screen or bottom sheet with safe-area padding and no expensive backdrop blur
 * - Tablets & Desktops (>= 768px): centered dialog with maxWidth and max-h-[calc(100dvh-2rem)]
 */
export default function ResponsiveModal({
  isOpen,
  onClose,
  title,
  maxWidthClass = 'md:max-w-lg',
  fullScreenOnMobile = false,
  children,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 md:backdrop-blur-sm md:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${maxWidthClass} bg-surface border border-border-main shadow-2xl flex flex-col overflow-hidden ${
          fullScreenOnMobile
            ? 'h-[100dvh] md:h-auto md:max-h-[calc(100dvh-2rem)] rounded-none md:rounded-3xl'
            : 'max-h-[90dvh] md:max-h-[calc(100dvh-2rem)] rounded-t-3xl md:rounded-3xl'
        }`}
      >
        {title && (
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-border-main shrink-0 safe-top">
            <h2 className="font-heading font-bold text-base text-text-primary truncate min-w-0">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-full text-text-muted hover:text-text-primary hover:bg-surface-alt transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}
        <div className="flex-1 min-w-0 overflow-y-auto safe-bottom">{children}</div>
      </div>
    </div>
  );
}
