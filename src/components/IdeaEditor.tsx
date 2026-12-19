import { useEffect, useRef, useState, type FormEvent } from 'react';
import { IDEA_CATEGORIES, IDEA_STATUSES, type Idea, type IdeaCategory, type IdeaStatus } from '../models/types';
import { useStore } from '../hooks/useStore';
import { Sheet, Confirm } from './Sheet';
import { useToast } from './Toast';
import { Button, cx } from './ui';

export const CATEGORY_COLORS: Record<IdeaCategory, string> = {
  Innovation: '#7856FF', 'Digital & Data': '#3478F6', Lean: '#0EA5A4', Process: '#F2994A', Organisation: '#E0559A', Autre: '#8E9AB8',
};
export const STATUS_STYLES: Record<IdeaStatus, string> = {
  Nouvelle: 'bg-electric/12 text-electric dark:text-electric-400',
  'À approfondir': 'bg-[#F7C948]/20 text-[#9A7400] dark:text-[#F7C948]',
  'En cours': 'bg-violet/12 text-violet dark:text-violet-400',
  'Réalisée': 'bg-[#34C759]/15 text-[#1F8F3E] dark:text-[#6EF2A4]',
  'Abandonnée': 'bg-night/8 text-night/50 dark:bg-white/10 dark:text-white/50',
};

function Chips<T extends string>({ value, options, onChange, label }: { value: T; options: readonly T[]; onChange: (v: T) => void; label: string }) {
  return (
    <fieldset>
      <legend className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-night/50 dark:text-white/50">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button type="button" key={o} aria-pressed={value === o} onClick={() => onChange(o)}
            className={cx('rounded-full px-3 py-1.5 text-sm font-semibold ring-1 transition', value === o ? 'bg-night text-white ring-night dark:bg-white dark:text-night dark:ring-white' : 'bg-white text-night/70 ring-black/10 dark:bg-night-700 dark:text-white/70 dark:ring-white/10')}>
            {o}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Ajout rapide (titre seul suffit) ou modification complète d'une idée. */
export function IdeaEditor({ open, onClose, idea }: { open: boolean; onClose: () => void; idea?: Idea | null }) {
  const { actions } = useStore();
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<IdeaCategory>('Innovation');
  const [status, setStatus] = useState<IdeaStatus>('Nouvelle');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setTitle(idea?.title ?? ''); setDescription(idea?.description ?? '');
    setCategory(idea?.category ?? 'Innovation'); setStatus(idea?.status ?? 'Nouvelle');
    setTimeout(() => input.current?.focus(), 250);
  }, [open, idea]);

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!title.trim()) { toast('Le titre est obligatoire', 'error'); return; }
    if (idea) { actions.updateIdea(idea.id, { title, description, category, status }); toast('Idée mise à jour', 'success'); }
    else { actions.addIdea({ title, description, category, status }); toast('Idée ajoutée au parking', 'success'); }
    onClose();
  };

  return (
    <>
      <Sheet open={open} onClose={onClose} title={idea ? 'Modifier l’idée' : 'Nouvelle idée'}
        footer={<div className="flex gap-2">{idea && <Button variant="danger" icon="trash" onClick={() => setConfirmDelete(true)} aria-label="Supprimer l’idée" />}<Button className="flex-1" variant="primary" icon="check" onClick={() => submit()}>{idea ? 'Enregistrer' : 'Ajouter'}</Button></div>}>
        <form onSubmit={submit} className="space-y-5">
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-semibold uppercase tracking-wide text-night/50 dark:text-white/50">Titre</span>
            <input ref={input} value={title} onChange={(e) => setTitle(e.target.value)} enterKeyHint="done" maxLength={120} placeholder="Ex. Automatiser le suivi des demandes"
              className="w-full rounded-2xl bg-white px-4 py-3.5 text-[17px] outline-none ring-1 ring-black/10 focus:ring-2 focus:ring-electric dark:bg-night-700 dark:ring-white/10" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-semibold uppercase tracking-wide text-night/50 dark:text-white/50">Description (facultatif)</span>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={1000}
              className="w-full resize-none rounded-2xl bg-white px-4 py-3 text-[16px] outline-none ring-1 ring-black/10 focus:ring-2 focus:ring-electric dark:bg-night-700 dark:ring-white/10" />
          </label>
          <Chips label="Catégorie" value={category} options={IDEA_CATEGORIES} onChange={setCategory} />
          <Chips label="Statut" value={status} options={IDEA_STATUSES} onChange={setStatus} />
          {idea && (
            <div>
              <p className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-night/50 dark:text-white/50">Historique</p>
              <ol className="space-y-1.5 border-l-2 border-violet/30 pl-4">
                {idea.history.map((h, i) => (
                  <li key={i} className="text-sm"><span className="font-semibold">{h.status}</span> <span className="text-night/50 dark:text-white/50">· {new Date(h.at).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}</span></li>
                ))}
              </ol>
            </div>
          )}
          <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
        </form>
      </Sheet>
      <Confirm open={confirmDelete} title="Supprimer cette idée ?" message="Cette action est définitive." confirmLabel="Supprimer" danger
        onCancel={() => setConfirmDelete(false)} onConfirm={() => { if (idea) actions.deleteIdea(idea.id); setConfirmDelete(false); onClose(); toast('Idée supprimée'); }} />
    </>
  );
}

export function IdeaCard({ idea, onOpen }: { idea: Idea; onOpen: () => void }) {
  const { actions } = useStore();
  return (
    <article className="relative overflow-hidden rounded-[24px] bg-white shadow-card ring-1 ring-black/5 dark:bg-night-700/80 dark:ring-white/5">
      <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: CATEGORY_COLORS[idea.category] }} aria-hidden="true" />
      <button type="button" onClick={onOpen} className="block w-full p-4 pl-5 text-left" aria-label={`Ouvrir l’idée ${idea.title}`}>
        <div className="flex items-center gap-2 text-xs">
          <span className="font-semibold" style={{ color: CATEGORY_COLORS[idea.category] }}>{idea.category}</span>
          <span className="text-night/40 dark:text-white/40">· {new Date(idea.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
        </div>
        <h3 className="mt-1 text-[17px] font-semibold leading-snug">{idea.title}</h3>
        {idea.description && <p className="mt-1 line-clamp-2 text-sm text-night/60 dark:text-white/60">{idea.description}</p>}
      </button>
      <div className="flex items-center justify-between px-4 pb-3 pl-5">
        <label className={cx('relative rounded-full px-3 py-1 text-xs font-semibold', STATUS_STYLES[idea.status])}>
          <span>{idea.status} ▾</span>
          <select aria-label="Changer le statut" value={idea.status} onChange={(e) => actions.setIdeaStatus(idea.id, e.target.value as IdeaStatus)} className="absolute inset-0 cursor-pointer opacity-0">
            {IDEA_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        {idea.history.length > 1 && <span className="text-xs text-night/40 dark:text-white/40">{idea.history.length - 1} changement(s)</span>}
      </div>
    </article>
  );
}
