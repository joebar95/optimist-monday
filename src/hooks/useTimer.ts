import { useCallback, useEffect, useRef, useState } from 'react';

/** Chronomètre à rebours robuste (basé sur l'horloge, pas sur le nombre de ticks). */
export function useCountdownTimer(durationSec: number) {
  const [state, setState] = useState<'idle' | 'running' | 'paused' | 'finished'>('idle');
  const [remaining, setRemaining] = useState(durationSec * 1000);
  const endAt = useRef(0);

  useEffect(() => { if (state === 'idle') setRemaining(durationSec * 1000); }, [durationSec, state]);

  useEffect(() => {
    if (state !== 'running') return;
    const t = setInterval(() => {
      const r = endAt.current - Date.now();
      if (r <= 0) { setRemaining(0); setState('finished'); } else setRemaining(r);
    }, 250);
    return () => clearInterval(t);
  }, [state]);

  const start = useCallback(() => { endAt.current = Date.now() + durationSec * 1000; setRemaining(durationSec * 1000); setState('running'); }, [durationSec]);
  const pause = useCallback(() => { setRemaining(Math.max(0, endAt.current - Date.now())); setState('paused'); }, []);
  const resume = useCallback(() => { setRemaining((r) => { endAt.current = Date.now() + r; return r; }); setState('running'); }, []);
  const finish = useCallback(() => setState('finished'), []);
  const reset = useCallback(() => { setState('idle'); setRemaining(durationSec * 1000); }, [durationSec]);
  return { state, remaining, start, pause, resume, finish, reset };
}
