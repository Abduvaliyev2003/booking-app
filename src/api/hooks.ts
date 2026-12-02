import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import type { AdminSchedule, CreateBookingBody, UpdateProfileBody } from './types';

export const queryKeys = {
  business: (slug: string) => ['business', slug] as const,
  services: (slug: string) => ['services', slug] as const,
  staff: (slug: string, serviceId: number) => ['staff', slug, serviceId] as const,
  dates: (slug: string, serviceId: number, staffId: number | null) => ['dates', slug, serviceId, staffId] as const,
  slots: (slug: string, serviceId: number, staffId: number | null, date: string) => ['slots', slug, serviceId, staffId, date] as const,
  bookings: (slug: string) => ['bookings', slug] as const,
  me: (slug: string) => ['me', slug] as const,
  adminBookings: (slug: string, from: string, to: string, staffId: number | null, status: string | null, page: number) => ['admin-bookings', slug, from, to, staffId, status, page] as const,
  adminServices: (slug: string) => ['admin-services', slug] as const,
  adminStaff: (slug: string) => ['admin-staff', slug] as const,
  adminSchedule: (slug: string, staffId: number) => ['admin-schedule', slug, staffId] as const,
  adminCustomers: (slug: string, query: string, page: number) => ['admin-customers', slug, query, page] as const,
  adminCustomer: (slug: string, customerId: number) => ['admin-customer', slug, customerId] as const,
  adminStats: (slug: string, from: string, to: string) => ['admin-stats', slug, from, to] as const,
  adminBilling: (slug: string) => ['admin-billing', slug] as const,
};

export function useBusiness(slug: string) {
  return useQuery({ queryKey: queryKeys.business(slug), queryFn: () => api.business(slug), enabled: Boolean(slug) });
}

export function useServices(slug: string) {
  return useQuery({ queryKey: queryKeys.services(slug), queryFn: () => api.services(slug), enabled: Boolean(slug) });
}

export function useStaff(slug: string, serviceId: number) {
  return useQuery({ queryKey: queryKeys.staff(slug, serviceId), queryFn: () => api.staff(slug, serviceId), enabled: Boolean(slug && serviceId) });
}

export function useAvailableDates(slug: string, serviceId: number, staffId: number | null) {
  return useQuery({ queryKey: queryKeys.dates(slug, serviceId, staffId), queryFn: () => api.availableDates(slug, serviceId, staffId), enabled: Boolean(slug && serviceId) });
}

export function useSlots(slug: string, serviceId: number, staffId: number | null, date: string) {
  return useQuery({ queryKey: queryKeys.slots(slug, serviceId, staffId, date), queryFn: () => api.slots(slug, serviceId, staffId, date), enabled: Boolean(slug && serviceId && date) });
}

export function useMyBookings(slug: string) {
  return useQuery({ queryKey: queryKeys.bookings(slug), queryFn: () => api.myBookings(slug), enabled: Boolean(slug) });
}

export function useMe(slug: string) {
  return useQuery({ queryKey: queryKeys.me(slug), queryFn: () => api.me(slug), enabled: Boolean(slug) });
}

export function useCreateBooking(slug: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateBookingBody) => api.createBooking(slug, body),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.bookings(slug) }),
  });
}

export function useCancelBooking(slug: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (bookingId: number) => api.cancelBooking(slug, bookingId),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.bookings(slug) }),
  });
}

export function useUpdateMe(slug: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateProfileBody) => api.updateMe(slug, body),
    onSuccess: (profile) => client.setQueryData(queryKeys.me(slug), profile),
  });
}

export function useAdminBookings(slug: string, from: string, to: string, staffId: number | null, status: string | null, page = 1) {
  return useQuery({ queryKey: queryKeys.adminBookings(slug, from, to, staffId, status, page), queryFn: () => api.adminBookings(slug, { date_from: from, date_to: to, staff_id: staffId ?? undefined, status: status ?? undefined, page }), enabled: Boolean(slug && from && to) });
}

