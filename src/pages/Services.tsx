import { ArrowUpRight, Clock3, Stethoscope } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useServices } from '../api/hooks';
import { PageHeading } from '../components/PageHeading';
import { EmptyState, ErrorState, SkeletonList } from '../components/States';
import { useI18n } from '../i18n';
import type { Service } from '../api/types';
import { useBookingSelection } from '../store/booking';
import { hapticSelection } from '../telegram/haptics';
import { formatPrice } from '../utils/format';

export function ServicesPage({ slug }: { slug: string }) {
  const { t, language } = useI18n();
  const navigate = useNavigate();
  const selection = useBookingSelection();
  const query = useServices(slug);

  function choose(service: Service): void {
    hapticSelection();
    selection.setService(service);
    navigate('/staff');
  }

  if (query.isPending) return <><PageHeading title={t('chooseService')} subtitle={t('serviceSubtitle')} /><SkeletonList /></>;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (!query.data.length) return <><PageHeading title={t('chooseService')} subtitle={t('serviceSubtitle')} /><EmptyState title={t('noServices')} /></>;

  return <>
    <PageHeading title={t('chooseService')} subtitle={t('serviceSubtitle')} />
    <div className="service-list">
      {query.data.map((service, index) => <button className="service-card" key={service.id} onClick={() => choose(service)}>
        <span className={`service-art service-art-${index % 3}`}><Stethoscope size={22} /></span>
        <span className="service-copy">
          <strong>{service.name}</strong>
          <span className="service-meta"><Clock3 size={13} />{service.duration_min} {t('minutes')}</span>
        </span>
        <span className="service-price"><strong>{formatPrice(service.price, language)}</strong><span>{t('perVisit')}</span></span>
        <ArrowUpRight className="service-arrow" size={17} />
      </button>)}
    </div>
  </>;
}
