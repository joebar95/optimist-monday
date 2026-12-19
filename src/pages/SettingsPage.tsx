import { useEffect, useRef, useState } from 'react';
import { ICEBREAKER_BY_ID } from '../data/icebreakers';
import { QUESTION_BY_ID } from '../data/questions';
import { QUOTE_BY_ID } from '../data/quotes';
import type { Member } from '../models/types';
import { useStore } from '../hooks/useStore';
import { requestShakePermission, shakeSupported } from '../hooks/useShake';
import { backupFileName, parseBackupText, type ValidationResult } from '../services/backup';
import { applyUpdate, checkForUpdate, swActive } from '../services/swRegister';
import { saveFile } from '../utils/share';
import { useUpdateAvailable } from '../components/StatusBanners';
import { Screen } from '../components/Screen';
import { Confirm, Sheet } from '../components/Sheet';
import { useToast } from '../components/Toast';
import { Icon } from '../components/Icon';
import { Button, Card, IconButton, SectionTitle, Segmented, Toggle } from '../components/ui';

function MemberRow({ m, onEdit }: { m: Member; onEdit: () => void }) {
  const { actions } = useStore();
  return (
    <li className="flex items-center gap-3 px-3 py-2">
      <span className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold text-white ${m.active ? 'bg-gradient-to-br from-electric to-violet' : 'bg-night/25 dark:bg-white/20'}`}>{m.name.slice(0, 1).toUpperCase()}</span>
      <button type="button" onClick={onEdit} className="flex-1 text-left" aria-label={`Modifier ${m.name}`}>
        <span className={`block font-medium ${m.active ? '' : 'text-night/40 dark:text-white/40'}`}>{m.name}</span>
        <span className="text-xs text-night/45 dark:text-white/45">{m.active ? 'Actif' : 'Désactivé'}</span>
      </button>
      <button type="button" role="switch" aria-checked={m.active} aria-label={m.active ? `Désactiver ${m.name}` : `Activer ${m.name}`} onClick={() => actions.setMemberActive(m.id, !m.active)}
        className={`relative h-[31px] w-[51px] rounded-full transition ${m.active ? 'bg-[#34C759]' : 'bg-night/15 dark:bg-white/20'}`}>
        <span className={`absolute top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow transition-all ${m.active ? 'left-[22px]' : 'left-[2px]'}`} />
      </button>
    </li>
  );
}

export function SettingsPage() {
  const store = useStore();
  const { members, settings, favorites, liveMeeting, actions } = store;
  const toast = useToast();
  const [newName, setNewName] = useState('');
  const [editing, setEditing] = useState<Member | null>(null);
  const [editName, setEditName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, setPending] = useState<Extract<ValidationResult, { ok: true }> | null>(null);
  const [importErrors, setImportErrors] = useState<string[] | null>(null);
  const [favOpen, setFavOpen] = useState(false);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const updateAvailable = useUpdateAvailable();
  const visible = members.filter((m) => !m.deleted);
  const deletedCount = members.length - visible.length;
  const standalone = typeof window !== 'undefined' && (window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);

  useEffect(() => { navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null)); }, []);

  const addMember = () => { if (!newName.trim()) return; actions.addMember(newName); toast(`${newName.trim()} ajouté(e)`, 'success'); setNewName(''); };

  const exportData = async () => {
    const file = actions.exportBackup();
    const res = await saveFile(JSON.stringify(file, null, 2), backupFileName());
    if (res === 'cancelled') return;
    actions.updateSettings({ lastBackupAt: new Date().toISOString() });
    toast(res === 'shared' ? 'Sauvegarde prête : choisissez « Enregistrer dans Fichiers »' : 'Sauvegarde téléchargée', 'success');
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    const res = parseBackupText(await f.text());
    if (fileInput.current) fileInput.current.value = '';
    if (res.ok) setPending(res); else setImportErrors(res.errors);
  };

  const shakeToggle = async (v: boolean) => {
    if (!v) { actions.updateSettings({ shakeEnabled: false }); return; }
    if (!shakeSupported()) { toast('Capteurs de mouvement indisponibles sur cet appareil', 'error'); return; }
    const ok = await requestShakePermission();
    if (ok) { actions.updateSettings({ shakeEnabled: true }); toast('Shake to Shuffle activé', 'success'); }
    else toast('Autorisation refusée : les boutons « Mélanger » restent disponibles', 'error');
  };

  return (
    <Screen title="Paramètres">
      <SectionTitle action={<span className="text-xs text-night/45 dark:text-white/45">{visible.filter((m) => m.active).length} actif(s)</span>}>Équipe</SectionTitle>
      <Card className="!p-1">
        <ul className="divide-y divide-black/5 dark:divide-white/10">{visible.map((m) => <MemberRow key={m.id} m={m} onEdit={() => { setEditing(m); setEditName(m.name); }} />)}</ul>
        <form className="flex gap-2 border-t border-black/5 p-3 dark:border-white/10" onSubmit={(e) => { e.preventDefault(); addMember(); }}>
          <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Ajouter un membre" aria-label="Nom du nouveau membre" maxLength={40}
            className="flex-1 rounded-full bg-night/5 px-4 py-2.5 text-[16px] outline-none focus:ring-2 focus:ring-electric dark:bg-white/10" />
          <IconButton icon="plus" label="Ajouter le membre" active type="submit" disabled={!newName.trim()} />
        </form>
      </Card>
      {deletedCount > 0 && <p className="mt-2 px-2 text-xs text-night/45 dark:text-white/45">{deletedCount} membre(s) supprimé(s) : leur historique est conservé.</p>}

      <SectionTitle>Apparence et interactions</SectionTitle>
      <Card>
        <Segmented label="Thème" value={settings.theme} onChange={(theme) => actions.updateSettings({ theme })}
          options={[{ value: 'system', label: 'Auto' }, { value: 'light', label: 'Clair' }, { value: 'dark', label: 'Sombre' }]} />
        <div className="mt-3 divide-y divide-black/5 dark:divide-white/10">
          <Toggle label="Shake to Shuffle" description="Secouer l’iPhone pour mélanger (autorisation iOS requise)." checked={settings.shakeEnabled} onChange={shakeToggle} />
          <Toggle label="Retour haptique" description="Vibrations légères sur les appareils compatibles (sans effet sur iPhone : Safari ne le permet pas)." checked={settings.haptics} onChange={(haptics) => actions.updateSettings({ haptics })} />
          <label className="flex items-center justify-between py-2">
            <span className="font-medium">Heure de la réunion</span>
            <input type="time" value={settings.meetingTime} onChange={(e) => e.target.value && actions.updateSettings({ meetingTime: e.target.value })} className="rounded-xl bg-night/5 px-3 py-1.5 font-semibold dark:bg-white/10" aria-label="Heure de la réunion" />
          </label>
        </div>
      </Card>

      <SectionTitle>Mes favoris</SectionTitle>
      <Card onClick={() => setFavOpen(true)} label="Voir mes favoris" className="!p-4">
        <div className="flex items-center gap-3"><Icon name="heart" filled className="text-[#FF2D55]" />
          <span className="flex-1">{favorites.quotes.length} citation(s) · {favorites.icebreakers.length} icebreaker(s) · {favorites.questions.length} question(s)</span><Icon name="right" size={16} className="text-night/30" /></div>
      </Card>

      <SectionTitle>Données</SectionTitle>
      <Card>
        <p className="text-sm text-night/60 dark:text-white/60">Vos données restent sur cet iPhone (stockage local du navigateur). Ce stockage n’est pas une sauvegarde garantie : exportez régulièrement un fichier, par exemple dans iCloud Drive.</p>
        <p className="mt-2 text-xs text-night/45 dark:text-white/45">Dernière sauvegarde : {settings.lastBackupAt ? new Date(settings.lastBackupAt).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }) : 'jamais'} · Stockage persistant : {persisted === null ? 'inconnu' : persisted ? 'accordé' : 'non accordé'}</p>
        <div className="mt-4 flex flex-col gap-2.5">
          <Button variant="primary" size="lg" icon="download" onClick={exportData}>SAUVEGARDER MES DONNÉES</Button>
          <Button size="lg" icon="upload" onClick={() => fileInput.current?.click()}>RESTAURER UNE SAUVEGARDE</Button>
          <input ref={fileInput} type="file" accept="application/json,.json" className="hidden" aria-label="Choisir un fichier de sauvegarde" onChange={(e) => onFile(e.target.files?.[0])} />
        </div>
      </Card>

      <SectionTitle>Application</SectionTitle>
      <Card>
        <dl className="space-y-1.5 text-sm">
          <div className="flex justify-between"><dt className="text-night/55 dark:text-white/55">Version</dt><dd className="font-semibold">{__APP_VERSION__}</dd></div>
          <div className="flex justify-between"><dt className="text-night/55 dark:text-white/55">Mode hors ligne</dt><dd className="font-semibold">{swActive() ? 'Prêt' : 'Disponible après installation'}</dd></div>
          <div className="flex justify-between"><dt className="text-night/55 dark:text-white/55">Ouverte comme app</dt><dd className="font-semibold">{standalone ? 'Oui' : 'Non (Safari)'}</dd></div>
        </dl>
        {updateAvailable ? (
          <div className="mt-4">
            {liveMeeting && <p className="mb-2 text-sm text-[#B35F00] dark:text-[#FFB866]">Une réunion est en cours : la mise à jour rechargera l’application (données conservées). Vous pouvez attendre la clôture.</p>}
            <Button variant="primary" className="w-full" icon="refresh" onClick={applyUpdate}>Mettre à jour</Button>
          </div>
        ) : (
          <Button className="mt-4 w-full" icon="refresh" disabled={checking} onClick={async () => {
            setChecking(true);
            const r = await checkForUpdate();
            setChecking(false);
            toast(r === 'update' ? 'Nouvelle version en cours de téléchargement…' : r === 'uptodate' ? 'Application à jour' : 'Vérification impossible (hors ligne ou mode développement)');
          }}>{checking ? 'Vérification…' : 'Rechercher une mise à jour'}</Button>
        )}
        {!standalone && <p className="mt-3 text-xs text-night/50 dark:text-white/50">Installation : dans Safari, touchez Partager → « Sur l’écran d’accueil » → activez « Ouvrir comme app web » → Ajouter.</p>}
      </Card>
      <p className="mt-6 text-center text-xs text-night/35 dark:text-white/35">OptiMIST Monday · Make Mondays Matter.<br />Aucun compte, aucun serveur : vos données ne quittent pas l’appareil.</p>

      <Sheet open={!!editing} onClose={() => setEditing(null)} title="Modifier le membre"
        footer={<div className="flex gap-2"><Button variant="danger" icon="trash" onClick={() => setConfirmDelete(true)}>Supprimer</Button><Button className="flex-1" variant="primary" disabled={!editName.trim()} onClick={() => { if (editing) actions.renameMember(editing.id, editName); setEditing(null); }}>Enregistrer</Button></div>}>
        <form onSubmit={(e) => { e.preventDefault(); if (editing && editName.trim()) { actions.renameMember(editing.id, editName); setEditing(null); } }}>
          <input value={editName} onChange={(e) => setEditName(e.target.value)} aria-label="Nom" maxLength={40} className="w-full rounded-2xl bg-white px-4 py-3.5 text-[17px] outline-none ring-1 ring-black/10 focus:ring-2 focus:ring-electric dark:bg-night-700 dark:ring-white/10" />
        </form>
        <p className="mt-3 text-sm text-night/55 dark:text-white/55">Désactiver retire temporairement le membre de la rotation. Supprimer le retire des listes, sans effacer son historique.</p>
      </Sheet>
      <Confirm open={confirmDelete} title={`Supprimer ${editing?.name ?? ''} ?`} message="Le membre disparaîtra des listes. Son historique (rôles, réunions) est conservé." confirmLabel="Supprimer" danger
        onCancel={() => setConfirmDelete(false)} onConfirm={() => { if (editing) actions.deleteMember(editing.id); setConfirmDelete(false); setEditing(null); toast('Membre supprimé, historique conservé'); }} />

      <Confirm open={!!pending} title="Remplacer les données ?"
        message={pending && <>Sauvegarde du {pending.summary.exportedAt ? new Date(pending.summary.exportedAt).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }) : 'date inconnue'} : {pending.summary.members} membre(s), {pending.summary.meetings} réunion(s), {pending.summary.ideas} idée(s).<br />Toutes les données actuelles seront remplacées.{pending.warnings.length ? <><br /><em>{pending.warnings.join(' ')}</em></> : null}</>}
        confirmLabel="Remplacer" danger onCancel={() => setPending(null)}
        onConfirm={async () => {
          const p = pending; setPending(null);
          if (!p) return;
          try { await actions.restore(p.data); toast('Sauvegarde restaurée', 'success'); } catch (e) { toast(`Restauration impossible : ${String((e as Error).message)}`, 'error'); }
        }} />
      <Sheet open={!!importErrors} onClose={() => setImportErrors(null)} title="Fichier refusé">
        <p className="mb-3 text-sm">Aucune donnée n’a été modifiée. Problèmes détectés :</p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-[#FF3B30]">{importErrors?.map((e, i) => <li key={i}>{e}</li>)}</ul>
      </Sheet>

      <Sheet open={favOpen} onClose={() => setFavOpen(false)} title="Mes favoris">
        <div className="space-y-5 text-[15px]">
          <div><p className="mb-2 font-semibold">Citations</p>{favorites.quotes.length ? <ul className="space-y-2">{favorites.quotes.map((id) => <li key={id} className="flex items-start justify-between gap-2 rounded-2xl bg-white p-3 dark:bg-night-700"><span>{QUOTE_BY_ID.get(id)?.text}</span><IconButton icon="x" label="Retirer" onClick={() => actions.toggleFavorite('quotes', id)} className="h-8 w-8 shrink-0" /></li>)}</ul> : <p className="text-night/50 dark:text-white/50">Aucune.</p>}</div>
          <div><p className="mb-2 font-semibold">Icebreakers</p>{favorites.icebreakers.length ? <ul className="space-y-2">{favorites.icebreakers.map((id) => <li key={id} className="flex items-start justify-between gap-2 rounded-2xl bg-white p-3 dark:bg-night-700"><span>{ICEBREAKER_BY_ID.get(id)?.title}</span><IconButton icon="x" label="Retirer" onClick={() => actions.toggleFavorite('icebreakers', id)} className="h-8 w-8 shrink-0" /></li>)}</ul> : <p className="text-night/50 dark:text-white/50">Aucun.</p>}</div>
          <div><p className="mb-2 font-semibold">Questions</p>{favorites.questions.length ? <ul className="space-y-2">{favorites.questions.map((id) => <li key={id} className="flex items-start justify-between gap-2 rounded-2xl bg-white p-3 dark:bg-night-700"><span>{QUESTION_BY_ID.get(id)?.text}</span><IconButton icon="x" label="Retirer" onClick={() => actions.toggleFavorite('questions', id)} className="h-8 w-8 shrink-0" /></li>)}</ul> : <p className="text-night/50 dark:text-white/50">Aucune.</p>}</div>
        </div>
      </Sheet>
    </Screen>
  );
}