export function useAdminServices(slug: string) {
  return useQuery({ queryKey: queryKeys.adminServices(slug), queryFn: () => api.adminServices(slug), enabled: Boolean(slug) });
}

export function useAdminStaff(slug: string) {
  return useQuery({ queryKey: queryKeys.adminStaff(slug), queryFn: () => api.adminStaff(slug), enabled: Boolean(slug) });
}

export function useAdminSchedule(slug: string, staffId: number | null) {
  return useQuery({ queryKey: queryKeys.adminSchedule(slug, staffId ?? 0), queryFn: () => api.adminSchedule(slug, staffId ?? 0), enabled: Boolean(slug && staffId) });
}

export function useAdminCustomers(slug: string, query: string, page: number) {
  return useQuery({ queryKey: queryKeys.adminCustomers(slug, query, page), queryFn: () => api.adminCustomers(slug, query, page), enabled: Boolean(slug) });
}

export function useAdminCustomer(slug: string, customerId: number | null) {
  return useQuery({ queryKey: queryKeys.adminCustomer(slug, customerId ?? 0), queryFn: () => api.adminCustomer(slug, customerId ?? 0), enabled: Boolean(slug && customerId) });
}

export function useAdminStats(slug: string, from: string, to: string) {
  return useQuery({ queryKey: queryKeys.adminStats(slug, from, to), queryFn: () => api.adminStats(slug, from, to), enabled: Boolean(slug && from && to) });
}

export function useAdminBilling(slug: string) {
  return useQuery({ queryKey: queryKeys.adminBilling(slug), queryFn: () => api.adminBilling(slug), enabled: Boolean(slug) });
}

function useAdminMutation<TData, TVariables>(mutationFn: (variables: TVariables) => Promise<TData>, slug: string) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: ['admin-bookings', slug] }),
      client.invalidateQueries({ queryKey: ['admin-services', slug] }),
      client.invalidateQueries({ queryKey: ['admin-staff', slug] }),
      client.invalidateQueries({ queryKey: ['admin-schedule', slug] }),
      client.invalidateQueries({ queryKey: ['admin-customers', slug] }),
      client.invalidateQueries({ queryKey: ['admin-customer', slug] }),
      client.invalidateQueries({ queryKey: ['admin-stats', slug] }),
      client.invalidateQueries({ queryKey: ['admin-billing', slug] }),
    ]);
  } });
}

export function useAdminStatusMutation(slug: string) {
  return useAdminMutation((value: { id: number; status: 'done' | 'no_show' | 'cancelled'; reason?: string }) => api.adminUpdateBookingStatus(slug, value.id, value), slug);
}
export function useAdminServiceCreate(slug: string) {
  return useAdminMutation((body: { name: string; price: number; duration_min: number }) => api.adminCreateService(slug, body), slug);
}
export function useAdminServiceUpdate(slug: string) {
  return useAdminMutation((value: { id: number; body: Partial<{ name: string; price: number; duration_min: number; is_active: boolean }> }) => api.adminUpdateService(slug, value.id, value.body), slug);
}
export function useAdminStaffCreate(slug: string) {
  return useAdminMutation((body: { name: string; service_ids: number[] }) => api.adminCreateStaff(slug, body), slug);
}
export function useAdminStaffUpdate(slug: string) {
  return useAdminMutation((value: { id: number; body: { name?: string; is_active?: boolean; service_ids?: number[] } }) => api.adminUpdateStaff(slug, value.id, value.body), slug);
}
export function useAdminScheduleUpdate(slug: string, staffId: number) {
  return useAdminMutation((hours: AdminSchedule['hours']) => api.adminReplaceSchedule(slug, staffId, hours), slug);
}
export function useAdminDayOffCreate(slug: string, staffId: number) {
  return useAdminMutation((body: { date: string; reason?: string }) => api.adminAddDayOff(slug, staffId, body), slug);
}
export function useAdminDayOffDelete(slug: string) {
  return useAdminMutation((id: number) => api.adminDeleteDayOff(slug, id), slug);
}
