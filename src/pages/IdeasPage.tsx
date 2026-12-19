import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { IDEA_CATEGORIES, IDEA_STATUSES, type Idea, type IdeaCategory, type IdeaStatus } from '../models/types';
import { useStore } from '../hooks/useStore';
import { filterIdeas } from '../services/ideas';
import { IdeaCard, IdeaEditor } from '../components/IdeaEditor';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { EmptyState, IconButton, cx, Button } from '../components/ui';

export function IdeasPage() {
  const { ideas } = useStore();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<IdeaCategory | 'Toutes'>('Toutes');
  const [status, setStatus] = useState<IdeaStatus | 'Tous'>('Tous');
  const [editing, setEditing] = useState<Idea | null>(null);
  const [open, setOpen] = useState(false);
  const list = useMemo(() => filterIdeas(ideas, { search, category, status }), [ideas, search, category, status]);
  const openNew = () => { setEditing(null); setOpen(true); };

  return (
    <Screen title="Idées" subtitle={`${ideas.length} idée(s) au parking`} actions={<IconButton icon="plus" label="Nouvelle idée" active onClick={openNew} />}>
      <div className="relative">
        <Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-night/40 dark:text-white/40" />
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher une idée" aria-label="Rechercher une idée"
          className="w-full rounded-2xl bg-night/5 py-3 pl-10 pr-4 text-[16px] outline-none focus:ring-2 focus:ring-electric dark:bg-white/10" />
      </div>
      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Filtrer par catégorie">
        {(['Toutes', ...IDEA_CATEGORIES] as const).map((c) => (
          <button type="button" key={c} aria-pressed={category === c} onClick={() => setCategory(c)}
            className={cx('shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold', category === c ? 'bg-night text-white dark:bg-white dark:text-night' : 'bg-white text-night/65 ring-1 ring-black/5 dark:bg-night-700 dark:text-white/65 dark:ring-white/10')}>{c}</button>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <label className="text-sm text-night/55 dark:text-white/55" htmlFor="status-filter">Statut</label>
        <select id="status-filter" value={status} onChange={(e) => setStatus(e.target.value as IdeaStatus | 'Tous')} className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold ring-1 ring-black/5 dark:bg-night-700 dark:ring-white/10">
          {(['Tous', ...IDEA_STATUSES] as const).map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <span className="ml-auto text-sm text-night/45 dark:text-white/45">{list.length} résultat(s)</span>
      </div>
      <div className="mt-4 space-y-3">
        {list.length === 0 ? (
          <EmptyState icon="bulb" title={ideas.length ? 'Aucun résultat' : 'Le parking est vide'} text={ideas.length ? 'Modifiez la recherche ou les filtres.' : 'Notez ici, en quelques secondes, les idées qui émergent pendant la réunion.'}
            action={!ideas.length ? <Button variant="primary" icon="plus" onClick={openNew}>Ajouter une idée</Button> : undefined} />
        ) : list.map((i) => (
          <motion.div key={i.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <IdeaCard idea={i} onOpen={() => { setEditing(i); setOpen(true); }} />
          </motion.div>
        ))}
      </div>
      <button type="button" onClick={openNew} aria-label="Ajout rapide d’une idée"
        className="fixed bottom-[calc(env(safe-area-inset-bottom)+78px)] right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-electric to-violet text-white shadow-glow active:scale-95">
        <Icon name="plus" size={28} />
      </button>
      <IdeaEditor open={open} onClose={() => setOpen(false)} idea={editing} />
    </Screen>
  );
}
