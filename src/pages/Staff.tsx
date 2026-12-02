import { ArrowRight, Check, UserRound } from 'lucide-react';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStaff } from '../api/hooks';
import { ActionFooter } from '../components/ActionFooter';
import { Avatar } from '../components/AppShell';
import { PageHeading } from '../components/PageHeading';
import { EmptyState, ErrorState, SkeletonList } from '../components/States';
import { useI18n } from '../i18n';
import { useBookingSelection } from '../store/booking';
import { hapticSelection } from '../telegram/haptics';

export function StaffPage({ slug }: { slug: string }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const selection = useBookingSelection();
  const serviceId = selection.service?.id ?? 0;
  const query = useStaff(slug, serviceId);

  useEffect(() => {
    if (query.data?.length === 1) {
      selection.setStaff(query.data[0].id);
      navigate('/date', { replace: true });
    }
  }, [query.data, selection, navigate]);

  if (!selection.service) return <MissingSelection onReturn={() => navigate('/')} />;
  if (query.isPending) return <><PageHeading title={t('chooseStaff')} subtitle={t('staffSubtitle')} /><SkeletonList /></>;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (!query.data.length) return <><PageHeading title={t('chooseStaff')} subtitle={t('staffSubtitle')} /><EmptyState title={t('noStaff')} /></>;

  const goNext = (): void => navigate('/date');
  return <>
    <PageHeading title={t('chooseStaff')} subtitle={t('staffSubtitle')} />
    <div className="staff-list">
      <button className={`staff-card ${selection.staffId === null ? 'selected-card' : ''}`} onClick={() => { hapticSelection(); selection.setStaff(null); }}>
        <span className="any-avatar"><UserRound size={21} /></span>
        <span className="staff-copy"><strong>{t('anyStaff')}</strong><small>{t('anyStaffSubtitle')}</small></span>
        <span className="selection-indicator">{selection.staffId === null && <Check size={14} />}</span>
      </button>
      {query.data.map((staff) => <button className={`staff-card ${selection.staffId === staff.id ? 'selected-card' : ''}`} key={staff.id} onClick={() => { hapticSelection(); selection.setStaff(staff.id); }}>
        <Avatar name={staff.name} image={staff.photo_url} />
        <span className="staff-copy"><strong>{staff.name}</strong><small>{t('specialist')}</small></span>
        <span className="selection-indicator">{selection.staffId === staff.id && <Check size={14} />}</span>
      </button>)}
    </div>
    <ActionFooter text={t('continue')} onClick={goNext} />
  </>;
}

function MissingSelection({ onReturn }: { onReturn: () => void }) {
  const { t } = useI18n();
  return <div className="selection-error"><p>{t('chooseService')}</p><button className="secondary-button" onClick={onReturn}>{t('home')} <ArrowRight size={15} /></button></div>;
}
