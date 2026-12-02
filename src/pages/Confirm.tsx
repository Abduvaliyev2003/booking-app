import { AlertCircle, Check, MapPin, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { api, ApiError, isMockMode } from '../api/client';
import { queryKeys, useBusiness, useCreateBooking, useMe, useStaff } from '../api/hooks';
import { ActionFooter } from '../components/ActionFooter';
import { PageHeading } from '../components/PageHeading';
import { ErrorState, SkeletonList } from '../components/States';
import { useToast } from '../components/Toast';
import { useI18n } from '../i18n';
import { useBookingSelection } from '../store/booking';
import { hapticSuccess } from '../telegram/haptics';
import { requestContactConsent } from '../telegram/webapp';
import { formatFullDateTime } from '../utils/date';
import { formatPrice } from '../utils/format';

const delay = (milliseconds: number): Promise<void> => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

export function ConfirmPage({ slug }: { slug: string }) {
  const { t, language } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const selection = useBookingSelection();
  const profile = useMe(slug);
  const business = useBusiness(slug);
  const staffQuery = useStaff(slug, selection.service?.id ?? 0);
  const createBooking = useCreateBooking(slug);
  const [contactLoading, setContactLoading] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);

  if (!selection.service || !selection.date || !selection.slot || selection.staffId === null) {
    return <ErrorState onRetry={() => navigate('/')} />;
  }
  const selectedService = selection.service;
  const selectedDate = selection.date;
  const selectedSlot = selection.slot;
  const selectedStaffId = selection.staffId;
  if (profile.isPending || staffQuery.isPending || business.isPending) return <><PageHeading title={t('confirmTitle')} subtitle={t('confirmSubtitle')} /><SkeletonList count={2} /></>;
  if (profile.isError) return <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />;
  if (staffQuery.isError) return <ErrorState error={staffQuery.error} onRetry={() => void staffQuery.refetch()} />;
  if (business.isError) return <ErrorState error={business.error} onRetry={() => void business.refetch()} />;
  if (!profile.data || !staffQuery.data || !business.data) return <><PageHeading title={t('confirmTitle')} subtitle={t('confirmSubtitle')} /><SkeletonList count={2} /></>;

  const customer = profile.data;
  const body = { service_id: selectedService.id, staff_id: selectedStaffId, start: selectedSlot };
  const staffName = staffQuery.data.find((staff) => staff.id === selectedStaffId)?.name ?? t('anyStaff');

  async function getPhoneFromBot(): Promise<boolean> {
    setContactError(null);
    setContactLoading(true);
    try {
      if (isMockMode) {
        await api.updateMe(slug, { phone: '+998901234567' });
        await queryClient.invalidateQueries({ queryKey: queryKeys.me(slug) });
        await profile.refetch();
        return true;
      }
      const shared = await requestContactConsent();
      if (!shared) {
        setContactError(t('phoneDenied'));
        return false;
      }
      for (let attempt = 0; attempt < 15; attempt += 1) {
        await delay(900);
        const refreshed = await api.me(slug);
        queryClient.setQueryData(queryKeys.me(slug), refreshed);
        if (refreshed.phone) return true;
      }
      setContactError(t('phonePending'));
      return false;
    } catch (error) {
      showToast(t(error instanceof ApiError && error.code === 'unauthorized' ? 'unauthorized' : 'networkError'));
      return false;
    } finally {
      setContactLoading(false);
    }
  }

  async function confirm(): Promise<void> {
    if (!customer.phone) {
      await getPhoneFromBot();
      return;
    }
    try {
      const created = await createBooking.mutateAsync(body);
      selection.setBookingId(created.id);
      hapticSuccess();
      navigate('/success', { replace: true });
    } catch (error) {
      if (error instanceof ApiError && error.code === 'slot_taken') {
        await queryClient.invalidateQueries({ queryKey: queryKeys.slots(slug, selectedService.id, selectedStaffId, selectedDate) });
        showToast(t('slotTaken'));
        selection.setSlot(null);
        navigate('/time');
        return;
      }
      showToast(t(error instanceof ApiError && error.code === 'limit_reached' ? 'limitReached' : error instanceof ApiError && error.code === 'business_blocked' ? 'businessBlocked' : error instanceof ApiError && error.code === 'unauthorized' ? 'unauthorized' : 'errorGeneric'));
    }
  }

  return <>
    <PageHeading title={t('confirmTitle')} subtitle={t('confirmSubtitle')} />
    <section className="summary-card">
      <div className="summary-topline"><span className="summary-badge"><Check size={13} />{t('status_confirmed')}</span><ShieldCheck size={19} /></div>
      <div className="summary-service"><span className="summary-service-icon">✦</span><div><strong>{selectedService.name}</strong><small>{selectedService.duration_min} {t('minutes')}</small></div></div>
      <div className="summary-divider" />
      <SummaryLine label={t('specialist')} value={staffName} />
      <SummaryLine label={t('dateTime')} value={formatFullDateTime(selectedSlot, language)} />
      <SummaryLine label={t('price')} value={formatPrice(selectedService.price, language)} strong />
    </section>
    {customer.phone ? <div className="profile-confirmed"><span className="profile-check"><Check size={14} /></span><span><strong>{customer.name}</strong><small>{customer.phone}</small></span></div> : <section className="phone-card">
      <span className="phone-icon"><AlertCircle size={19} /></span><div><strong>{t('phoneTitle')}</strong><p>{t('phoneDescription')}</p></div>
      {contactError && <p className="inline-error">{contactError}</p>}
    </section>}
    {business.data.address && <p className="address-hint"><MapPin size={14} />{business.data.address}</p>}
    <ActionFooter text={customer.phone ? t('confirmBooking') : t('sharePhone')} onClick={confirm} loading={createBooking.isPending || contactLoading} disabled={profile.isFetching} note={contactLoading ? t('phoneWaiting') : undefined} />
  </>;
}

function SummaryLine({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return <div className={`summary-line ${strong ? 'summary-line-strong' : ''}`}><span>{label}</span><strong>{value}</strong></div>;
}
