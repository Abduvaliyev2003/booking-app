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
