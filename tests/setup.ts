import 'fake-indexeddb/auto';
import { afterEach } from 'vitest';

// jsdom : API absentes utilisées par l'interface (ignoré pour les tests en environnement Node)
if (typeof window !== 'undefined') {
  if (!window.matchMedia) {
    window.matchMedia = (query: string) => ({
      matches: false, media: query, onchange: null,
      addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false,
    }) as MediaQueryList;
  }
  if (!('IntersectionObserver' in window)) {
    (window as unknown as { IntersectionObserver: unknown }).IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } };
  }
  window.scrollTo = (() => {}) as typeof window.scrollTo;
  afterEach(() => { window.location.hash = ''; });
}
