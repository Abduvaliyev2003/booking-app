import { Check } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useI18n } from '../i18n';

const stepPaths = ['/', '/staff', '/date', '/time', '/confirm'];

export function PageHeading({ title, subtitle }: { title: string; subtitle: string }) {
  const location = useLocation();
  const { t } = useI18n();
  const current = stepPaths.indexOf(location.pathname);
  const step = current < 0 ? 0 : current + 1;
  return (
    <div className="page-heading">
      {step > 0 && step < 6 && (
        <div className="step-track" aria-label={`${t('step')} ${step} ${t('of')} 5`}>
          {stepPaths.map((path, index) => (
            <span key={path} className={`step-segment ${index + 1 <= step ? 'step-segment-active' : ''}`}>
              {index + 1 < step ? <Check size={11} strokeWidth={3} /> : null}
            </span>
          ))}
          <span className="step-caption">{t('step')} {step} {t('of')} 5</span>
        </div>
      )}
      <h1>{title}</h1>
      <p>{subtitle}</p>
    </div>
  );
}
