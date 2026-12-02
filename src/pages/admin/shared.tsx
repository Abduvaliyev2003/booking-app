import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useEffect, type ReactNode } from 'react';
import { ApiError } from '../../api/client';
import { useI18n } from '../../i18n';
import type { LocaleKey } from '../../i18n';
import { PageHeading } from '../../components/PageHeading';
import { SkeletonList } from '../../components/States';

export function AdminTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return <div className="admin-title-row"><PageHeading title={title} subtitle={subtitle} />{action}</div>;
}

export function AdminLoading() { return <><div className="admin-skeleton-title" /><SkeletonList count={3} /></>; }

export function AdminError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  useEffect(() => {
    if (error instanceof ApiError && error.code === 'forbidden') navigate('/', { replace: true });
  }, [error, navigate]);
  if (error instanceof ApiError && error.code === 'forbidden') return <div className="admin-error-card"><AlertTriangle size={22} /><h2>{t('adminForbidden')}</h2><Link className="secondary-button" to="/">{t('customerView')}</Link></div>;
  if (error instanceof ApiError && error.code === 'limit_reached') return <div className="admin-limit-card"><AlertTriangle size={20} /><div><strong>{t('adminLimitReached')}</strong><Link to="/admin/billing">{t('upgradePlan')}</Link></div></div>;
  return <div className="admin-error-card"><AlertTriangle size={22} /><h2>{t('errorGeneric')}</h2><button className="secondary-button" onClick={onRetry}><RefreshCw size={15} />{t('retry')}</button></div>;
}

export function AdminEmpty({ children }: { children: ReactNode }) {
  return <div className="admin-empty"><span>✦</span><p>{children}</p></div>;
}

export function StatusPill({ status }: { status: string }) {
  const { t } = useI18n();
  const key = `status_${status}` as LocaleKey;
  return <span className={`status-pill status-${status}`}>{t(key)}</span>;
}

export function formatMoney(value: string | number, language: string): string {
  const numeric = typeof value === 'number' ? value : Number(value);
  return new Intl.NumberFormat(language === 'ru' ? 'ru-RU' : 'uz-UZ', { maximumFractionDigits: 0 }).format(numeric);
}

export function formatAdminDate(value: string, language: string): string {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, day)));
}
