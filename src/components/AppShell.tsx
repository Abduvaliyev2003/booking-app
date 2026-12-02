import { CalendarDays, ChevronRight, LayoutDashboard, Sparkles } from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';
import type { Business } from '../api/types';
import { useI18n } from '../i18n';
import { initials } from '../utils/format';

export function AppShell({ business, isAdmin = false }: { business: Business; isAdmin?: boolean }) {
  const { t } = useI18n();
  return (
    <div className="app-frame">
      <header className="topbar">
        <Link to="/" className="brand-mark" aria-label={business.name}>
          <span className="brand-icon"><Sparkles size={18} strokeWidth={2.2} /></span>
          <span className="brand-name">{business.name}</span>
        </Link>
        <div className="topbar-actions">
          {isAdmin && <Link to="/admin" className="bookings-link" aria-label={t('adminPanel')}><LayoutDashboard size={16} /><span>{t('adminPanel')}</span></Link>}
          <Link to="/bookings" className="bookings-link" aria-label={t('myBookings')}>
            <CalendarDays size={17} />
            <span>{t('myBookings')}</span>
            <ChevronRight size={15} className="bookings-chevron" />
          </Link>
        </div>
      </header>
      <main className="page-content"><Outlet /></main>
    </div>
  );
}

export function Avatar({ name, image, className = '' }: { name: string; image?: string | null; className?: string }) {
  return image
    ? <img className={`avatar ${className}`} src={image} alt="" />
    : <span className={`avatar avatar-fallback ${className}`}>{initials(name)}</span>;
}
