import type {
  ApiErrorPayload, AvailableDates, Business, CancelledBooking, CreateBookingBody,
  CreatedBooking, CustomerProfile, MyBooking, Service, Staff, SlotsResponse, UpdateProfileBody,
  AdminService, AdminStaff, AdminBooking, AdminBookingsPage, AdminSchedule, AdminCustomer,
  AdminCustomersPage, AdminCustomerDetail, AdminStats, AdminBilling,
} from './types';
import { getInitData } from '../telegram/webapp';
import { addMinutesPreservingOffset } from '../utils/date';

const API_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, '') ?? '';
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

async function request<T>(slug: string, path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  const headers = new Headers(init.headers);
  headers.set('Authorization', `tma ${getInitData()}`);
  headers.set('X-Business-Slug', slug);
  if (init.body) headers.set('Content-Type', 'application/json');
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers,
    });
  } catch {
    throw new ApiError('network_error', 'network_error', 0);
  }

  if (!response.ok) {
    let payload: ApiErrorPayload | undefined;
    try {
      payload = await response.json() as ApiErrorPayload;
    } catch {
      // Ignore non-JSON gateway errors; never include response/request headers in logs.
    }
    throw new ApiError(payload?.error?.code ?? 'request_failed', payload?.error?.message ?? 'request_failed', response.status);
  }
  return response.json() as Promise<T>;
}

function localDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function dateKeyInTimezone(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const get = (type: string): string => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function addLocalDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function mockSlot(date: string, hour: number, minute: number): string {
  return `${date}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00+05:00`;
}

const mockBusiness: Business = {
  id: 1, name: 'Samarqand Clinic', phone: '+998 66 000 00 00', address: 'Registon ko‘chasi, 12',
  timezone: 'Asia/Tashkent', language_default: 'uz',
};
const mockServices: Service[] = [
  { id: 1, name: 'Konsultatsiya', price: 120000, duration_min: 30 },
  { id: 2, name: 'Terapevt qabuli', price: 180000, duration_min: 45 },
  { id: 3, name: 'Laboratoriya tahlili', price: 85000, duration_min: 20 },
];
const mockStaff: Staff[] = [
  { id: 4, name: 'Dr. Malika Karimova', photo_url: null },
  { id: 5, name: 'Dr. Aziz Rahimov', photo_url: null },
];
const mockProfile: CustomerProfile = { id: 42, name: 'Mini App mijoz', phone: null, language: 'uz', role: 'owner' };
let mockBookingSequence = 101;
const mockBookings: MyBooking[] = [];
const cancelledMockSlots = new Set<string>();
const mockAdminServices: AdminService[] = mockServices.map((item) => ({ ...item, is_active: true }));
const mockAdminStaff: AdminStaff[] = [
  { id: 4, name: mockStaff[0].name, is_active: true, service_ids: [1, 2] },
  { id: 5, name: mockStaff[1].name, is_active: true, service_ids: [1, 2, 3] },
];
const mockAdminBookings: AdminBooking[] = [
  { id: 201, customer: { id: 71, name: 'Dilnoza Karimova', phone: '+998901112233' }, service: mockServices[0].name,
    staff: mockStaff[0].name, start: mockSlot(dateKeyInTimezone(new Date(), 'Asia/Tashkent'), 10, 0), end: mockSlot(dateKeyInTimezone(new Date(), 'Asia/Tashkent'), 10, 30), price: mockServices[0].price, status: 'confirmed' },
  { id: 202, customer: { id: 72, name: 'Javohir Saidov', phone: '+998935556677' }, service: mockServices[1].name,
    staff: mockStaff[1].name, start: mockSlot(dateKeyInTimezone(new Date(), 'Asia/Tashkent'), 11, 0), end: mockSlot(dateKeyInTimezone(new Date(), 'Asia/Tashkent'), 11, 45), price: mockServices[1].price, status: 'confirmed' },
];
const mockSchedule = new Map<number, AdminSchedule>([
  [4, { hours: [0, 1, 2, 3, 4, 5].map((weekday) => ({ weekday, start_time: '09:00:00', end_time: '18:00:00' })), days_off: [] }],
  [5, { hours: [0, 1, 2, 3, 4].map((weekday) => ({ weekday, start_time: '10:00:00', end_time: '19:00:00' })), days_off: [] }],
]);
let mockBroadcastCount = 0;

async function mockDelay<T>(value: T): Promise<T> {
  await new Promise((resolve) => window.setTimeout(resolve, 180));
  return value;
}

export const api = {
  business(slug: string): Promise<Business> {
    return USE_MOCK ? mockDelay(mockBusiness) : request(slug, '/api/business');
  },
  services(slug: string): Promise<Service[]> {
    return USE_MOCK ? mockDelay(mockServices) : request(slug, '/api/services');
  },
  async staff(slug: string, serviceId: number): Promise<Staff[]> {
    if (USE_MOCK) return mockDelay(mockStaff.slice(0, serviceId === 3 ? 1 : mockStaff.length));
    return request(slug, `/api/staff?service_id=${serviceId}`);
  },
  async availableDates(slug: string, serviceId: number, staffId: number | null): Promise<AvailableDates> {
    if (!USE_MOCK) {
      const params = new URLSearchParams({ service_id: String(serviceId) });
      if (staffId !== null) params.set('staff_id', String(staffId));
      return request(slug, `/api/available-dates?${params}`);
    }
    const dates = Array.from({ length: 14 }, (_, index) => localDateKey(addLocalDays(new Date(), index + 1)));
    return mockDelay({ dates });
  },
  async slots(slug: string, serviceId: number, staffId: number | null, date: string): Promise<SlotsResponse> {
    if (!USE_MOCK) {
      const params = new URLSearchParams({ service_id: String(serviceId), date });
      if (staffId !== null) params.set('staff_id', String(staffId));
      return request(slug, `/api/slots?${params}`);
    }
    const starts = [mockSlot(date, 9, 0), mockSlot(date, 10, 30), mockSlot(date, 12, 0), mockSlot(date, 14, 0), mockSlot(date, 15, 30), mockSlot(date, 17, 0)];
    return mockDelay({ slots: starts.filter((start) => !cancelledMockSlots.has(start)).map((start, index) => ({
      start, staff_id: staffId ?? mockStaff[index % mockStaff.length].id,
    })) });
  },
  async createBooking(slug: string, body: CreateBookingBody): Promise<CreatedBooking> {
    if (!USE_MOCK) return request(slug, '/api/bookings', { method: 'POST', body: JSON.stringify(body) });
    if (mockBookings.some((booking) => booking.start === body.start && booking.status === 'confirmed')) {
      throw new ApiError('slot_taken', 'slot_taken', 409);
    }
    const service = mockServices.find((item) => item.id === body.service_id) ?? mockServices[0];
    const staff = mockStaff.find((item) => item.id === body.staff_id) ?? mockStaff[0];
    const slot = body.start;
    const booking: MyBooking = {
      id: mockBookingSequence++, service: service.name, staff: staff.name,
      start: slot, end: addMinutesPreservingOffset(slot, service.duration_min), price: service.price, status: 'confirmed', can_cancel: true,
    };
    mockBookings.unshift(booking);
    return mockDelay(booking);
  },
  async myBookings(slug: string): Promise<MyBooking[]> {
    return USE_MOCK ? mockDelay([...mockBookings]) : request(slug, '/api/bookings/my');
  },
  async cancelBooking(slug: string, bookingId: number): Promise<CancelledBooking> {
    if (!USE_MOCK) return request(slug, `/api/bookings/${bookingId}/cancel`, { method: 'POST' });
    const booking = mockBookings.find((item) => item.id === bookingId);
    if (booking) {
      booking.status = 'cancelled';
      cancelledMockSlots.add(booking.start);
    }
    return mockDelay({ id: bookingId, status: 'cancelled' });
  },
  async me(slug: string): Promise<CustomerProfile> {
    return USE_MOCK ? mockDelay({ ...mockProfile }) : request(slug, '/api/me');
  },
  async updateMe(slug: string, body: UpdateProfileBody): Promise<CustomerProfile> {
    if (!USE_MOCK) return request(slug, '/api/me', { method: 'PATCH', body: JSON.stringify(body) });
    if (body.phone) mockProfile.phone = body.phone;
    if (body.language) mockProfile.language = body.language;
    return mockDelay({ ...mockProfile });
  },
  async adminBookings(slug: string, filters: { date_from: string; date_to: string; staff_id?: number; status?: string; page?: number }): Promise<AdminBookingsPage> {
    if (!USE_MOCK) {
      const params = new URLSearchParams({ date_from: filters.date_from, date_to: filters.date_to, page: String(filters.page ?? 1) });
      if (filters.staff_id) params.set('staff_id', String(filters.staff_id));
      if (filters.status) params.set('status', filters.status);
      return request(slug, `/api/admin/bookings?${params}`);
    }
    const items = mockAdminBookings.filter((item) => item.start.slice(0, 10) >= filters.date_from && item.start.slice(0, 10) <= filters.date_to)
      .filter((item) => !filters.staff_id || mockAdminStaff.find((member) => member.name === item.staff)?.id === filters.staff_id)
      .filter((item) => !filters.status || item.status === filters.status).sort((a, b) => a.start.localeCompare(b.start));
    return mockDelay({ items, total: items.length });
  },
  async adminUpdateBookingStatus(slug: string, bookingId: number, body: { status: 'done' | 'no_show' | 'cancelled'; reason?: string }): Promise<{ id: number; status: string }> {
    if (!USE_MOCK) return request(slug, `/api/admin/bookings/${bookingId}/status`, { method: 'POST', body: JSON.stringify(body) });
    const booking = mockAdminBookings.find((item) => item.id === bookingId);
    if (!booking || (booking.status === 'done' || booking.status === 'cancelled')) throw new ApiError('validation_error', 'validation_error', 422);
    booking.status = body.status;
    return mockDelay({ id: bookingId, status: booking.status });
  },
  async adminServices(slug: string): Promise<AdminService[]> {
    return USE_MOCK ? mockDelay([...mockAdminServices]) : request(slug, '/api/admin/services');
  },
  async adminCreateService(slug: string, body: { name: string; price: number; duration_min: number }): Promise<AdminService> {
    if (!USE_MOCK) return request(slug, '/api/admin/services', { method: 'POST', body: JSON.stringify(body) });
    const row = { ...body, id: Math.max(0, ...mockAdminServices.map((item) => item.id)) + 1, is_active: true };
    mockAdminServices.push(row);
    return mockDelay(row);
  },
  async adminUpdateService(slug: string, serviceId: number, body: Partial<Pick<AdminService, 'name' | 'price' | 'duration_min' | 'is_active'>>): Promise<AdminService> {
    if (!USE_MOCK) return request(slug, `/api/admin/services/${serviceId}`, { method: 'PATCH', body: JSON.stringify(body) });
    const row = mockAdminServices.find((item) => item.id === serviceId);
    if (!row) throw new ApiError('not_found', 'not_found', 404);
    Object.assign(row, body);
    return mockDelay(row);
  },
  async adminStaff(slug: string): Promise<AdminStaff[]> {
    return USE_MOCK ? mockDelay([...mockAdminStaff]) : request(slug, '/api/admin/staff');
  },
  async adminCreateStaff(slug: string, body: { name: string; service_ids: number[] }): Promise<AdminStaff> {
    if (!USE_MOCK) return request(slug, '/api/admin/staff', { method: 'POST', body: JSON.stringify(body) });
    if (mockAdminStaff.filter((item) => item.is_active).length >= 1) throw new ApiError('limit_reached', 'limit_reached', 403);
    const row = { id: Math.max(0, ...mockAdminStaff.map((item) => item.id)) + 1, name: body.name, is_active: true, service_ids: body.service_ids };
    mockAdminStaff.push(row);
    mockSchedule.set(row.id, { hours: [], days_off: [] });
    return mockDelay(row);
  },
  async adminUpdateStaff(slug: string, staffId: number, body: { name?: string; is_active?: boolean; service_ids?: number[] }): Promise<AdminStaff> {
    if (!USE_MOCK) return request(slug, `/api/admin/staff/${staffId}`, { method: 'PATCH', body: JSON.stringify(body) });
    const row = mockAdminStaff.find((item) => item.id === staffId);
    if (!row) throw new ApiError('not_found', 'not_found', 404);
    if (body.is_active === true && !row.is_active && mockAdminStaff.filter((item) => item.is_active).length >= 1) throw new ApiError('limit_reached', 'limit_reached', 403);
    Object.assign(row, body);
    return mockDelay(row);
  },
  async adminSchedule(slug: string, staffId: number): Promise<AdminSchedule> {
    return USE_MOCK ? mockDelay(mockSchedule.get(staffId) ?? { hours: [], days_off: [] }) : request(slug, `/api/admin/staff/${staffId}/schedule`);
  },
  async adminReplaceSchedule(slug: string, staffId: number, hours: AdminSchedule['hours']): Promise<{ updated: number }> {
    if (!USE_MOCK) return request(slug, `/api/admin/staff/${staffId}/schedule`, { method: 'PUT', body: JSON.stringify({ hours }) });
    const current = mockSchedule.get(staffId) ?? { hours: [], days_off: [] };
    mockSchedule.set(staffId, { ...current, hours });
    return mockDelay({ updated: hours.length });
  },
  async adminAddDayOff(slug: string, staffId: number, body: { date: string; reason?: string }): Promise<{ date: string; reason: string | null }> {
    if (!USE_MOCK) return request(slug, `/api/admin/staff/${staffId}/days-off`, { method: 'POST', body: JSON.stringify(body) });
    const current = mockSchedule.get(staffId) ?? { hours: [], days_off: [] };
    const row = { id: Date.now(), date: body.date, reason: body.reason ?? null };
    mockSchedule.set(staffId, { ...current, days_off: [...current.days_off, row] });
    return mockDelay({ date: row.date, reason: row.reason });
  },
  async adminDeleteDayOff(slug: string, dayOffId: number): Promise<{ deleted: boolean }> {
    if (!USE_MOCK) return request(slug, `/api/admin/days-off/${dayOffId}`, { method: 'DELETE' });
    for (const [staffId, schedule] of mockSchedule) mockSchedule.set(staffId, { ...schedule, days_off: schedule.days_off.filter((row) => row.id !== dayOffId) });
    return mockDelay({ deleted: true });
  },
  async adminCustomers(slug: string, query: string, page = 1): Promise<AdminCustomersPage> {
    if (!USE_MOCK) {
      const params = new URLSearchParams({ page: String(page) });
      if (query) params.set('q', query);
      return request(slug, `/api/admin/customers?${params}`);
    }
    const grouped = new Map<number, AdminCustomer>();
    for (const booking of mockAdminBookings) {
      const row: AdminCustomer = grouped.get(booking.customer.id) ?? { id: booking.customer.id, name: booking.customer.name, phone: booking.customer.phone, visits: 0, no_shows: 0, last_visit: null };
      if (booking.status === 'done') { row.visits += 1; row.last_visit = booking.start; }
      if (booking.status === 'no_show') row.no_shows += 1;
      grouped.set(row.id, row);
    }
    const items = [...grouped.values()].filter((row) => !query || `${row.name} ${row.phone ?? ''}`.toLowerCase().includes(query.toLowerCase()));
    return mockDelay({ items: items.slice((page - 1) * 20, page * 20), total: items.length });
  },
  async adminCustomer(slug: string, customerId: number): Promise<AdminCustomerDetail> {
    if (!USE_MOCK) return request(slug, `/api/admin/customers/${customerId}`);
    const matching = mockAdminBookings.filter((row) => row.customer.id === customerId);
    const first = matching[0];
    if (!first) throw new ApiError('not_found', 'not_found', 404);
    const customer: AdminCustomer = {
      id: first.customer.id, name: first.customer.name, phone: first.customer.phone,
      visits: matching.filter((row) => row.status === 'done').length,
      no_shows: matching.filter((row) => row.status === 'no_show').length,
      last_visit: matching.find((row) => row.status === 'done')?.start ?? null,
    };
    const bookings = matching.map(({ customer: _customer, ...booking }) => booking);
    return mockDelay({ ...customer, bookings });
  },
  async adminStats(slug: string, dateFrom: string, dateTo: string): Promise<AdminStats> {
    if (!USE_MOCK) {
      const params = new URLSearchParams({ date_from: dateFrom, date_to: dateTo });
      return request(slug, `/api/admin/stats?${params}`);
    }
    const rows = mockAdminBookings.filter((item) => item.start.slice(0, 10) >= dateFrom && item.start.slice(0, 10) <= dateTo);
    const revenueRows = rows.filter((item) => item.status === 'done');
    const group = (field: 'service' | 'staff') => [...new Set(rows.map((row) => row[field]))].map((name) => {
      const matching = rows.filter((row) => row[field] === name);
      return { name, count: matching.length, revenue: matching.filter((row) => row.status === 'done').reduce((sum, row) => sum + Number(row.price), 0) };
    });
    const byDay = [...new Set(rows.map((row) => row.start.slice(0, 10)))].map((day) => {
      const matching = rows.filter((row) => row.start.slice(0, 10) === day);
      return { date: day, count: matching.length, revenue: matching.filter((row) => row.status === 'done').reduce((sum, row) => sum + Number(row.price), 0) };
    });
    const bookings_by_status = Object.fromEntries(['pending', 'confirmed', 'cancelled', 'done', 'no_show'].map((status) => [status, rows.filter((row) => row.status === status).length]));
    return mockDelay({ bookings_total: rows.length, bookings_by_status, revenue: revenueRows.reduce((sum, row) => sum + Number(row.price), 0),
      top_services: group('service').sort((a, b) => b.count - a.count), by_staff: group('staff'), by_day: byDay,
      no_show_rate: rows.length ? rows.filter((row) => row.status === 'no_show').length / rows.length : 0 });
  },
  async adminBilling(slug: string): Promise<AdminBilling> {
    return USE_MOCK ? mockDelay({ plan: { id: 1, name: 'Free' }, ends_at: null,
      usage: { bookings: mockAdminBookings.length, staff: mockAdminStaff.filter((item) => item.is_active).length, broadcasts: mockBroadcastCount },
      limits: { bookings: 50, staff: 1, broadcasts: 1 } }) : request(slug, '/api/admin/billing');
  },
};

export const isMockMode = USE_MOCK;
