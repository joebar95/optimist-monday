import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';

/** Feuille modale inférieure (bottom sheet), accessible au pouce. */
export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    const prev = document.activeElement as HTMLElement | null;
    setTimeout(() => panel.current?.focus(), 30);
    return () => { window.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center" role="presentation">
          <motion.div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={id}
            className="relative max-h-[88dvh] w-full max-w-xl overflow-hidden rounded-t-[30px] bg-[#F3F5FB] outline-none dark:bg-night-800"
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 32, stiffness: 340 }}>
            <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-night/15 dark:bg-white/20" />
            <div className="flex items-center justify-between px-5 pb-2 pt-3">
              <h2 id={id} className="text-lg font-bold">{title}</h2>
              <button type="button" onClick={onClose} aria-label="Fermer" className="flex h-9 w-9 items-center justify-center rounded-full bg-night/5 dark:bg-white/10"><Icon name="x" size={18} /></button>
            </div>
            <div className="max-h-[calc(88dvh-140px)] overflow-y-auto px-5 pb-4">{children}</div>
            {footer && <div className="border-t border-black/5 px-5 pb-[calc(env(safe-area-inset-bottom)+14px)] pt-3 dark:border-white/10">{footer}</div>}
            {!footer && <div className="h-[calc(env(safe-area-inset-bottom)+10px)]" />}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/** Dialogue de confirmation (actions destructrices ou irréversibles). */
export function Confirm({ open, title, message, confirmLabel, danger, onConfirm, onCancel }: { open: boolean; title: string; message: ReactNode; confirmLabel: string; danger?: boolean; onConfirm: () => void; onCancel: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-8" role="presentation">
          <motion.div className="absolute inset-0 bg-black/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onCancel} />
          <motion.div role="alertdialog" aria-modal="true" aria-label={title}
            className="relative w-full max-w-[300px] overflow-hidden rounded-[22px] bg-white/95 text-center backdrop-blur dark:bg-night-700/95"
            initial={{ scale: 1.08, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.96, opacity: 0 }}>
            <div className="px-5 pb-4 pt-5">
              <p className="text-[17px] font-semibold">{title}</p>
              <div className="mt-1 text-[13px] text-night/65 dark:text-white/65">{message}</div>
            </div>
            <div className="grid grid-cols-2 border-t border-black/10 dark:border-white/10">
              <button type="button" onClick={onCancel} className="border-r border-black/10 py-3 text-[17px] text-electric dark:border-white/10 dark:text-electric-400">Annuler</button>
              <button type="button" onClick={onConfirm} className={`py-3 text-[17px] font-semibold ${danger ? 'text-[#FF3B30]' : 'text-electric dark:text-electric-400'}`}>{confirmLabel}</button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
