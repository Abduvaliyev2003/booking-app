import { CalendarClock, ChevronRight, Clock3, MapPin, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCancelBooking, useMyBookings } from '../api/hooks';
import { ApiError } from '../api/client';
import { ActionFooter } from '../components/ActionFooter';
import { PageHeading } from '../components/PageHeading';
import { EmptyState, ErrorState, SkeletonList } from '../components/States';
import { useToast } from '../components/Toast';
import { useI18n, type LocaleKey } from '../i18n';
import type { MyBooking } from '../api/types';
import { hapticSelection } from '../telegram/haptics';
import { formatFullDateTime } from '../utils/date';
import { formatPrice } from '../utils/format';

export function MyBookingsPage({ slug }: { slug: string }) {
  const { t, language } = useI18n();
  const navigate = useNavigate();
  const query = useMyBookings(slug);
  const mutation = useCancelBooking(slug);
  const { showToast } = useToast();
  const [pendingCancel, setPendingCancel] = useState<MyBooking | null>(null);

  async function cancel(): Promise<void> {
    if (!pendingCancel) return;
    try {
      await mutation.mutateAsync(pendingCancel.id);
      setPendingCancel(null);
      showToast(t('cancelled'), 'success');
    } catch (error) {
      setPendingCancel(null);
      showToast(t(error instanceof ApiError && error.code === 'cancel_too_late' ? 'cannotCancel' : 'errorGeneric'));
    }
  }

  if (query.isPending) return <><PageHeading title={t('myBookings')} subtitle={t('successBody')} /><SkeletonList /></>;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  const bookings = [...query.data].sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  const upcoming = bookings.filter((item) => item.status === 'confirmed' || item.status === 'pending');
  const past = bookings.filter((item) => item.status !== 'confirmed' && item.status !== 'pending');

  return <>
    <PageHeading title={t('myBookings')} subtitle={t('successBody')} />
    {!bookings.length ? <EmptyState title={t('emptyBookings')} detail={t('emptyBookingsHint')} /> : <div className="booking-list">
      {upcoming.map((booking) => <BookingCard key={booking.id} booking={booking} language={language} onCancel={() => { hapticSelection(); setPendingCancel(booking); }} />)}
      {past.length > 0 && <div className="past-bookings"><p className="section-eyebrow"><CalendarClock size={15} />{t('oldBookings')}</p>{past.map((booking) => <BookingCard key={booking.id} booking={booking} language={language} />)}</div>}
    </div>}
    <ActionFooter text={t('home')} onClick={() => navigate('/')} />
    {pendingCancel && <div className="modal-backdrop" role="presentation" onClick={() => setPendingCancel(null)}>
      <section className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="cancel-heading" onClick={(event) => event.stopPropagation()}>
        <span className="modal-icon"><X size={19} /></span>
        <h2 id="cancel-heading">{t('cancelTitle')}</h2><p>{t('cancelDescription')}</p>
        <div className="modal-actions"><button className="secondary-button" onClick={() => setPendingCancel(null)}>{t('keepBooking')}</button><button className="danger-button" disabled={mutation.isPending} onClick={() => void cancel()}>{mutation.isPending ? t('loading') : t('cancelConfirm')}</button></div>
      </section>
    </div>}
  </>;
}

function BookingCard({ booking, language, onCancel }: { booking: MyBooking; language: string; onCancel?: () => void }) {
  const { t } = useI18n();
  const key = `status_${booking.status}` as LocaleKey;
  return <article className="booking-card">
    <div className="booking-date"><span><Clock3 size={14} />{formatFullDateTime(booking.start, language)}</span><span className={`status-pill status-${booking.status}`}>{t(key)}</span></div>
    <h3>{booking.service}</h3>
    <p className="booking-meta"><span>{booking.staff}</span><span>·</span><span>{formatPrice(booking.price, language)}</span></p>
    <div className="booking-card-bottom"><span className="booking-location"><MapPin size={13} />{t('specialist')}</span>
      {booking.can_cancel && onCancel && <button className="cancel-link" onClick={onCancel}>{t('cancel')}<ChevronRight size={14} /></button>}
    </div>
  </article>;
}
