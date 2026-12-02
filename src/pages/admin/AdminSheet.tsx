import { X } from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import { useI18n } from '../../i18n';

export function AdminSheet({ title, children, onClose, onSubmit, submitText, loading = false, disabled = false }: {
  title: string; children: ReactNode; onClose: () => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  submitText: string; loading?: boolean; disabled?: boolean;
}) {
  const { t } = useI18n();
  return <div className="admin-sheet-backdrop" role="presentation" onClick={onClose}>
    <form className="admin-sheet" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()} onSubmit={onSubmit}>
      <div className="admin-sheet-handle" /><div className="admin-sheet-head"><h2>{title}</h2><button type="button" className="icon-button" onClick={onClose} aria-label={t('dismiss')}><X size={17} /></button></div>
      <div className="admin-sheet-body">{children}</div>
      <div className="admin-sheet-actions"><button type="button" className="secondary-button" onClick={onClose}>{t('dismiss')}</button><button className="primary-button" type="submit" disabled={disabled || loading}>{loading ? t('loading') : submitText}</button></div>
    </form>
  </div>;
}
