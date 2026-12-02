import { AlertCircle, CalendarX2, LoaderCircle, RefreshCw } from 'lucide-react';
import { useI18n, type LocaleKey } from '../i18n';
import { ApiError } from '../api/client';

export function SkeletonList({ count = 3 }: { count?: number }) {
  return <div className="skeleton-stack" aria-hidden="true">
    {Array.from({ length: count }, (_, index) => <div className="skeleton-card" key={index}><span /><div><i /><i /></div></div>)}
  </div>;
}

export function LoadingScreen() {
  const { t } = useI18n();
  return <div className="center-state"><LoaderCircle className="h-7 w-7 animate-spin text-brand" /><span>{t('loading')}</span></div>;
}

export function EmptyState({ title, detail }: { title: string; detail?: string }) {
  return <div className="empty-state">
    <span className="empty-icon"><CalendarX2 size={24} /></span>
    <h2>{title}</h2>
    {detail && <p>{detail}</p>}
  </div>;
}

export function errorKey(error: unknown): LocaleKey {
  if (!(error instanceof ApiError)) return 'errorGeneric';
  const keys: Record<string, LocaleKey> = {
    unauthorized: 'unauthorized', business_blocked: 'businessBlocked', limit_reached: 'limitReached',
    slot_taken: 'slotTaken', network_error: 'networkError', cancel_too_late: 'cannotCancel',
  };
  return keys[error.code] ?? 'errorGeneric';
}

export function ErrorState({ error, onRetry }: { error?: unknown; onRetry: () => void }) {
  const { t } = useI18n();
  return <div className="error-state">
    <span className="error-icon"><AlertCircle size={22} /></span>
    <h2>{t(errorKey(error))}</h2>
    <button className="secondary-button retry-button" onClick={onRetry}><RefreshCw size={15} />{t('retry')}</button>
  </div>;
}
