import { useStore } from '../hooks/useStore';
import { IcebreakerPanel } from '../components/IcebreakerPanel';
import { MoodMeter } from '../components/MoodMeter';
import { QuotePanel } from '../components/QuotePanel';
import { RoleBoard } from '../components/RoleBoard';
import { Screen } from '../components/Screen';
import { SurprisePanel } from '../components/SurprisePanel';
import { formatLongDate } from '../utils/date';

function useMeetingSubtitle() {
  const { currentMeeting } = useStore();
  return currentMeeting ? <span className="">Pour le {formatLongDate(currentMeeting.id)}</span> : null;
}

export function QuotePage() {
  const m = useStore().currentMeeting; const sub = useMeetingSubtitle();
  return m ? <Screen title="Citation" subtitle={sub} back="/"><QuotePanel meeting={m} /></Screen> : null;
}
export function IcebreakerPage() {
  const m = useStore().currentMeeting; const sub = useMeetingSubtitle();
  return m ? <Screen title="Icebreaker" subtitle={sub} back="/"><IcebreakerPanel meeting={m} /></Screen> : null;
}
export function MoodPage() {
  const m = useStore().currentMeeting; const sub = useMeetingSubtitle();
  return m ? <Screen title="Mood Meter" subtitle={sub} back="/"><MoodMeter meeting={m} /></Screen> : null;
}
export function SurprisePage() {
  const m = useStore().currentMeeting; const sub = useMeetingSubtitle();
  return m ? <Screen title="Question surprise" subtitle={sub} back="/"><SurprisePanel meeting={m} /></Screen> : null;
}
export function RolesPage() {
  const m = useStore().currentMeeting; const sub = useMeetingSubtitle();
  return m ? <Screen title="Rôles" subtitle={sub} back="/"><RoleBoard meeting={m} /></Screen> : null;
}
