import { CalendarRange, RefreshCw, TrendingUp, UsersRound, Wallet } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useAdminStats } from '../../api/hooks';
import { useI18n } from '../../i18n';
import { PageHeading } from '../../components/PageHeading';
import { AdminEmpty, AdminError, AdminLoading, formatMoney } from './shared';

function dayKey(date: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const value = (key: string) => parts.find((part) => part.type === key)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}

function startForPreset(preset: string, today: string): string {
  const [year, month, day] = today.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (preset === '7') date.setUTCDate(date.getUTCDate() - 6);
  else if (preset === '30') date.setUTCDate(date.getUTCDate() - 29);
  else if (preset === 'month') date.setUTCDate(1);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

export function AdminStatsPage({ slug, timezone }: { slug: string; timezone: string }) {
  const { t, language } = useI18n();
  const today = dayKey(new Date(), timezone);
  const [preset, setPreset] = useState('7');
  const [customFrom, setCustomFrom] = useState(startForPreset('7', today));
  const [customTo, setCustomTo] = useState(today);
  const from = preset === 'custom' ? customFrom : startForPreset(preset, today);
  const to = preset === 'custom' ? customTo : today;
  const query = useAdminStats(slug, from, to);
  if (query.isPending) return <AdminLoading />;
  if (query.isError) return <AdminError error={query.error} onRetry={() => void query.refetch()} />;
  const stats = query.data;
  const maxCount = Math.max(1, ...stats.by_day.map((row) => row.count));
  const chartWidth = 320;
  const chartHeight = 142;
  const gap = stats.by_day.length > 40 ? 0.6 : 5;
  const barWidth = stats.by_day.length ? Math.max(0.6, (chartWidth - gap * (stats.by_day.length - 1)) / stats.by_day.length) : 5;
  return <>
    <div className="admin-title-row"><PageHeading title={t('adminReports')} subtitle={t('adminReportsSubtitle')} /><button className="icon-button" aria-label={t('refresh')} onClick={() => void query.refetch()}><RefreshCw size={16} /></button></div>
    <div className="admin-period-switch" role="tablist">{[['7', t('admin7Days')], ['30', t('admin30Days')], ['month', t('adminThisMonth')], ['custom', t('adminCustomPeriod')]].map(([value, label]) => <button key={value} className={preset === value ? 'period-active' : ''} onClick={() => setPreset(value)}>{label}</button>)}</div>
    {preset === 'custom' && <div className="admin-date-range"><label><span>{t('adminFrom')}</span><input type="date" value={customFrom} max={customTo} onChange={(event) => setCustomFrom(event.target.value)} /></label><span>—</span><label><span>{t('adminTo')}</span><input type="date" value={customTo} min={customFrom} max={today} onChange={(event) => setCustomTo(event.target.value)} /></label></div>}
    <div className="admin-stat-cards">
      <StatCard icon={<CalendarRange size={17} />} value={String(stats.bookings_total)} label={t('adminBookingsCount')} />
      <StatCard icon={<Wallet size={17} />} value={formatMoney(stats.revenue, language)} label={t('adminRevenue')} suffix={t('currencySom')} />
      <StatCard icon={<UsersRound size={17} />} value={`${(stats.no_show_rate * 100).toFixed(1)}%`} label={t('adminNoShowRate')} />
    </div>
    <section className="admin-report-card"><div className="admin-report-title"><div><h2>{t('adminByDay')}</h2><p>{t('adminBookingsTrend')}</p></div><TrendingUp size={18} /></div>
      {!stats.by_day.length ? <AdminEmpty>{t('adminNoReportData')}</AdminEmpty> : <div className="admin-chart-wrap"><svg className="admin-chart" viewBox={`0 0 ${chartWidth} ${chartHeight}`} role="img" aria-label={t('adminBookingsTrend')}>
        {[0, 1, 2, 3].map((line) => <line key={line} x1="0" x2={chartWidth} y1={16 + line * 34} y2={16 + line * 34} className="chart-gridline" />)}
        {stats.by_day.map((row, index) => { const height = Math.max(row.count ? 7 : 0, (row.count / maxCount) * 106); const x = index * (barWidth + gap); return <rect key={row.date} x={x} y={chartHeight - 20 - height} width={barWidth} height={height} rx="4" className="chart-bar"><title>{`${row.date}: ${row.count}`}</title></rect>; })}
      </svg><div className="chart-labels">{stats.by_day.map((row, index) => <span key={row.date} className={index % Math.max(1, Math.ceil(stats.by_day.length / 7)) === 0 ? '' : 'chart-label-muted'}>{row.date.slice(5)}</span>)}</div></div>}
    </section>
    <div className="admin-report-columns"><ReportList title={t('adminTopServices')} rows={stats.top_services} language={language} currency={t('currencySom')} empty={t('adminNoReportData')} /><ReportList title={t('adminByStaff')} rows={stats.by_staff} language={language} currency={t('currencySom')} empty={t('adminNoReportData')} /></div>
  </>;
}

function StatCard({ icon, value, label, suffix }: { icon: ReactNode; value: string; label: string; suffix?: string }) {
  return <div className="admin-stat-card"><span className="admin-stat-icon">{icon}</span><strong>{value}<small>{suffix}</small></strong><span>{label}</span></div>;
}

function ReportList({ title, rows, language, currency, empty }: { title: string; rows: Array<{ name: string; count: number; revenue: string | number }>; language: string; currency: string; empty: string }) {
  const { t } = useI18n();
  return <section className="admin-report-card"><h2>{title}</h2>{rows.length ? <div className="admin-rank-list">{rows.slice(0, 5).map((row, index) => <div className="admin-rank-row" key={row.name}><span className="admin-rank-number">{index + 1}</span><div><strong>{row.name}</strong><small>{t('adminBookingsCount')}: {row.count}</small></div><b>{formatMoney(row.revenue, language)} <small>{currency}</small></b></div>)}</div> : <p className="admin-report-empty">{empty}</p>}</section>;
}
