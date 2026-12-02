import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import type { CreateBookingBody, UpdateProfileBody } from './types';

export const queryKeys = {
  business: (slug: string) => ['business', slug] as const,
  services: (slug: string) => ['services', slug] as const,
  staff: (slug: string, serviceId: number) => ['staff', slug, serviceId] as const,
  dates: (slug: string, serviceId: number, staffId: number | null) => ['dates', slug, serviceId, staffId] as const,
  slots: (slug: string, serviceId: number, staffId: number | null, date: string) => ['slots', slug, serviceId, staffId, date] as const,
  bookings: (slug: string) => ['bookings', slug] as const,
  me: (slug: string) => ['me', slug] as const,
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
