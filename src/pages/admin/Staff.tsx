import { Edit3, Plus, RefreshCw, ToggleLeft, ToggleRight, Wrench } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminServices, useAdminStaff, useAdminStaffCreate, useAdminStaffUpdate } from '../../api/hooks';
import type { AdminStaff } from '../../api/types';
import { useI18n } from '../../i18n';
import { confirmAction } from '../../telegram/webapp';
import { useToast } from '../../components/Toast';
import { AdminSheet } from './AdminSheet';
import { AdminEmpty, AdminError, AdminLoading, AdminTitle } from './shared';

export function AdminStaffPage({ slug }: { slug: string }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const staff = useAdminStaff(slug);
  const services = useAdminServices(slug);
  const create = useAdminStaffCreate(slug);
  const update = useAdminStaffUpdate(slug);
  const [editing, setEditing] = useState<AdminStaff | null>(null);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [serviceIds, setServiceIds] = useState<number[]>([]);
  const [formError, setFormError] = useState('');

  function openForm(member?: AdminStaff): void {
    setEditing(member ?? null); setAdding(!member); setName(member?.name ?? ''); setServiceIds(member ? [...member.service_ids] : []); setFormError('');
  }
  function closeForm(): void { setEditing(null); setAdding(false); setFormError(''); }

  async function save(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault(); setFormError('');
    const clean = name.trim();
    if (!clean || clean.length > 200) { setFormError(t('adminStaffValidation')); return; }
    try {
      if (editing) await update.mutateAsync({ id: editing.id, body: { name: clean, service_ids: serviceIds } });
      else await create.mutateAsync({ name: clean, service_ids: serviceIds });
      closeForm();
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'forbidden') navigate('/');
      else if (error instanceof Error && 'code' in error && error.code === 'limit_reached') navigate('/admin/billing');
      else { setFormError(t('errorGeneric')); showToast(t('errorGeneric')); }
    }
  }

  async function toggle(member: AdminStaff): Promise<void> {
    if (!await confirmAction(member.is_active ? t('adminDeactivateConfirm') : t('adminActivateConfirm'))) return;
    try { await update.mutateAsync({ id: member.id, body: { is_active: !member.is_active } }); }
    catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'forbidden') navigate('/');
      else if (error instanceof Error && 'code' in error && error.code === 'limit_reached') navigate('/admin/billing');
      else showToast(t('errorGeneric'));
    }
  }

  if (staff.isPending || services.isPending) return <AdminLoading />;
  if (staff.isError) return <AdminError error={staff.error} onRetry={() => void staff.refetch()} />;
  if (services.isError) return <AdminError error={services.error} onRetry={() => void services.refetch()} />;
  return <>
    <AdminTitle title={t('adminStaff')} subtitle={t('adminStaffSubtitle')} action={<button className="icon-button" aria-label={t('refresh')} onClick={() => void staff.refetch()}><RefreshCw size={16} /></button>} />
    <div className="admin-section-heading"><span>{t('adminStaffCount', { count: staff.data.length })}</span><button className="admin-add-button" onClick={() => openForm()}><Plus size={16} />{t('adminAdd')}</button></div>
    {!staff.data.length ? <AdminEmpty>{t('adminNoStaff')}</AdminEmpty> : <div className="admin-catalog-list">{staff.data.map((member) => {
      const names = member.service_ids.map((id) => services.data.find((item) => item.id === id)?.name).filter((value): value is string => Boolean(value));
      return <article className={`admin-catalog-card ${!member.is_active ? 'admin-item-inactive' : ''}`} key={member.id}>
        <span className="admin-staff-avatar">{member.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>
        <div className="admin-catalog-copy"><strong>{member.name}</strong><span>{names.length ? names.join(', ') : t('adminNoServicesAssigned')}</span></div>
        <button className="icon-button" aria-label={t('adminEdit')} onClick={() => openForm(member)}><Edit3 size={15} /></button>
        <button className="icon-button admin-toggle" aria-label={member.is_active ? t('adminDeactivate') : t('adminActivate')} onClick={() => void toggle(member)}>{member.is_active ? <ToggleRight size={19} /> : <ToggleLeft size={19} />}</button>
      </article>;
    })}</div>}
    {(adding || editing) && <AdminSheet title={editing ? t('adminEditStaff') : t('adminAddStaff')} onClose={closeForm} onSubmit={(event) => void save(event)} submitText={editing ? t('save') : t('adminAdd')} loading={create.isPending || update.isPending}>
      <label className="admin-field"><span>{t('adminName')}</span><input value={name} onChange={(event) => setName(event.target.value)} required maxLength={200} autoFocus /></label>
      <p className="admin-field-label"><Wrench size={15} />{t('adminStaffServices')}</p>
      <div className="admin-multiselect">{services.data.filter((item) => item.is_active).map((service) => <button type="button" key={service.id} className={`admin-select-chip ${serviceIds.includes(service.id) ? 'admin-select-chip-active' : ''}`} onClick={() => setServiceIds((ids) => ids.includes(service.id) ? ids.filter((id) => id !== service.id) : [...ids, service.id])}>{serviceIds.includes(service.id) ? '✓ ' : ''}{service.name}</button>)}</div>
      {formError && <p className="admin-form-error">{formError}</p>}
    </AdminSheet>}
  </>;
}
