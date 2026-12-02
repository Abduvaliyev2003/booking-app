import type {
  ApiErrorPayload, AvailableDates, Business, CancelledBooking, CreateBookingBody,
  CreatedBooking, CustomerProfile, MyBooking, Service, Staff, SlotsResponse, UpdateProfileBody,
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
const mockProfile: CustomerProfile = { id: 42, name: 'Mini App mijoz', phone: null, language: 'uz' };
let mockBookingSequence = 101;
const mockBookings: MyBooking[] = [];
const cancelledMockSlots = new Set<string>();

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
};

export const isMockMode = USE_MOCK;
