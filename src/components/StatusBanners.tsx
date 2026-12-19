import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useOnline } from '../hooks/useOnline';
import { applyUpdate, onUpdateReady } from '../services/swRegister';
import { Icon } from './Icon';

/** Indicateur discret « Mode hors ligne ». */
export function OfflineBadge() {
  const online = useOnline();
  return (
    <AnimatePresence>
      {!online && (
        <motion.div role="status" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
          className="fixed left-1/2 top-[calc(env(safe-area-inset-top)+6px)] z-[60] -translate-x-1/2 flex items-center gap-1.5 rounded-full bg-night/85 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
          <Icon name="offline" size={14} /> Mode hors ligne
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function useUpdateAvailable() {
  const [available, setAvailable] = useState(false);
  useEffect(() => onUpdateReady(() => setAvailable(true)), []);
  return available;
}

/** Notification discrète de mise à jour — jamais affichée pendant une réunion en cours. */
export function UpdateBanner({ suppressed }: { suppressed: boolean }) {
  const available = useUpdateAvailable();
  const [dismissed, setDismissed] = useState(false);
  const show = available && !suppressed && !dismissed;
  return (
    <AnimatePresence>
      {show && (
        <motion.div role="status" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}
          className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+76px)] z-50 mx-auto flex max-w-md items-center gap-3 rounded-[20px] bg-night/95 p-3 pl-4 text-white shadow-glow backdrop-blur">
          <Icon name="spark" size={20} className="text-violet-400" />
          <p className="flex-1 text-sm"><strong>Nouvelle version disponible.</strong><br /><span className="text-white/70">Vos données sont conservées.</span></p>
          <button type="button" onClick={() => setDismissed(true)} className="px-2 text-sm text-white/60">Plus tard</button>
          <button type="button" onClick={applyUpdate} className="rounded-full bg-gradient-to-r from-electric to-violet px-4 py-2 text-sm font-semibold">Mettre à jour</button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
