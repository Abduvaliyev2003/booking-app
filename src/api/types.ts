export interface ApiErrorPayload {
  error: { code: string; message: string };
}

export interface Business {
  id: number;
  name: string;
  phone: string;
  address: string | null;
  timezone: string;
  language_default: 'uz' | 'ru' | string;
}

export interface Service {
  id: number;
  name: string;
  price: string | number;
  duration_min: number;
}

export interface Staff {
  id: number;
  name: string;
  photo_url: string | null;
}

export interface AvailableDates {
  dates: string[];
}

export interface Slot {
  start: string;
  staff_id: number;
}

export interface SlotsResponse {
  slots: Slot[];
}

export interface Booking {
  id: number;
  service: string;
  staff: string;
  start: string;
  end: string;
  price: string | number;
  status: 'pending' | 'confirmed' | 'cancelled' | 'done' | 'no_show' | string;
}

export interface MyBooking extends Booking {
  can_cancel: boolean;
}

export interface CreatedBooking extends Booking {}

export interface CustomerProfile {
  id: number;
  name: string;
  phone: string | null;
  language: 'uz' | 'ru' | string;
  role: 'customer' | 'admin' | 'owner';
}

export interface CreateBookingBody {
  service_id: number;
  staff_id: number | null;
  start: string;
}

export interface UpdateProfileBody {
  language?: 'uz' | 'ru';
  phone?: string;
}

export interface CancelledBooking {
  id: number;
  status: 'cancelled';
}

export interface AdminService extends Service { is_active: boolean }
export interface AdminStaff { id: number; name: string; is_active: boolean; service_ids: number[] }
export interface AdminBookingCustomer { id: number; name: string; phone: string | null }
export interface AdminBooking {
  id: number; customer: AdminBookingCustomer; service: string; staff: string;
  start: string; end: string; price: string | number;
  status: 'pending' | 'confirmed' | 'cancelled' | 'done' | 'no_show';
}
export interface AdminBookingsPage { items: AdminBooking[]; total: number }
export interface AdminHour { weekday: number; start_time: string; end_time: string }
export interface AdminDayOff { id: number; date: string; reason: string | null }
export interface AdminSchedule { hours: AdminHour[]; days_off: AdminDayOff[] }
export interface AdminCustomer {
  id: number; name: string; phone: string | null; visits: number; no_shows: number; last_visit: string | null;
}
export interface AdminCustomersPage { items: AdminCustomer[]; total: number }
export interface AdminCustomerDetail extends AdminCustomer {
  bookings: Array<Omit<AdminBooking, 'customer'>>;
}
export interface AdminStatGroup { name: string; count: number; revenue: string | number }
export interface AdminDayStat { date: string; count: number; revenue: string | number }
export interface AdminStats {
  bookings_total: number; bookings_by_status: Record<string, number>; revenue: string | number;
  top_services: AdminStatGroup[]; by_staff: AdminStatGroup[]; by_day: AdminDayStat[]; no_show_rate: number;
}
export interface AdminBilling {
  plan: { id: number | null; name: string }; ends_at: string | null;
  usage: { bookings: number; staff: number; broadcasts: number };
  limits: { bookings: number | null; staff: number | null; broadcasts: number | null };
}
