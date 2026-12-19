import { motion } from 'motion/react';
import { useState } from 'react';
import type { Meeting } from '../models/types';
import { useStore } from '../hooks/useStore';
import { MOOD_LEVELS, moodStats } from '../services/mood';
import { haptic } from '../utils/share';
import { Confirm } from './Sheet';
import { Button } from './ui';

function Gauge({ average, count, color, label }: { average: number | null; count: number; color: string; label: string }) {
  const r = 80; const half = Math.PI * r;
  const p = average === null ? 0 : (average - 1) / 4;
  return (
    <div className="mx-auto w-[240px]">
      <div className="relative">
      <svg viewBox="0 0 200 112" className="w-full" role="img" aria-label={average === null ? 'Aucune réponse' : `Énergie collective ${average.toFixed(1)} sur 5`}>
        <defs>
          <linearGradient id="moodgrad" x1="0" x2="1">
            {MOOD_LEVELS.map((l, i) => <stop key={l.value} offset={i / 4} stopColor={l.color} />)}
          </linearGradient>
        </defs>
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" strokeWidth="16" strokeLinecap="round" className="stroke-night/10 dark:stroke-white/10" />
        <motion.path d="M20 100 A80 80 0 0 1 180 100" fill="none" strokeWidth="16" strokeLinecap="round" stroke="url(#moodgrad)" strokeDasharray={half}
          initial={false} animate={{ strokeDashoffset: half * (1 - p) }} transition={{ type: 'spring', stiffness: 80, damping: 16 }} />
      </svg>
      <div className="absolute inset-x-0 -bottom-1 flex flex-col items-center">
        <motion.span key={average ?? 'none'} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="font-rounded text-5xl font-bold tabular-nums" style={{ color }}>
          {average === null ? '—' : average.toFixed(1)}
        </motion.span>
      </div>
      </div>
      <p className="mt-1 text-center text-sm font-semibold" style={{ color }}>{label}</p>
      <p className="mt-0.5 text-center text-sm text-night/55 dark:text-white/55" aria-live="polite">{count} réponse{count > 1 ? 's' : ''}</p>
    </div>
  );
}

/** Mood Meter collectif : saisie anonyme (aucun nom n'est jamais associé aux réponses). */
export function MoodMeter({ meeting }: { meeting: Meeting }) {
  const { settings, actions } = useStore();
  const [stack, setStack] = useState<number[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);
  const s = moodStats(meeting.mood);
  const max = Math.max(1, ...meeting.mood);

  return (
    <div className="space-y-4">
      <div className="rounded-[28px] bg-white p-5 shadow-card ring-1 ring-black/5 dark:bg-night-700/80 dark:ring-white/5">
        <p className="text-center text-xl font-bold tracking-tight">Quelle est l’énergie de l’équipe aujourd’hui ?</p>
        <p className="mt-1 text-center text-sm text-night/55 dark:text-white/55">Chacun annonce son niveau ; saisie anonyme.</p>
        <div className="mt-4"><Gauge average={s.average} count={s.count} color={s.color} label={s.label} /></div>
      </div>

      <div className="grid grid-cols-5 gap-2" role="group" aria-label="Ajouter une réponse">
        {MOOD_LEVELS.map((l) => (
          <motion.button type="button" key={l.value} whileTap={{ scale: 0.88 }} onClick={() => { actions.moodAdd(l.value); setStack((st) => [...st, l.value]); haptic(settings.haptics, 8); }}
            aria-label={`Ajouter une réponse ${l.value} – ${l.label}`}
            className="flex flex-col items-center rounded-[20px] py-3 text-white shadow-card" style={{ background: `linear-gradient(160deg, ${l.color}, ${l.color}CC)` }}>
            <span className="text-2xl" aria-hidden="true">{l.emoji}</span>
            <span className="font-rounded text-xl font-bold">{l.value}</span>
            <span className="px-0.5 text-center text-[10px] font-semibold leading-tight opacity-95">{l.label}</span>
          </motion.button>
        ))}
      </div>

      <div className="rounded-[28px] bg-white p-5 shadow-card ring-1 ring-black/5 dark:bg-night-700/80 dark:ring-white/5">
        <p className="mb-3 text-[13px] font-semibold uppercase tracking-wide text-night/50 dark:text-white/50">Répartition</p>
        <div className="space-y-2.5">
          {MOOD_LEVELS.slice().reverse().map((l) => {
            const c = meeting.mood[l.value - 1];
            return (
              <div key={l.value} className="flex items-center gap-3">
                <span className="w-24 text-sm">{l.value} · {l.label}</span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-night/5 dark:bg-white/10">
                  <motion.div className="h-full rounded-full" style={{ background: l.color }} initial={false} animate={{ width: `${(c / max) * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 18 }} />
                </div>
                <span className="w-6 text-right font-semibold tabular-nums">{c}</span>
                <button type="button" aria-label={`Retirer une réponse ${l.value}`} disabled={c === 0} onClick={() => actions.moodRemove(l.value)}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-night/5 text-lg leading-none disabled:opacity-25 dark:bg-white/10">−</button>
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex gap-2">
          <Button className="flex-1" icon="undo" aria-label="Annuler la dernière saisie" disabled={stack.length === 0} onClick={() => { const last = stack[stack.length - 1]; actions.moodRemove(last); setStack((st) => st.slice(0, -1)); }}>Annuler</Button>
          <Button className="flex-1" icon="trash" disabled={s.count === 0} onClick={() => setConfirmReset(true)}>Réinitialiser</Button>
        </div>
      </div>
      <Confirm open={confirmReset} title="Réinitialiser le Mood Meter ?" message="Toutes les réponses de cette réunion seront effacées." confirmLabel="Réinitialiser" danger
        onCancel={() => setConfirmReset(false)} onConfirm={() => { actions.moodReset(); setStack([]); setConfirmReset(false); }} />
    </div>
  );
}
