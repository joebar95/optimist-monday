import { useCallback, useEffect, useState } from 'react';

/**
 * Routage par ancre (#/chemin) : compatible GitHub Pages, aucun 404 au rafraîchissement,
 * et fonctionne hors ligne puisque seule index.html est servie.
 */
export type Route = '/' | '/reunion' | '/live' | '/idees' | '/historique' | '/parametres' | '/citation' | '/icebreaker' | '/mood' | '/surprise' | '/roles';
const ROUTES: Route[] = ['/', '/reunion', '/live', '/idees', '/historique', '/parametres', '/citation', '/icebreaker', '/mood', '/surprise', '/roles'];

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, '').split('?')[0] || '/';
  return (ROUTES as string[]).includes(path) ? (path as Route) : '/';
}

export function navigate(to: Route) {
  if (parseHash(window.location.hash) !== to) window.location.hash = to;
}

export function useRoute(): [Route, (to: Route) => void] {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return [route, useCallback((to: Route) => navigate(to), [])];
}
