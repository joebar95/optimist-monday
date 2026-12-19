import { useEffect, useRef } from 'react';

type PermissionFn = () => Promise<'granted' | 'denied'>;
const motionCtor = () => (typeof window !== 'undefined' ? (window as unknown as { DeviceMotionEvent?: { requestPermission?: PermissionFn } }).DeviceMotionEvent : undefined);

export function shakeSupported(): boolean { return !!motionCtor(); }
export function shakeNeedsPermission(): boolean { return typeof motionCtor()?.requestPermission === 'function'; }

/** iOS exige une autorisation explicite, demandée lors d'un geste utilisateur. */
export async function requestShakePermission(): Promise<boolean> {
  const ctor = motionCtor();
  if (!ctor) return false;
  if (typeof ctor.requestPermission !== 'function') return true;
  try { return (await ctor.requestPermission()) === 'granted'; } catch { return false; }
}

/** Détection de secousse (accélération). Sans capteur ni autorisation : aucun effet, les boutons restent la référence. */
export function useShake(onShake: () => void, enabled: boolean) {
  const cb = useRef(onShake);
  cb.current = onShake;
  useEffect(() => {
    if (!enabled || !shakeSupported()) return;
    let last = { x: 0, y: 0, z: 0 };
    let lastShake = 0;
    let hits = 0;
    const handler = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a || a.x == null || a.y == null || a.z == null) return;
      const delta = Math.abs(a.x - last.x) + Math.abs(a.y - last.y) + Math.abs(a.z - last.z);
      last = { x: a.x, y: a.y, z: a.z };
      if (delta > 28) hits += 1; else hits = Math.max(0, hits - 0.25);
      const t = Date.now();
      if (hits >= 3 && t - lastShake > 1500) { lastShake = t; hits = 0; cb.current(); }
    };
    window.addEventListener('devicemotion', handler);
    return () => window.removeEventListener('devicemotion', handler);
  }, [enabled]);
}
