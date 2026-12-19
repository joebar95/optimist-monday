/**
 * Enregistrement du Service Worker et cycle de mise à jour contrôlé :
 * la nouvelle version s'installe en arrière-plan, puis attend que l'utilisateur
 * appuie sur « Mettre à jour ». IndexedDB n'est jamais touchée.
 */
type Listener = (reg: ServiceWorkerRegistration) => void;

let registration: ServiceWorkerRegistration | null = null;
let waitingListeners: Listener[] = [];
let reloading = false;

export function onUpdateReady(l: Listener) {
  waitingListeners.push(l);
  if (registration?.waiting && navigator.serviceWorker.controller) l(registration);
  return () => { waitingListeners = waitingListeners.filter((x) => x !== l); };
}

const notify = (reg: ServiceWorkerRegistration) => waitingListeners.forEach((l) => l(reg));

export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
  try {
    const base = import.meta.env.BASE_URL;
    registration = await navigator.serviceWorker.register(`${base}sw.js`, { scope: base });
    const reg = registration;
    if (reg.waiting && navigator.serviceWorker.controller) notify(reg);
    reg.addEventListener('updatefound', () => {
      const sw = reg.installing;
      sw?.addEventListener('statechange', () => {
        if (sw.state === 'installed' && navigator.serviceWorker.controller) notify(reg);
      });
    });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloading) return;
      reloading = true;
      window.location.reload();
    });
    // Vérifications périodiques et au retour au premier plan
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
  } catch (e) {
    console.warn('Service Worker non enregistré', e);
  }
}

export async function checkForUpdate(): Promise<'update' | 'uptodate' | 'unavailable'> {
  if (!registration) return 'unavailable';
  try { await registration.update(); } catch { return 'unavailable'; }
  return registration.waiting || registration.installing ? 'update' : 'uptodate';
}

export function applyUpdate() {
  const waiting = registration?.waiting;
  if (waiting) waiting.postMessage({ type: 'SKIP_WAITING' });
}

export function swActive(): boolean { return !!navigator.serviceWorker?.controller; }
