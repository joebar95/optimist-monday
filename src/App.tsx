import { useRoute } from './hooks/useRoute';
import { useStore } from './hooks/useStore';
import { useTheme } from './hooks/useTheme';
import { OfflineBadge, UpdateBanner } from './components/StatusBanners';
import { TabBar } from './components/TabBar';
import { HomePage } from './pages/HomePage';
import { MeetingPage } from './pages/MeetingPage';
import { LiveMeeting } from './pages/LiveMeeting';
import { IdeasPage } from './pages/IdeasPage';
import { HistoryPage } from './pages/HistoryPage';
import { SettingsPage } from './pages/SettingsPage';
import { IcebreakerPage, MoodPage, QuotePage, RolesPage, SurprisePage } from './pages/FeaturePages';

export function App() {
  const [route] = useRoute();
  const { settings, liveMeeting } = useStore();
  useTheme(settings.theme);
  const page = (() => {
    switch (route) {
      case '/reunion': return <MeetingPage />;
      case '/live': return <LiveMeeting />;
      case '/idees': return <IdeasPage />;
      case '/historique': return <HistoryPage />;
      case '/parametres': return <SettingsPage />;
      case '/citation': return <QuotePage />;
      case '/icebreaker': return <IcebreakerPage />;
      case '/mood': return <MoodPage />;
      case '/surprise': return <SurprisePage />;
      case '/roles': return <RolesPage />;
      default: return <HomePage />;
    }
  })();
  return (
    <div className="min-h-[100dvh] bg-[#F3F5FB] text-night antialiased dark:bg-night-900 dark:text-white">
      {page}
      {route !== '/live' && <TabBar route={route} />}
      <OfflineBadge />
      {/* Jamais de proposition de mise à jour pendant une réunion en cours */}
      <UpdateBanner suppressed={!!liveMeeting || route === '/live'} />
    </div>
  );
}
