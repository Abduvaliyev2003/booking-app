import { CalendarOff, Copy, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminDayOffCreate, useAdminDayOffDelete, useAdminSchedule, useAdminScheduleUpdate, useAdminStaff } from '../../api/hooks';
import type { AdminHour } from '../../api/types';
import { useI18n } from '../../i18n';
import { confirmAction } from '../../telegram/webapp';
import { useToast } from '../../components/Toast';
import { AdminSheet } from './AdminSheet';
import { AdminEmpty, AdminError, AdminLoading, AdminTitle, formatAdminDate } from './shared';

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
const DEFAULT_HOUR = { start_time: '09:00', end_time: '18:00' };

export function AdminSchedulePage({ slug }: { slug: string }) {
  const { t, language } = useI18n();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const staff = useAdminStaff(slug);
  const [staffId, setStaffId] = useState<number | null>(null);
  const schedule = useAdminSchedule(slug, staffId);
  const save = useAdminScheduleUpdate(slug, staffId ?? 0);
  const createDayOff = useAdminDayOffCreate(slug, staffId ?? 0);
  const deleteDayOff = useAdminDayOffDelete(slug);
  const [hours, setHours] = useState<AdminHour[]>([]);
  const [addingDayOff, setAddingDayOff] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (staffId === null && staff.data?.length) setStaffId(staff.data.find((item) => item.is_active)?.id ?? staff.data[0].id);
  }, [staff.data, staffId]);
  useEffect(() => { if (schedule.data) setHours(schedule.data.hours.map((row) => ({ ...row, start_time: row.start_time.slice(0, 5), end_time: row.end_time.slice(0, 5) }))); }, [schedule.data]);

  function toggleDay(weekday: number): void {
    setHours((rows) => rows.some((row) => row.weekday === weekday)
      ? rows.filter((row) => row.weekday !== weekday)
      : [...rows, { weekday, ...DEFAULT_HOUR }].sort((a, b) => a.weekday - b.weekday));
  }
  function changeTime(weekday: number, key: 'start_time' | 'end_time', value: string): void {
    setHours((rows) => rows.map((row) => row.weekday === weekday ? { ...row, [key]: value } : row));
  }
  function applyToAll(): void {
    const template = hours[0] ?? { weekday: 0, ...DEFAULT_HOUR };
    setHours(DAYS.map((_, weekday) => ({ weekday, start_time: template.start_time, end_time: template.end_time })));
  }

  async function submitSchedule(): Promise<void> {
    setFormError('');
    if (!hours.length || hours.some((row) => row.end_time <= row.start_time)) { setFormError(t('adminScheduleValidation')); return; }
    try { await save.mutateAsync([...hours].sort((a, b) => a.weekday - b.weekday)); }
    catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'forbidden') navigate('/');
      else setFormError(t('adminScheduleValidation'));
    }
  }

  async function addOff(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault(); setFormError('');
    if (staffId === null) return;
    const data = new FormData(event.currentTarget);
    const day = String(data.get('date') ?? '');
    const reason = String(data.get('reason') ?? '').trim();
    if (!day) { setFormError(t('adminDateRequired')); return; }
    try { await createDayOff.mutateAsync({ date: day, reason: reason || undefined }); setAddingDayOff(false); }
    catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'forbidden') navigate('/');
      else setFormError(t('errorGeneric'));
    }
  }

  async function removeOff(id: number): Promise<void> {
    if (!await confirmAction(t('adminDeleteDayOffConfirm'))) return;
    try { await deleteDayOff.mutateAsync(id); }
    catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'forbidden') navigate('/');
      else showToast(t('errorGeneric'));
    }
  }

  if (staff.isPending) return <AdminLoading />;
  if (staff.isError) return <AdminError error={staff.error} onRetry={() => void staff.refetch()} />;
  if (!staff.data.length) return <><AdminTitle title={t('adminSchedule')} /><AdminEmpty>{t('adminNoStaff')}</AdminEmpty></>;
  return <>
    <AdminTitle title={t('adminSchedule')} subtitle={t('adminScheduleSubtitle')} action={<button className="icon-button" aria-label={t('refresh')} onClick={() => void schedule.refetch()}><RefreshCw size={16} /></button>} />
    <label className="admin-field"><span>{t('adminChooseStaff')}</span><select value={staffId ?? ''} onChange={(event) => setStaffId(Number(event.target.value))}>{staff.data.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label>
    {schedule.isPending ? <AdminLoading /> : schedule.isError ? <AdminError error={schedule.error} onRetry={() => void schedule.refetch()} /> : <>
      <div className="admin-schedule-heading"><h2>{t('adminWorkingHours')}</h2><button className="text-button admin-copy-button" onClick={applyToAll}><Copy size={14} />{t('adminApplyAll')}</button></div>
      <div className="admin-schedule-list">{DAYS.map((day, weekday) => {
        const row = hours.find((item) => item.weekday === weekday);
        return <div className={`admin-schedule-row ${row ? '' : 'admin-schedule-off'}`} key={weekday}>
          <button className={`admin-day-toggle ${row ? 'admin-day-toggle-active' : ''}`} aria-pressed={Boolean(row)} onClick={() => toggleDay(weekday)}>{row ? '✓' : ''}</button>
          <span className="admin-weekday">{t(day)}</span>
          {row ? <><input aria-label={`${t(day)} ${t('adminFrom')}`} type="time" value={row.start_time} onChange={(event) => changeTime(weekday, 'start_time', event.target.value)} />
            <span className="admin-time-dash">—</span><input aria-label={`${t(day)} ${t('adminTo')}`} type="time" value={row.end_time} onChange={(event) => changeTime(weekday, 'end_time', event.target.value)} /></> : <span className="admin-day-off-label">{t('adminDayOff')}</span>}
        </div>;
      })}</div>
      {formError && !addingDayOff && <p className="admin-form-error">{formError}</p>}
      <button className="primary-button admin-save-schedule" disabled={save.isPending} onClick={() => void submitSchedule()}>{save.isPending ? t('loading') : t('saveSchedule')}</button>
      <div className="admin-schedule-heading admin-dayoffs-heading"><h2><CalendarOff size={17} />{t('adminDaysOff')}</h2><button className="admin-add-button" onClick={() => { setFormError(''); setAddingDayOff(true); }}><Plus size={15} />{t('adminAdd')}</button></div>
      {!schedule.data.days_off.length ? <AdminEmpty>{t('adminNoDaysOff')}</AdminEmpty> : <div className="admin-dayoff-list">{schedule.data.days_off.map((dayOff) => <article className="admin-dayoff-card" key={dayOff.id}>
        <div><strong>{formatAdminDate(dayOff.date, language)}</strong><span>{dayOff.reason || t('adminNoReason')}</span></div>
        <button className="icon-button admin-delete-icon" aria-label={t('adminDelete')} onClick={() => void removeOff(dayOff.id)}><Trash2 size={16} /></button>
      </article>)}</div>}
    </>}
    {addingDayOff && <AdminSheet title={t('adminAddDayOff')} onClose={() => setAddingDayOff(false)} onSubmit={(event) => void addOff(event)} submitText={t('adminAdd')} loading={createDayOff.isPending}>
      <label className="admin-field"><span>{t('adminDate')}</span><input name="date" type="date" required /></label>
      <label className="admin-field"><span>{t('adminReasonOptional')}</span><input name="reason" maxLength={255} /></label>
      {formError && <p className="admin-form-error">{formError}</p>}
    </AdminSheet>}
  </>;
}
