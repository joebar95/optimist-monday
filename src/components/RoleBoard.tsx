import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useMemo, useState } from 'react';
import { ROLES, ROLE_KEYS, type Meeting, type RoleKey } from '../models/types';
import { useStore } from '../hooks/useStore';
import { useShake } from '../hooks/useShake';
import { eligibleMembers } from '../services/meetings';
import { haptic } from '../utils/share';
import { Button, cx } from './ui';
import { Icon } from './Icon';
import { Sheet } from './Sheet';

/** Quatre cartes de rôles : mélange animé, révélation, modification manuelle et validation. */
export function RoleBoard({ meeting, compact = false, allowShake = true }: { meeting: Meeting; compact?: boolean; allowShake?: boolean }) {
  const { members, settings, actions } = useStore();
  const reduce = useReducedMotion();
  const [shuffling, setShuffling] = useState(false);
  const [revealKey, setRevealKey] = useState(0);
  const [editing, setEditing] = useState<RoleKey | null>(null);
  const [burst, setBurst] = useState(false);

  const nameOf = useMemo(() => {
    const map = new Map(members.map((m) => [m.id, m.name]));
    return (id: string | null) => (id ? map.get(id) ?? 'Membre retiré' : null);
  }, [members]);
  const absent = new Set(meeting.absentIds);
  const present = eligibleMembers(members).filter((m) => !absent.has(m.id));
  const missing = ROLE_KEYS.filter((r) => !meeting.roles[r]).length;

  const shuffle = useCallback(() => {
    if (shuffling) return;
    haptic(settings.haptics, [10, 40, 10]);
    if (reduce) { actions.shuffleRoles(); setRevealKey((k) => k + 1); return; }
    setShuffling(true);
    setTimeout(() => { actions.shuffleRoles(); setRevealKey((k) => k + 1); }, 650);
    setTimeout(() => { setShuffling(false); setBurst(true); haptic(settings.haptics, 20); }, 1150);
    setTimeout(() => setBurst(false), 2100);
  }, [shuffling, reduce, actions, settings.haptics]);

  useShake(shuffle, allowShake && settings.shakeEnabled && !editing);

  return (
    <div>
      <div className={cx('relative grid grid-cols-2', compact ? 'gap-2.5' : 'gap-3')}>
        {ROLE_KEYS.map((r, i) => {
          const role = ROLES[r];
          const name = nameOf(meeting.roles[r]);
          return (
            <motion.button type="button" key={r} onClick={() => setEditing(r)} aria-label={`${role.label} : ${name ?? 'non attribué'}. Modifier`}
              className={cx('relative overflow-hidden rounded-[24px] bg-gradient-to-br p-4 text-left text-white shadow-card', role.gradient, compact ? 'min-h-[104px]' : 'min-h-[128px]')}
              animate={shuffling ? { rotateY: [0, 180, 360], x: [0, (i % 2 ? -1 : 1) * 40, 0], y: [0, (i < 2 ? 1 : -1) * 30, 0], scale: [1, 0.9, 1] } : { rotateY: 0, x: 0, y: 0, scale: 1 }}
              transition={shuffling ? { duration: 1.05, ease: 'easeInOut', delay: i * 0.04 } : { duration: 0 }}
              whileTap={{ scale: 0.96 }}>
              <div className="flex items-center justify-between">
                <span className="text-2xl" aria-hidden="true">{role.emoji}</span>
                <Icon name="edit" size={16} className="opacity-70" />
              </div>
              <p className="mt-2 text-[12px] font-semibold uppercase tracking-wider opacity-85">{role.label}</p>
              <AnimatePresence mode="wait">
                <motion.p key={`${revealKey}-${meeting.roles[r]}`} className={cx('font-bold leading-tight', compact ? 'text-xl' : 'text-[22px]')}
                  initial={reduce ? false : { opacity: 0, y: 12, filter: 'blur(6px)' }} animate={{ opacity: shuffling ? 0 : 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35, delay: shuffling ? 0 : 0.08 * i }}>
                  {name ?? '—'}
                </motion.p>
              </AnimatePresence>
            </motion.button>
          );
        })}
        <AnimatePresence>
          {burst && (
            <motion.div className="pointer-events-none absolute inset-0 flex items-center justify-center" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.3 }}>
              <div className="flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-sm font-bold text-night shadow-glow">
                <Icon name="check" size={18} className="text-[#34C759]" /> Nouveaux rôles !
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {missing > 0 && (
        <p className="mt-3 rounded-2xl bg-[#FF9F43]/15 px-4 py-2.5 text-sm text-[#B35F00] dark:text-[#FFB866]" role="status">
          {present.length} participant(s) disponible(s) : {missing} rôle(s) ne peuvent pas être attribués.
        </p>
      )}

      <div className="mt-4 flex flex-col gap-2.5">
        <Button variant="primary" size="lg" icon="shuffle" onClick={shuffle} disabled={shuffling || present.length === 0}>MÉLANGER LES RÔLES</Button>
        {meeting.rolesValidated ? (
          <div className="flex items-center justify-between rounded-full bg-[#34C759]/12 py-1.5 pl-4 pr-1.5">
            <span className="flex items-center gap-2 text-sm font-semibold text-[#1F8F3E] dark:text-[#6EF2A4]"><Icon name="check" size={18} /> Rôles validés et enregistrés</span>
            <Button size="sm" onClick={() => actions.validateRoles(false)}>Modifier</Button>
          </div>
        ) : (
          <Button variant="success" icon="check" onClick={() => { actions.validateRoles(true); haptic(settings.haptics, 15); }} disabled={ROLE_KEYS.every((r) => !meeting.roles[r])}>Valider les attributions</Button>
        )}
        {settings.shakeEnabled && allowShake && <p className="text-center text-xs text-night/45 dark:text-white/45">Astuce : secouez l’iPhone pour mélanger.</p>}
      </div>

      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing ? `Rôle : ${ROLES[editing].label}` : ''}>
        {editing && (
          <div className="space-y-5">
            <p className="text-sm text-night/60 dark:text-white/60">{ROLES[editing].description} Choisir une personne déjà affectée échange les deux rôles.</p>
            <div className="grid grid-cols-2 gap-2">
              {present.map((m) => {
                const held = ROLE_KEYS.find((r) => meeting.roles[r] === m.id);
                const selected = meeting.roles[editing] === m.id;
                return (
                  <button type="button" key={m.id} onClick={() => { actions.assignRole(editing, m.id); setEditing(null); }}
                    className={cx('rounded-2xl px-3 py-3 text-left ring-1 transition', selected ? 'bg-violet text-white ring-violet' : 'bg-white ring-black/5 dark:bg-night-700 dark:ring-white/10')}>
                    <span className="block font-semibold">{m.name}</span>
                    <span className={cx('block text-xs', selected ? 'text-white/80' : 'text-night/50 dark:text-white/50')}>{held ? `Actuellement ${ROLES[held].short}` : 'Disponible'}</span>
                  </button>
                );
              })}
            </div>
            <div>
              <p className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-night/50 dark:text-white/50">Échanger avec</p>
              <div className="flex flex-wrap gap-2">
                {ROLE_KEYS.filter((r) => r !== editing).map((r) => (
                  <Button key={r} size="sm" icon="swap" onClick={() => { actions.swapRoles(editing, r); setEditing(null); }}>{ROLES[r].label}</Button>
                ))}
              </div>
            </div>
            <Button className="w-full" variant="ghost" onClick={() => { actions.assignRole(editing, null); setEditing(null); }}>Laisser ce rôle vacant</Button>
          </div>
        )}
      </Sheet>
    </div>
  );
}
