import { ChevronLeft, ChevronRight, Clock3, Phone, Search, UserRound, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAdminCustomer, useAdminCustomers } from '../../api/hooks';
import { useI18n } from '../../i18n';
import { formatFullDateTime } from '../../utils/date';
import { AdminEmpty, AdminError, AdminLoading, AdminTitle, formatMoney, StatusPill } from './shared';

export function AdminCustomersPage({ slug }: { slug: string }) {
  const { t, language } = useI18n();
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const customers = useAdminCustomers(slug, debounced, page);
  const detail = useAdminCustomer(slug, selectedId);
  useEffect(() => {
    const timer = window.setTimeout(() => { setDebounced(search.trim()); setPage(1); }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  if (customers.isPending) return <AdminLoading />;
  if (customers.isError) return <AdminError error={customers.error} onRetry={() => void customers.refetch()} />;
  return <>
    <AdminTitle title={t('adminCustomers')} subtitle={t('adminCustomersSubtitle')} />
    <label className="admin-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('adminSearchCustomer')} aria-label={t('adminSearchCustomer')} />{search && <button onClick={() => setSearch('')} aria-label={t('dismiss')}><X size={15} /></button>}</label>
    {!customers.data.items.length ? <AdminEmpty>{debounced ? t('adminNoSearchResults') : t('adminNoCustomers')}</AdminEmpty> : <div className="admin-customer-list">
      {customers.data.items.map((customer) => <button className="admin-customer-card" key={customer.id} onClick={() => setSelectedId(customer.id)}>
        <span className="admin-customer-avatar"><UserRound size={18} /></span><span className="admin-customer-copy"><strong>{customer.name}</strong><small>{customer.phone ?? t('adminNoPhone')} · {t('adminVisitsCount', { count: customer.visits })}</small><small>{customer.last_visit ? `${t('adminLastVisit')}: ${formatFullDateTime(customer.last_visit, language)}` : t('adminNoVisitsYet')}</small></span><ChevronRight size={16} />
      </button>)}
    </div>}
    {customers.data.total > 20 && <div className="admin-pagination"><button className="icon-button" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}><ChevronLeft size={17} /></button><span>{t('adminPage', { page })}</span><button className="icon-button" disabled={page * 20 >= customers.data.total} onClick={() => setPage((current) => current + 1)}><ChevronRight size={17} /></button></div>}
    {selectedId !== null && <div className="admin-sheet-backdrop" role="presentation" onClick={() => setSelectedId(null)}><section className="admin-sheet customer-detail-sheet" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
      <div className="admin-sheet-handle" /><div className="admin-sheet-head"><h2>{t('adminCustomerCard')}</h2><button className="icon-button" aria-label={t('dismiss')} onClick={() => setSelectedId(null)}><X size={17} /></button></div>
      {detail.isPending ? <AdminLoading /> : detail.isError ? <AdminError error={detail.error} onRetry={() => void detail.refetch()} /> : <>
        <div className="customer-detail-profile"><span className="admin-customer-avatar"><UserRound size={20} /></span><div><strong>{detail.data.name}</strong>{detail.data.phone && <a href={`tel:${detail.data.phone.replace(/[^+\d]/g, '')}`}><Phone size={13} />{detail.data.phone}</a>}</div></div>
        <div className="customer-detail-stats"><span><b>{detail.data.visits}</b>{t('adminVisits')}</span><span><b>{detail.data.no_shows}</b>{t('adminNoShows')}</span></div>
        <h3 className="admin-history-title">{t('adminRecentBookings')}</h3>
        {!detail.data.bookings.length ? <AdminEmpty>{t('adminNoCustomerBookings')}</AdminEmpty> : <div className="admin-history-list">{detail.data.bookings.map((booking) => <article className="admin-history-item" key={booking.id}>
          <div className="admin-history-head"><span><Clock3 size={13} />{formatFullDateTime(booking.start, language)}</span><StatusPill status={booking.status} /></div>
          <strong>{booking.service}</strong><small>{booking.staff} · {formatMoney(booking.price, language)} {t('currencySom')}</small>
        </article>)}</div>}
      </>}
    </section></div>}
  </>;
}
