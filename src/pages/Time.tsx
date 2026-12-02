import { Clock3 } from 'lucide-react';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSlots } from '../api/hooks';
import { ActionFooter } from '../components/ActionFooter';
import { PageHeading } from '../components/PageHeading';
import { EmptyState, ErrorState, SkeletonList } from '../components/States';
import { useI18n } from '../i18n';
import { useBookingSelection } from '../store/booking';
import { hapticSelection } from '../telegram/haptics';
import { formatCalendarDate, formatTime } from '../utils/date';

export function TimePage({ slug }: { slug: string }) {
  const { t, language } = useI18n();
  const navigate = useNavigate();
  const selection = useBookingSelection();
  const serviceId = selection.service?.id ?? 0;
  const day = selection.date ?? '';
  const query = useSlots(slug, serviceId, selection.staffId, day);

  useEffect(() => {
    if (!selection.service || !selection.date) navigate('/date', { replace: true });
  }, [selection.service, selection.date, navigate]);

  if (!selection.service || !selection.date) return null;
  if (query.isPending) return <><PageHeading title={t('chooseTime')} subtitle={formatCalendarDate(day, language, { weekday: 'long', day: 'numeric', month: 'long' })} /><SkeletonList count={2} /></>;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (!query.data.slots.length) return <><PageHeading title={t('chooseTime')} subtitle={t('timeSubtitle')} /><EmptyState title={t('noSlots')} detail={t('dateSubtitle')} /><ActionFooter text={t('chooseDate')} onClick={() => navigate('/date')} /></>;

  return <>
    <PageHeading title={t('chooseTime')} subtitle={formatCalendarDate(day, language, { weekday: 'long', day: 'numeric', month: 'long' })} />
    <p className="section-eyebrow"><Clock3 size={14} />{t('timeSubtitle')}</p>
    <div className="time-grid">
      {query.data.slots.map((slot) => <button key={`${slot.start}-${slot.staff_id}`} className={`time-chip ${selection.slot === slot.start ? 'time-chip-active' : ''}`} onClick={() => {
        hapticSelection();
        selection.setSlot(slot.start, slot.staff_id);
      }}>{formatTime(slot.start)}</button>)}
    </div>
    <ActionFooter text={t('continue')} onClick={() => navigate('/confirm')} disabled={!selection.slot} />
  </>;
}
