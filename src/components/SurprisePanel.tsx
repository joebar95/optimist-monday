import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { QUESTIONS, QUESTION_BY_ID } from '../data/questions';
import type { Meeting, SurpriseQuestion } from '../models/types';
import { useStore } from '../hooks/useStore';
import { useShake } from '../hooks/useShake';
import { haptic, shareText } from '../utils/share';
import { formatShortDate } from '../utils/date';
import { Sheet } from './Sheet';
import { useToast } from './Toast';
import { Button, IconButton, Pill } from './ui';

export function SurprisePanel({ meeting, compact = false }: { meeting: Meeting; compact?: boolean }) {
  const { meetings, favorites, settings, actions } = useStore();
  const reduce = useReducedMotion();
  const toast = useToast();
  const lastId = meeting.surpriseIds[meeting.surpriseIds.length - 1];
  const [shown, setShown] = useState<SurpriseQuestion | null>(lastId ? QUESTION_BY_ID.get(lastId) ?? null : null);
  const [rolling, setRolling] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const spin = (animated: boolean) => {
    if (rolling) return;
    const final = actions.drawQuestion();
    haptic(settings.haptics, 10);
    if (!animated || reduce) { setShown(final); return; }
    setRolling(true);
    let delay = 45; let t = 0;
    while (delay < 420) {
      t += delay;
      const q = QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)];
      timers.current.push(window.setTimeout(() => { setShown(q); haptic(settings.haptics, 4); }, t));
      delay *= 1.13;
    }
    timers.current.push(window.setTimeout(() => { setShown(final); setRolling(false); haptic(settings.haptics, [15, 40, 25]); }, t + 480));
  };

  useShake(() => spin(true), settings.shakeEnabled);
  const fav = shown ? favorites.questions.includes(shown.id) : false;
  const historyAll = [...meetings].sort((a, b) => b.id.localeCompare(a.id)).filter((m) => m.surpriseIds.length);

  return (
    <div className="space-y-4">
      <div className={`flex flex-col items-center rounded-[28px] bg-gradient-to-br from-night to-night-600 p-6 text-white shadow-card ${compact ? 'min-h-[260px]' : 'min-h-[320px]'}`}>
        <div className="flex min-h-[120px] w-full items-center justify-center text-center" aria-live={rolling ? 'off' : 'polite'}>
          <AnimatePresence mode="popLayout">
            {shown ? (
              <motion.div key={`${shown.id}-${rolling}`} initial={{ opacity: 0, y: rolling ? 18 : 0, scale: rolling ? 1 : 0.85 }} animate={{ opacity: rolling ? 0.55 : 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -18 }} transition={{ duration: rolling ? 0.08 : 0.4, type: rolling ? 'tween' : 'spring' }}>
                {!rolling && <Pill className="mb-3 bg-white/15 text-white">{shown.theme}</Pill>}
                <p className={`font-semibold leading-snug ${rolling ? 'text-lg blur-[0.5px]' : 'text-[24px]'}`}>{shown.text}</p>
              </motion.div>
            ) : (
              <motion.p key="empty" className="text-white/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>Appuyez sur le bouton pour révéler une question.</motion.p>
            )}
          </AnimatePresence>
        </div>
        <motion.button type="button" onClick={() => spin(true)} disabled={rolling} whileTap={{ scale: 0.92 }}
          animate={rolling ? { rotate: [0, -4, 4, 0] } : { rotate: 0 }} transition={rolling ? { repeat: Infinity, duration: 0.3 } : {}}
          className="mt-6 flex h-32 w-32 items-center justify-center rounded-full bg-gradient-to-br from-electric to-violet text-xl font-black tracking-wide text-white shadow-glow ring-8 ring-white/10 disabled:opacity-80">
          SURPRISE !
        </motion.button>
      </div>
      <div className="flex items-center justify-between gap-2">
        <IconButton icon="heart" label={fav ? 'Retirer des favoris' : 'Ajouter aux favoris'} active={fav} filled={fav} disabled={!shown || rolling} onClick={() => shown && actions.toggleFavorite('questions', shown.id)} />
        <IconButton icon="share" label="Partager" disabled={!shown || rolling} onClick={async () => { if (shown) { const r = await shareText(shown.text); if (r === 'copied') toast('Question copiée', 'success'); } }} />
        <IconButton icon="shuffle" label="Mélanger" disabled={rolling} onClick={() => spin(false)} />
        <IconButton icon="history" label="Historique des questions" onClick={() => setHistoryOpen(true)} />
        <Button variant="primary" icon="right" disabled={rolling} onClick={() => spin(true)}>Suivante</Button>
      </div>
      <Sheet open={historyOpen} onClose={() => setHistoryOpen(false)} title="Questions posées">
        {historyAll.length === 0 ? <p className="py-6 text-center text-night/55 dark:text-white/55">Aucune question tirée pour l’instant.</p> : (
          <div className="space-y-5">
            {historyAll.map((m) => (
              <div key={m.id}>
                <p className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-night/50 dark:text-white/50">{formatShortDate(m.id)}</p>
                <ul className="space-y-2">
                  {m.surpriseIds.map((id, i) => {
                    const q = QUESTION_BY_ID.get(id);
                    return q ? <li key={`${id}-${i}`} className="rounded-2xl bg-white p-3 text-[15px] dark:bg-night-700">{q.text}</li> : null;
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Sheet>
    </div>
  );
}
