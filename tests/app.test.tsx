import { describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { App } from '../src/App';
import { StoreProvider } from '../src/hooks/useStore';
import { ToastProvider } from '../src/components/Toast';

let n = 0;
function mount() {
  window.location.hash = '#/';
  return render(<ToastProvider><StoreProvider dbName={`ui-${++n}-${Date.now()}`}><App /></StoreProvider></ToastProvider>);
}
const go = async (hash: string) => { await act(async () => { window.location.hash = hash; window.dispatchEvent(new HashChangeEvent('hashchange')); }); };

/** Vérifie qu'aucun bouton visible n'est « inactif » : chacun a un gestionnaire ou soumet un formulaire. */
function assertNoDeadButtons(container: HTMLElement) {
  const dead: string[] = [];
  container.querySelectorAll('button').forEach((b) => {
    const key = Object.keys(b).find((k) => k.startsWith('__reactProps'));
    const props = key ? (b as unknown as Record<string, Record<string, unknown>>)[key] : {};
    const ok = typeof props.onClick === 'function' || b.type === 'submit' || b.closest('label');
    if (!ok) dead.push(b.getAttribute('aria-label') || b.textContent || '?');
  });
  expect(dead).toEqual([]);
}

describe('Interface et navigation mobile', () => {
  it("affiche le tableau de bord avec toutes les informations clés", async () => {
    mount();
    expect(await screen.findByRole('heading', { name: 'OptiMIST Monday' })).toBeTruthy();
    expect(screen.getByText('Make Mondays Matter.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /DÉMARRER LA RÉUNION/ })).toBeTruthy();
    expect(screen.getByRole('timer')).toBeTruthy();
    expect(screen.getByText('Citation du jour')).toBeTruthy();
    expect(screen.getByText('Icebreaker proposé')).toBeTruthy();
    for (const r of ['Scribe', 'Pousse-décision', 'Timekeeper', 'Coach']) expect(screen.getAllByText(new RegExp(r)).length).toBeGreaterThan(0);
    expect(screen.getByRole('navigation', { name: 'Navigation principale' })).toBeTruthy();
  });

  it('navigue entre les cinq sections et les écrans rapides, sans bouton inactif', async () => {
    const { container } = mount();
    await screen.findByRole('heading', { name: 'OptiMIST Monday' });
    assertNoDeadButtons(container);
    const nav = screen.getByRole('navigation', { name: 'Navigation principale' });
    for (const [tab, title] of [['Réunion', 'Réunion'], ['Idées', 'Idées'], ['Historique', 'Historique'], ['Paramètres', 'Paramètres'], ['Accueil', 'OptiMIST Monday']]) {
      await act(async () => { fireEvent.click(within(nav).getByRole('button', { name: tab })); });
      expect(await screen.findByRole('heading', { level: 1, name: title })).toBeTruthy();
      assertNoDeadButtons(container);
    }
    for (const [hash, title] of [['#/citation', 'Citation'], ['#/icebreaker', 'Icebreaker'], ['#/mood', 'Mood Meter'], ['#/surprise', 'Question surprise'], ['#/roles', 'Rôles']]) {
      await go(hash);
      expect(await screen.findByRole('heading', { level: 1, name: title })).toBeTruthy();
      assertNoDeadButtons(container);
    }
    await go('#/inconnu');
    expect(await screen.findByRole('heading', { name: 'OptiMIST Monday' })).toBeTruthy();
  });

  it('parking des idées : ajout rapide, recherche et changement de statut', async () => {
    mount();
    await screen.findByRole('heading', { name: 'OptiMIST Monday' });
    await go('#/idees');
    await screen.findByText('Le parking est vide');
    fireEvent.click(screen.getByRole('button', { name: 'Ajout rapide d’une idée' }));
    const input = await screen.findByPlaceholderText(/Automatiser le suivi/);
    fireEvent.change(input, { target: { value: 'Tableau de bord des demandes' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter' }));
    expect(await screen.findByText('Tableau de bord des demandes')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Changer le statut'), { target: { value: 'En cours' } });
    await waitFor(() => expect(screen.getByText(/En cours ▾/)).toBeTruthy());
    fireEvent.change(screen.getByLabelText('Rechercher une idée'), { target: { value: 'xyz' } });
    expect(await screen.findByText('Aucun résultat')).toBeTruthy();
  });

  it('mode réunion : parcours complet des 6 étapes, données conservées et clôture enregistrée', async () => {
    const { container } = mount();
    await screen.findByRole('heading', { name: 'OptiMIST Monday' });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /DÉMARRER LA RÉUNION/ })); });
    expect(await screen.findByRole('heading', { name: '1. Citation' })).toBeTruthy();
    assertNoDeadButtons(container);
    fireEvent.click(screen.getByRole('button', { name: /Valider et continuer/ }));
    expect(await screen.findByRole('heading', { name: '2. Mood Meter' })).toBeTruthy();
    for (const lvl of [4, 5, 3]) fireEvent.click(screen.getByRole('button', { name: new RegExp(`Ajouter une réponse ${lvl}`) }));
    expect(await screen.findByText('3 réponses')).toBeTruthy();
    // Quitter puis revenir : les données ne sont pas perdues
    fireEvent.click(screen.getByRole('button', { name: /Quitter le mode réunion/ }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Réunion' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /REPRENDRE LE MODE RÉUNION/ }));
    expect(await screen.findByRole('heading', { name: '2. Mood Meter' })).toBeTruthy();
    expect(screen.getByText('3 réponses')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Suivant/ }));
    expect(await screen.findByRole('heading', { name: '3. Icebreaker' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Enregistrer comme réalisé/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Suivant/ }));
    expect(await screen.findByRole('heading', { name: '4. Rôles' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Valider et continuer/ }));
    expect(await screen.findByRole('heading', { name: '5. Réunion' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Suivant/ }));
    expect(await screen.findByRole('heading', { name: '6. Clôture' })).toBeTruthy();
    expect(screen.getByText('4.0 / 5')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'CLÔTURER LA RÉUNION' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Clôturer la réunion ?' });
    await act(async () => { fireEvent.click(within(dialog).getByRole('button', { name: 'Clôturer' })); });
    expect(await screen.findByRole('heading', { level: 1, name: 'Historique' })).toBeTruthy();
    expect(await screen.findByText('1 réunion(s) clôturée(s)')).toBeTruthy();
  });

  it('paramètres : ajout, désactivation et suppression d’un membre avec confirmation', async () => {
    mount();
    await screen.findByRole('heading', { name: 'OptiMIST Monday' });
    await go('#/parametres');
    fireEvent.change(await screen.findByLabelText('Nom du nouveau membre'), { target: { value: 'Camille' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter le membre' }));
    expect(await screen.findByRole('button', { name: 'Modifier Camille' })).toBeTruthy();
    fireEvent.click(screen.getByRole('switch', { name: 'Désactiver Camille' }));
    expect(await screen.findByRole('switch', { name: 'Activer Camille' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Modifier Camille' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Supprimer' }));
    const dialog = await screen.findByRole('alertdialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Supprimer' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Modifier Camille' })).toBeNull());
    expect(screen.getByText(/historique est conservé/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /SAUVEGARDER MES DONNÉES/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /RESTAURER UNE SAUVEGARDE/ })).toBeTruthy();
  });
});
