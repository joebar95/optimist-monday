import type { ReactNode } from 'react';
import { navigate, type Route } from '../hooks/useRoute';
import { Icon } from './Icon';

/** Page avec grand titre façon iOS, zones de sécurité et espace pour la barre d'onglets. */
export function Screen({ title, subtitle, back, actions, children }: { title: string; subtitle?: ReactNode; back?: Route; actions?: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-xl px-4 pb-[calc(env(safe-area-inset-bottom)+104px)] pt-[calc(env(safe-area-inset-top)+12px)]">
      <header className="mb-4">
        <div className="flex h-11 items-center justify-between">
          {back ? (
            <button type="button" onClick={() => navigate(back)} className="-ml-2 inline-flex items-center gap-0.5 rounded-full px-2 py-1 text-[17px] text-electric dark:text-electric-400" aria-label="Retour">
              <Icon name="left" size={22} /> Retour
            </button>
          ) : <span />}
          <div className="flex items-center gap-2">{actions}</div>
        </div>
        <h1 className="mt-1 text-[34px] font-bold leading-tight tracking-tight">{title}</h1>
        {subtitle && <div className="mt-1 text-[15px] text-night/55 dark:text-white/55">{subtitle}</div>}
      </header>
      {children}
    </main>
  );
}
