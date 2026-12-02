import { ChevronRight, Clock3, CreditCard, UsersRound, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useI18n } from '../../i18n';
import { AdminTitle } from './shared';

export function AdminSettingsPage() {
  const { t } = useI18n();
  const links = [
    { to: '/admin/services', title: t('adminServices'), detail: t('adminSettingsServicesDetail'), icon: Wrench },
    { to: '/admin/staff', title: t('adminStaff'), detail: t('adminSettingsStaffDetail'), icon: UsersRound },
    { to: '/admin/schedule', title: t('adminSchedule'), detail: t('adminSettingsScheduleDetail'), icon: Clock3 },
    { to: '/admin/billing', title: t('adminBilling'), detail: t('adminSettingsBillingDetail'), icon: CreditCard },
  ];
  return <><AdminTitle title={t('adminSettings')} subtitle={t('adminSettingsSubtitle')} /><div className="admin-settings-list">
    {links.map(({ to, title, detail, icon: Icon }) => <Link className="admin-setting-link" to={to} key={to}><span className="admin-setting-icon"><Icon size={18} /></span><span><strong>{title}</strong><small>{detail}</small></span><ChevronRight size={17} /></Link>)}
  </div></>;
}
