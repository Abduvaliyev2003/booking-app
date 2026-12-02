import { ArrowUpRight, CreditCard, Crown, RefreshCw } from 'lucide-react';
import { useAdminBilling } from '../../api/hooks';
import { useI18n } from '../../i18n';
import { openBillingChat } from '../../telegram/webapp';
import { formatFullDateTime } from '../../utils/date';
import { AdminError, AdminLoading, AdminTitle, formatMoney } from './shared';

export function AdminBillingPage({ slug }: { slug: string }) {
  const { t, language } = useI18n();
  const query = useAdminBilling(slug);
  if (query.isPending) return <AdminLoading />;
  if (query.isError) return <AdminError error={query.error} onRetry={() => void query.refetch()} />;
  const billing = query.data;
  const metrics = [
    ['bookings', t('adminBookingsCount')], ['staff', t('adminStaff')], ['broadcasts', t('adminBroadcasts')],
  ] as const;
  return <>
    <AdminTitle title={t('adminBilling')} subtitle={t('adminBillingSubtitle')} action={<button className="icon-button" aria-label={t('refresh')} onClick={() => void query.refetch()}><RefreshCw size={16} /></button>} />
    <section className="admin-plan-card"><div className="admin-plan-top"><span className="admin-plan-icon"><Crown size={19} /></span><span className="admin-plan-label">{t('adminCurrentPlan')}</span></div>
      <h2>{billing.plan.name}</h2><p>{billing.ends_at ? `${t('adminPlanEnds')} · ${formatFullDateTime(billing.ends_at, language)}` : t('adminNoExpiry')}</p>
    </section>
    <section className="admin-report-card admin-limits-card"><h2>{t('adminUsageLimits')}</h2>{metrics.map(([key, label]) => {
      const used = billing.usage[key]; const limit = billing.limits[key]; const percent = limit ? Math.min(100, (used / limit) * 100) : 0;
      return <div className="admin-limit-row" key={key}><div><span>{label}</span><strong>{used} / {limit ?? '∞'}</strong></div><div className="admin-progress"><span style={{ width: limit ? `${percent}%` : '0%' }} /></div></div>;
    })}</section>
    <div className="admin-billing-note"><CreditCard size={17} /><p>{t('adminBillingBotNote')}</p></div>
    <button className="primary-button admin-upgrade-button" onClick={openBillingChat}>{t('upgradePlan')}<ArrowUpRight size={17} /></button>
  </>;
}
