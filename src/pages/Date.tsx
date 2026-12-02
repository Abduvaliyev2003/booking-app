import { CalendarCheck2, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAvailableDates, useBusiness } from '../api/hooks';
import { ActionFooter } from '../components/ActionFooter';
import { PageHeading } from '../components/PageHeading';
import { EmptyState, ErrorState, SkeletonList } from '../components/States';
import { useI18n, type LocaleKey } from '../i18n';
import { useBookingSelection } from '../store/booking';
import { hapticSelection } from '../telegram/haptics';
import { formatCalendarDate, nextDateKeys, weekdayIndex } from '../utils/date';

const weekdayLocale: LocaleKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export function DatePage({ slug }: { slug: string }) {
  const { t, language } = useI18n();
  const navigate = useNavigate();
  const selection = useBookingSelection();
  const serviceId = selection.service?.id ?? 0;
  const business = useBusiness(slug);
  const query = useAvailableDates(slug, serviceId, selection.staffId);
  const scroller = useRef<HTMLDivElement>(null);
  const available = useMemo(() => query.data?.dates ?? [], [query.data?.dates]);
  const calendarDates = useMemo(() => business.data ? nextDateKeys(business.data.timezone, 14) : [], [business.data?.timezone]);
  const availableSet = useMemo(() => new Set(available), [available]);

  useEffect(() => {
    if (!selection.service) navigate('/', { replace: true });
  }, [selection.service, navigate]);

  useEffect(() => {
    if (query.isSuccess && available.length && (!selection.date || !available.includes(selection.date))) selection.setDate(available[0]);
  }, [available, query.isSuccess, selection.date, selection.setDate]);

  function moveCalendar(direction: -1 | 1): void {
    scroller.current?.scrollBy({ left: direction * 220, behavior: 'smooth' });
  }

  if (!selection.service) return null;
  if (query.isPending) return <><PageHeading title={t('chooseDate')} subtitle={t('dateSubtitle')} /><SkeletonList count={2} /></>;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (business.isError) return <ErrorState error={business.error} onRetry={() => void business.refetch()} />;
  if (!business.data) return <><PageHeading title={t('chooseDate')} subtitle={t('dateSubtitle')} /><SkeletonList count={2} /></>;
  if (!available.length) return <><PageHeading title={t('chooseDate')} subtitle={t('dateSubtitle')} /><EmptyState title={t('noDates')} /></>;

  return <>
    <PageHeading title={t('chooseDate')} subtitle={t('dateSubtitle')} />
    <div className="calendar-toolbar">
      <button className="icon-button" aria-label={t('back')} onClick={() => moveCalendar(-1)}><ChevronLeft size={18} /></button>
      <span className="calendar-month">{formatCalendarDate(selection.date ?? calendarDates[0], language, { month: 'long' })}</span>
      <button className="icon-button" aria-label={t('continue')} onClick={() => moveCalendar(1)}><ChevronRight size={18} /></button>
    </div>
    <div className="date-scroller" ref={scroller}>
      {calendarDates.map((day, index) => {
        const active = day === selection.date;
        const enabled = availableSet.has(day);
        const weekday = weekdayLocale[weekdayIndex(day)];
        return <button key={day} disabled={!enabled} aria-pressed={active} className={`date-cell ${active ? 'date-cell-active' : ''} ${enabled ? '' : 'date-cell-disabled'}`} onClick={() => { hapticSelection(); selection.setDate(day); }}>
          <span className="date-weekday">{index === 0 ? t('today') : t(weekday)}</span>
          <strong>{day.slice(-2)}</strong>
          <span className="date-month-short">{formatCalendarDate(day, language, { month: 'short' })}</span>
          <i className="date-dot" />
        </button>;
      })}
    </div>
    <div className="selected-day-note"><CalendarCheck2 size={16} /><span>{selection.date ? formatCalendarDate(selection.date, language, { weekday: 'long', day: 'numeric', month: 'long' }) : ''}</span></div>
    <ActionFooter text={t('continue')} onClick={() => navigate('/time')} disabled={!selection.date} />
  </>;
}
