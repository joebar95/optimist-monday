import { AnimatePresence, motion } from 'motion/react';
import { QUOTE_BY_ID } from '../data/quotes';
import type { Meeting } from '../models/types';
import { useStore } from '../hooks/useStore';
import { useShake } from '../hooks/useShake';
import { currentQuoteId } from '../services/meetings';
import { copyText, haptic, shareText } from '../utils/share';
import { useToast } from './Toast';
import { Button, IconButton, Pill } from './ui';
import { Icon } from './Icon';

export function quoteToText(id: string) {
  const q = QUOTE_BY_ID.get(id);
  if (!q) return '';
  return `« ${q.text} »${q.author ? ` — ${q.author}` : ''}`;
}

export function QuotePanel({ meeting, hero = false }: { meeting: Meeting; hero?: boolean }) {
  const { favorites, settings, actions } = useStore();
  const toast = useToast();
  const id = currentQuoteId(meeting);
  const q = QUOTE_BY_ID.get(id);
  const fav = favorites.quotes.includes(id);
  useShake(() => { actions.quoteShuffle(); haptic(settings.haptics); }, settings.shakeEnabled);
  if (!q) return null;
  return (
    <div>
      <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-night via-night-600 to-violet-600 p-6 text-white shadow-glow">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-electric/40 blur-3xl" aria-hidden="true" />
        <div className="relative flex items-center justify-between">
          <Pill className="bg-white/15 text-white">{q.theme}</Pill>
          <span className="text-xs text-white/60">{meeting.quoteIndex + 1} / {meeting.quoteTrail.length}</span>
        </div>
        <AnimatePresence mode="wait">
          <motion.blockquote key={q.id} className="relative mt-5" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.28 }}>
            <Icon name="quote" size={34} className="mb-2 text-white/40" />
            <p className={`${hero ? 'text-[28px]' : 'text-[23px]'} font-semibold leading-snug tracking-tight`}>{q.text}</p>
            <footer className="mt-4 text-sm text-white/70">{q.author ? <>— {q.author}{q.source ? <span className="italic">, {q.source}</span> : null}</> : 'Collection OptiMIST'}</footer>
          </motion.blockquote>
        </AnimatePresence>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <IconButton icon="left" label="Citation précédente" onClick={actions.quotePrev} disabled={meeting.quoteIndex === 0} />
        <IconButton icon="heart" label={fav ? 'Retirer des favoris' : 'Ajouter aux favoris'} active={fav} filled={fav} onClick={() => actions.toggleFavorite('quotes', id)} />
        <IconButton icon="copy" label="Copier" onClick={async () => toast((await copyText(quoteToText(id))) ? 'Citation copiée' : 'Copie impossible', 'success')} />
        <IconButton icon="share" label="Partager" onClick={async () => { const r = await shareText(quoteToText(id)); if (r === 'copied') toast('Copiée dans le presse-papiers', 'success'); }} />
        <IconButton icon="shuffle" label="Mélanger" onClick={() => { actions.quoteShuffle(); haptic(settings.haptics); }} />
        <IconButton icon="right" label="Citation suivante" onClick={actions.quoteNext} />
      </div>
      <div className="mt-4">
        {meeting.quoteValidated ? (
          <div className="flex items-center justify-between rounded-full bg-[#34C759]/12 py-1.5 pl-4 pr-1.5">
            <span className="flex items-center gap-2 text-sm font-semibold text-[#1F8F3E] dark:text-[#6EF2A4]"><Icon name="check" size={18} /> Citation retenue pour ce lundi</span>
            <Button size="sm" onClick={() => actions.validateQuote(false)}>Annuler</Button>
          </div>
        ) : (
          <Button className="w-full" variant="success" icon="check" onClick={() => actions.validateQuote(true)}>Valider cette citation</Button>
        )}
      </div>
    </div>
  );
}
