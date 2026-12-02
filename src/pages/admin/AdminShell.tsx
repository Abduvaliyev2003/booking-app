import { BarChart3, CalendarDays, ChevronLeft, ContactRound, LayoutDashboard, Settings2 } from 'lucide-react';
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { useI18n } from '../../i18n';
import { ErrorState, LoadingScreen } from '../../components/States';

export function AdminGuard({ role, pending, error }: { role?: string; pending: boolean; error: unknown }) {
  if (pending) return <LoadingScreen />;
  if (role !== 'owner' && role !== 'admin') {
    if (error instanceof ApiError && error.code !== 'forbidden' && error.status !== 0) {
      return <div className="app-frame"><ErrorState error={error} onRetry={() => window.location.reload()} /></div>;
    }
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}

export function AdminShell({ businessName }: { businessName: string }) {
  const { t } = useI18n();
  const location = useLocation();
  const tabs = [
    { to: '/admin', label: t('adminToday'), icon: CalendarDays, end: true },
    { to: '/admin/stats', label: t('adminReports'), icon: BarChart3 },
    { to: '/admin/customers', label: t('adminCustomers'), icon: ContactRound },
    { to: '/admin/settings', label: t('adminSettings'), icon: Settings2 },
  ];
  const onSettingsPage = ['/admin/settings', '/admin/services', '/admin/staff', '/admin/schedule', '/admin/billing'].includes(location.pathname);
  return <div className="app-frame admin-frame">
    <header className="topbar">
      <Link to="/admin" className="brand-mark"><span className="brand-icon"><LayoutDashboard size={17} /></span><span className="brand-name">{businessName}</span></Link>
      <Link to="/" className="bookings-link"><ChevronLeft size={15} /><span>{t('customerView')}</span></Link>
    </header>
    {onSettingsPage && <Link to="/admin/settings" className="admin-back-link"><ChevronLeft size={15} />{t('adminSettings')}</Link>}
    <main className="page-content admin-page-content"><Outlet /></main>
    <nav className="admin-tabbar" aria-label={t('adminNavigation')}>
      {tabs.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `admin-tab ${isActive || (end && location.pathname === '/admin') || (to === '/admin/settings' && onSettingsPage) ? 'admin-tab-active' : ''}`}>
        <Icon size={19} strokeWidth={1.9} /><span>{label}</span>
      </NavLink>)}
    </nav>
  </div>;
}
