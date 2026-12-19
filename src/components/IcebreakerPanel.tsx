import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ICEBREAKER_BY_ID } from '../data/icebreakers';
import type { Meeting } from '../models/types';
import { useStore } from '../hooks/useStore';
import { useShake } from '../hooks/useShake';
import { useCountdownTimer } from '../hooks/useTimer';
import { currentIcebreakerId } from '../services/meetings';
import { formatDuration } from '../utils/date';
import { haptic } from '../utils/share';
import { Button, IconButton, Pill } from './ui';
import { Icon } from './Icon';

function Ring({ progress, children }: { progress: number; children: ReactNode }) {
  const r = 54; const c = 2 * Math.PI * r;
  return (
    <div className="relative h-36 w-36">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" className="stroke-night/10 dark:stroke-white/10" />
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" strokeLinecap="round" stroke="url(#ibgrad)" strokeDasharray={c} strokeDashoffset={c * (1 - progress)} style={{ transition: 'stroke-dashoffset .3s linear' }} />
        <defs><linearGradient id="ibgrad" x1="0" x2="1"><stop offset="0" stopColor="#3478F6" /><stop offset="1" stopColor="#7856FF" /></linearGradient></defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

export function IcebreakerPanel({ meeting }: { meeting: Meeting }) {
  const { favorites, settings, actions } = useStore();
  const id = currentIcebreakerId(meeting);
  const b = ICEBREAKER_BY_ID.get(id);
  const timer = useCountdownTimer((b?.duration ?? 10) * 60);
  const fav = favorites.icebreakers.includes(id);
  useShake(() => { if (timer.state === 'idle') { actions.icebreakerShuffle(); haptic(settings.haptics); } }, settings.shakeEnabled);
  if (!b) return null;
  const total = b.duration * 60 * 1000;
  const change = (fn: () => void) => { timer.reset(); fn(); };

  return (
    <div className="space-y-4">
      <AnimatePresence mode="wait">
        <motion.article key={b.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.25 }}
          className="rounded-[28px] bg-white p-5 shadow-card ring-1 ring-black/5 dark:bg-night-700/80 dark:ring-white/5">
          <div className="flex flex-wrap items-center gap-2">
            <Pill className="bg-violet/12 text-violet dark:text-violet-400">{b.category}</Pill>
            <Pill className="bg-night/5 text-night/70 dark:bg-white/10 dark:text-white/70"><Icon name="timer" size={13} /> {b.duration} min</Pill>
            {meeting.icebreakerDone && <Pill className="bg-[#34C759]/15 text-[#1F8F3E] dark:text-[#6EF2A4]"><Icon name="check" size={13} /> Réalisé</Pill>}
          </div>
          <h3 className="mt-3 text-2xl font-bold tracking-tight">{b.title}</h3>
          <p className="mt-1 text-[15px] text-night/60 dark:text-white/60"><strong className="font-semibold text-night/80 dark:text-white/80">Objectif :</strong> {b.objective}</p>
          <div className="mt-4 rounded-2xl bg-gradient-to-br from-electric/10 to-violet/10 p-4">
            <p className="text-[13px] font-semibold uppercase tracking-wide text-electric dark:text-electric-400">Consigne</p>
            <p className="mt-1 text-[17px] font-medium leading-snug">{b.instruction}</p>
          </div>
          <ol className="mt-4 space-y-2">
            {b.steps.map((s, i) => (
              <li key={i} className="flex gap-3 text-[15px]">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-night text-xs font-bold text-white dark:bg-white dark:text-night">{i + 1}</span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 border-t border-black/5 pt-3 text-[15px] italic text-night/70 dark:border-white/10 dark:text-white/70"><span className="font-semibold not-italic">Conclusion : </span>{b.conclusion}</p>
        </motion.article>
      </AnimatePresence>

      <div className="flex items-center justify-between gap-2">
        <IconButton icon="left" label="Icebreaker précédent" onClick={() => change(actions.icebreakerPrev)} disabled={meeting.icebreakerIndex === 0 || timer.state === 'running'} />
        <IconButton icon="heart" label={fav ? 'Retirer des favoris' : 'Ajouter aux favoris'} active={fav} filled={fav} onClick={() => actions.toggleFavorite('icebreakers', id)} />
        <IconButton icon="shuffle" label="Mélanger" onClick={() => change(() => { actions.icebreakerShuffle(); haptic(settings.haptics); })} disabled={timer.state === 'running'} />
        <IconButton icon="right" label="Icebreaker suivant" onClick={() => change(actions.icebreakerNext)} disabled={timer.state === 'running'} />
      </div>

      <div className="flex flex-col items-center rounded-[28px] bg-white p-5 shadow-card ring-1 ring-black/5 dark:bg-night-700/80 dark:ring-white/5">
        <Ring progress={timer.state === 'idle' ? 1 : timer.remaining / total}>
          <span className="font-rounded text-3xl font-bold tabular-nums" aria-live="off">{formatDuration(timer.remaining)}</span>
          <span className="text-xs text-night/50 dark:text-white/50">{timer.state === 'running' ? 'en cours' : timer.state === 'paused' ? 'en pause' : timer.state === 'finished' ? 'terminé' : 'chronomètre'}</span>
        </Ring>
        <div className="mt-4 flex w-full flex-wrap justify-center gap-2">
          {timer.state === 'idle' && <Button variant="primary" icon="play" onClick={() => { timer.start(); haptic(settings.haptics); }}>Démarrer</Button>}
          {timer.state === 'running' && <Button icon="pause" onClick={timer.pause}>Pause</Button>}
          {timer.state === 'paused' && <Button variant="primary" icon="play" onClick={timer.resume}>Reprise</Button>}
          {(timer.state === 'running' || timer.state === 'paused') && <Button icon="stop" onClick={() => { timer.finish(); haptic(settings.haptics, [20, 60, 20]); }}>Terminer</Button>}
          {timer.state === 'finished' && <Button icon="refresh" onClick={timer.reset}>Relancer</Button>}
        </div>
        <div className="mt-3 w-full">
          {meeting.icebreakerDone ? (
            <Button className="w-full" onClick={() => actions.setIcebreakerDone(false)} icon="undo">Annuler « réalisé »</Button>
          ) : (
            <Button className="w-full" variant="success" icon="check" onClick={() => { actions.setIcebreakerDone(true); haptic(settings.haptics, 15); }}>Enregistrer comme réalisé</Button>
          )}
        </div>
      </div>
    </div>
  );
}
