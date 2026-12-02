import { ArrowRight, CalendarCheck2, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ActionFooter } from '../components/ActionFooter';
import { useI18n } from '../i18n';
import { useBookingSelection } from '../store/booking';

export function SuccessPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const selection = useBookingSelection();
  return <div className="success-page">
    <div className="success-art"><span className="success-ring success-ring-one" /><span className="success-ring success-ring-two" /><span className="success-check"><Check size={36} strokeWidth={2.5} /></span><i className="success-spark success-spark-a" /><i className="success-spark success-spark-b" /><i className="success-spark success-spark-c" /></div>
    <p className="success-overline">{t('bookingNumber')} {selection.bookingId ? `#${selection.bookingId}` : ''}</p>
    <h1>{t('successTitle')}</h1>
    <p className="success-description">{t('successBody')}</p>
    <div className="success-actions">
      <button className="secondary-button" onClick={() => navigate('/bookings')}>{t('myBookings')} <ArrowRight size={16} /></button>
      <button className="text-button" onClick={() => { selection.reset(); navigate('/'); }}>{t('bookAgain')}</button>
    </div>
    <div className="success-mini-icon"><CalendarCheck2 size={18} /></div>
    <ActionFooter text={t('myBookings')} onClick={() => navigate('/bookings')} />
  </div>;
}
