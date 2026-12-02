import { Check, Edit3, Plus, RefreshCw, ToggleLeft, ToggleRight } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminServiceCreate, useAdminServices, useAdminServiceUpdate } from '../../api/hooks';
import type { AdminService } from '../../api/types';
import { useI18n } from '../../i18n';
import { confirmAction } from '../../telegram/webapp';
import { useToast } from '../../components/Toast';
import { AdminSheet } from './AdminSheet';
import { AdminEmpty, AdminError, AdminLoading, AdminTitle, formatMoney } from './shared';

export function AdminServicesPage({ slug }: { slug: string }) {
  const { t, language } = useI18n();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const services = useAdminServices(slug);
  const create = useAdminServiceCreate(slug);
  const update = useAdminServiceUpdate(slug);
  const [editing, setEditing] = useState<AdminService | null>(null);
  const [adding, setAdding] = useState(false);
  const [formError, setFormError] = useState('');

  async function save(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault(); setFormError('');
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name') ?? '').trim();
    const price = Number(data.get('price'));
    const duration = Number(data.get('duration'));
    if (!name || name.length > 200 || !Number.isFinite(price) || price <= 0 || !Number.isInteger(duration) || duration <= 0 || duration % 5 !== 0) {
      setFormError(t('adminServiceValidation')); return;
    }
    try {
      if (editing) await update.mutateAsync({ id: editing.id, body: { name, price, duration_min: duration } });
      else await create.mutateAsync({ name, price, duration_min: duration });
      setEditing(null); setAdding(false);
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'forbidden') navigate('/');
      else if (error instanceof Error && 'code' in error && error.code === 'limit_reached') navigate('/admin/billing');
      else setFormError(t('errorGeneric'));
    }
  }

  async function toggle(service: AdminService): Promise<void> {
    if (!await confirmAction(service.is_active ? t('adminDeactivateConfirm') : t('adminActivateConfirm'))) return;
    try { await update.mutateAsync({ id: service.id, body: { is_active: !service.is_active } }); }
    catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'forbidden') navigate('/');
      else showToast(t('errorGeneric'));
    }
  }

  if (services.isPending) return <AdminLoading />;
  if (services.isError) return <AdminError error={services.error} onRetry={() => void services.refetch()} />;
  return <>
    <AdminTitle title={t('adminServices')} subtitle={t('adminServicesSubtitle')} action={<button className="icon-button admin-refresh" aria-label={t('refresh')} onClick={() => void services.refetch()}><RefreshCw size={16} /></button>} />
    <div className="admin-section-heading"><span>{t('adminServiceCount', { count: services.data.length })}</span><button className="admin-add-button" onClick={() => setAdding(true)}><Plus size={16} />{t('adminAdd')}</button></div>
    {!services.data.length ? <AdminEmpty>{t('adminNoServices')}</AdminEmpty> : <div className="admin-catalog-list">{services.data.map((service) => <article className={`admin-catalog-card ${!service.is_active ? 'admin-item-inactive' : ''}`} key={service.id}>
      <div className="admin-catalog-symbol">✦</div><div className="admin-catalog-copy"><strong>{service.name}</strong><span>{service.duration_min} {t('minutes')} · {formatMoney(service.price, language)} {t('currencySom')}</span></div>
      <button className="icon-button" aria-label={t('adminEdit')} onClick={() => setEditing(service)}><Edit3 size={15} /></button>
      <button className="icon-button admin-toggle" aria-label={service.is_active ? t('adminDeactivate') : t('adminActivate')} onClick={() => void toggle(service)}>{service.is_active ? <ToggleRight size={19} /> : <ToggleLeft size={19} />}</button>
    </article>)}</div>}
    {(adding || editing) && <AdminSheet title={editing ? t('adminEditService') : t('adminAddService')} onClose={() => { setAdding(false); setEditing(null); setFormError(''); }} onSubmit={(event) => void save(event)} submitText={editing ? t('save') : t('adminAdd')} loading={create.isPending || update.isPending}>
      <label className="admin-field"><span>{t('adminName')}</span><input name="name" required maxLength={200} defaultValue={editing?.name ?? ''} autoFocus /></label>
      <label className="admin-field"><span>{t('price')}</span><input name="price" type="number" min="1" step="1" required defaultValue={editing ? Number(editing.price) : ''} /></label>
      <label className="admin-field"><span>{t('adminDuration')}</span><input name="duration" type="number" min="5" step="5" required defaultValue={editing?.duration_min ?? ''} /></label>
      {formError && <p className="admin-form-error"><Check size={14} />{formError}</p>}
    </AdminSheet>}
  </>;
}
