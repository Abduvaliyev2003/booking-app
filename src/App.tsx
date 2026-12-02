import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useEffect } from 'react';
import { AppShell } from './components/AppShell';
import { LoadingScreen, ErrorState } from './components/States';
import { ToastProvider } from './components/Toast';
import { useBusiness, useMe } from './api/hooks';
import { BookingProvider } from './store/booking';
import { I18nProvider, useI18n } from './i18n';
import { getStartParam, applyTelegramTheme, telegram } from './telegram/webapp';
import { useTelegramBackButton } from './telegram/backButton';
import { ServicesPage } from './pages/Services';
import { StaffPage } from './pages/Staff';
import { DatePage } from './pages/Date';
import { TimePage } from './pages/Time';
import { ConfirmPage } from './pages/Confirm';
import { SuccessPage } from './pages/Success';
import { MyBookingsPage } from './pages/MyBookings';
import { ApiError } from './api/client';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 20_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => error instanceof ApiError ? error.status === 0 && failureCount < 1 : failureCount < 1,
    },
    mutations: { retry: 0 },
  },
});

export function App() {
  return <QueryClientProvider client={queryClient}>
    <I18nProvider><ToastProvider><BookingProvider><BrowserRouter><MiniApp /></BrowserRouter></BookingProvider></ToastProvider></I18nProvider>
  </QueryClientProvider>;
}

function MiniApp() {
  const { t, setLanguage } = useI18n();
  const slug = getStartParam();
  const business = useBusiness(slug ?? '');
  const profile = useMe(slug ?? '');
  useTelegramBackButton();

  useEffect(() => {
    applyTelegramTheme();
    const webApp = telegram();
    if (!webApp) return;
    webApp.onEvent('themeChanged', applyTelegramTheme);
    return () => webApp.offEvent('themeChanged', applyTelegramTheme);
  }, []);
  useEffect(() => {
    if (profile.data?.language === 'uz' || profile.data?.language === 'ru') setLanguage(profile.data.language);
  }, [profile.data?.language, setLanguage]);

  if (!slug) return <div className="entry-screen"><span className="entry-symbol">✦</span><h1>{t('startRequiredTitle')}</h1><p>{t('startRequiredBody')}</p></div>;
  if (business.isPending) return <LoadingScreen />;
  if (business.isError) return <div className="app-frame"><ErrorState error={business.error} onRetry={() => void business.refetch()} /></div>;

  return <Routes>
    <Route element={<AppShell business={business.data} />}>
      <Route index element={<ServicesPage slug={slug} />} />
      <Route path="staff" element={<StaffPage slug={slug} />} />
      <Route path="date" element={<DatePage slug={slug} />} />
      <Route path="time" element={<TimePage slug={slug} />} />
      <Route path="confirm" element={<ConfirmPage slug={slug} />} />
      <Route path="success" element={<SuccessPage />} />
      <Route path="bookings" element={<MyBookingsPage slug={slug} />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Route>
  </Routes>;
}
