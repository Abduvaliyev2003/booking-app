import { CalendarDays, Check, ChevronLeft, ChevronRight, Phone, RefreshCw, UserRound, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminBookings, useAdminStaff, useAdminStatusMutation } from '../../api/hooks';
import { useBusiness } from '../../api/hooks';
import { useI18n } from '../../i18n';
import { confirmAction } from '../../telegram/webapp';
import { formatFullDateTime } from '../../utils/date';
import { PageHeading } from '../../components/PageHeading';
import { useToast } from '../../components/Toast';
import { AdminEmpty, AdminError, AdminLoading, formatMoney, StatusPill } from './shared';

function businessDay(offset: number, timezone: string): string {
  const now = new Date(Date.now() + offset * 86_400_000);
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const pick = (key: string) => parts.find((part) => part.type === key)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')}`;
}

export function AdminTodayPage({ slug }: { slug: string }) {
  const { t, language } = useI18n();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const business = useBusiness(slug);
  const [offsetDay, setOffsetDay] = useState(0);
  const [customDate, setCustomDate] = useState('');
  const [staffId, setStaffId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const day = customDate || businessDay(offsetDay, business.data?.timezone ?? 'Asia/Tashkent');
  const staff = useAdminStaff(slug);
  const bookings = useAdminBookings(slug, day, day, staffId, null, page);
  const changeStatus = useAdminStatusMutation(slug);
  const rows = bookings.data?.items ?? [];
  const revenueEstimate = rows.filter((row) => row.status === 'confirmed' || row.status === 'done').reduce((sum, row) => sum + Number(row.price), 0);

  async function update(id: number, status: 'done' | 'no_show' | 'cancelled'): Promise<void> {
    const confirmText = status === 'cancelled' ? t('adminCancelBookingConfirm') : status === 'no_show' ? t('adminNoShowConfirm') : t('adminDoneConfirm');
    if (!(await confirmAction(confirmText))) return;
    try {
      await changeStatus.mutateAsync({ id, status });
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'forbidden') { navigate('/'); return; }
      showToast(t('errorGeneric'));
    }
  }

  if (business.isPending || bookings.isPending || staff.isPending) return <AdminLoading />;
  if (bookings.isError) return <AdminError error={bookings.error} onRetry={() => void bookings.refetch()} />;
  if (staff.isError) return <AdminError error={staff.error} onRetry={() => void staff.refetch()} />;

  return <>
    <div className="admin-title-row"><PageHeading title={t('adminToday')} subtitle={t('adminTodaySubtitle')} />
      <button className="icon-button" aria-label={t('refresh')} onClick={() => { void bookings.refetch(); void staff.refetch(); }}><RefreshCw size={16} /></button>
    </div>
    <div className="admin-day-switch">
      <button className="icon-button" aria-label={t('previousDay')} onClick={() => { setCustomDate(''); setOffsetDay((value) => Math.max(-30, value - 1)); setPage(1); }}><ChevronLeft size={17} /></button>
      <button className={`day-pick ${offsetDay === 0 && !customDate ? 'day-pick-active' : ''}`} onClick={() => { setOffsetDay(0); setCustomDate(''); setPage(1); }}>{t('today')}</button>
      <button className={`day-pick ${offsetDay === 1 && !customDate ? 'day-pick-active' : ''}`} onClick={() => { setOffsetDay(1); setCustomDate(''); setPage(1); }}>{t('tomorrow')}</button>
      <label className="calendar-pick" aria-label={t('chooseDate')}><CalendarDays size={17} /><input type="date" value={customDate || day} onChange={(event) => { setCustomDate(event.target.value); setOffsetDay(0); setPage(1); }} /></label>
      <button className="icon-button" aria-label={t('nextDay')} onClick={() => { setCustomDate(''); setOffsetDay((value) => Math.min(30, value + 1)); setPage(1); }}><ChevronRight size={17} /></button>
    </div>
    <div className="admin-summary-grid">
      <SummaryCard value={String(bookings.data.total)} label={t('adminBookingsCount')} />
      <SummaryCard value={formatMoney(revenueEstimate, language)} label={t('adminEstimatedRevenue')} suffix={t('currencySom')} />
    </div>
    <label className="admin-filter"><span>{t('adminStaffFilter')}</span><select value={staffId ?? ''} onChange={(event) => { setStaffId(event.target.value ? Number(event.target.value) : null); setPage(1); }}>
      <option value="">{t('adminAllStaff')}</option>{staff.data.filter((row) => row.is_active).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
    </select></label>
    {!rows.length ? <AdminEmpty>{t('adminNoBookings')}</AdminEmpty> : <div className="admin-booking-list">{rows.map((row) => {
      const hasStarted = Date.parse(row.start) <= Date.now();
      const canChange = row.status === 'pending' || row.status === 'confirmed';
      return <article className="admin-booking-card" key={row.id}>
        <div className="admin-booking-head"><strong>{formatFullDateTime(row.start, language)}</strong><StatusPill status={row.status} /></div>
        <div className="admin-customer-line"><span className="admin-customer-avatar"><UserRound size={17} /></span><div><strong>{row.customer.name}</strong>
          {row.customer.phone ? <a href={`tel:${row.customer.phone.replace(/[^+\d]/g, '')}`}><Phone size={12} />{row.customer.phone}</a> : <small>{t('adminNoPhone')}</small>}</div>
        </div>
        <div className="admin-booking-details"><span>{row.service}</span><span>{row.staff}</span><strong>{formatMoney(row.price, language)} {t('currencySom')}</strong></div>
        {canChange && <div className="admin-booking-actions">
          {hasStarted && <><button className="admin-action-button admin-done-action" disabled={changeStatus.isPending} onClick={() => void update(row.id, 'done')}><Check size={14} />{t('adminDone')}</button>
            <button className="admin-action-button admin-missed-action" disabled={changeStatus.isPending} onClick={() => void update(row.id, 'no_show')}><X size={14} />{t('adminNoShow')}</button></>}
          <button className="admin-action-button admin-cancel-action" disabled={changeStatus.isPending} onClick={() => void update(row.id, 'cancelled')}>{t('cancel')}</button>
        </div>}
      </article>;
    })}</div>}
    {bookings.data.total > 20 && <div className="admin-pagination"><button className="icon-button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}><ChevronLeft size={17} /></button><span>{t('adminPage', { page })}</span><button className="icon-button" disabled={page * 20 >= bookings.data.total} onClick={() => setPage((value) => value + 1)}><ChevronRight size={17} /></button></div>}
  </>;
}

function SummaryCard({ value, label, suffix }: { value: string; label: string; suffix?: string }) {
  return <div className="admin-summary-card"><strong>{value}<small>{suffix}</small></strong><span>{label}</span></div>;
}
