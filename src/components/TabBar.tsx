import { navigate, type Route } from '../hooks/useRoute';
import { Icon, type IconName } from './Icon';
import { cx } from './ui';

const TABS: { route: Route; label: string; icon: IconName; match: Route[] }[] = [
  { route: '/', label: 'Accueil', icon: 'home', match: ['/', '/citation', '/icebreaker', '/mood', '/surprise', '/roles'] },
  { route: '/reunion', label: 'Réunion', icon: 'play', match: ['/reunion'] },
  { route: '/idees', label: 'Idées', icon: 'bulb', match: ['/idees'] },
  { route: '/historique', label: 'Historique', icon: 'history', match: ['/historique'] },
  { route: '/parametres', label: 'Paramètres', icon: 'gear', match: ['/parametres'] },
];

export function TabBar({ route }: { route: Route }) {
  return (
    <nav aria-label="Navigation principale" className="fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white/80 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl dark:border-white/10 dark:bg-night-900/80">
      <ul className="mx-auto flex max-w-xl">
        {TABS.map((t) => {
          const active = t.match.includes(route);
          return (
            <li key={t.route} className="flex-1">
              <button type="button" onClick={() => navigate(t.route)} aria-current={active ? 'page' : undefined}
                className={cx('flex w-full flex-col items-center gap-0.5 pb-1.5 pt-2 text-[10.5px] font-semibold transition', active ? 'text-violet dark:text-violet-400' : 'text-night/45 dark:text-white/45')}>
                <Icon name={t.icon} size={24} filled={active && t.icon !== 'history' && t.icon !== 'gear'} />
                {t.label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
