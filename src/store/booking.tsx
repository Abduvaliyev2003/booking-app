import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Service } from '../api/types';

export interface BookingSelection {
  service: Service | null;
  staffId: number | null;
  date: string | null;
  slot: string | null;
  bookingId: number | null;
  setService: (service: Service) => void;
  setStaff: (staffId: number | null) => void;
  setDate: (date: string) => void;
  setSlot: (slot: string | null, staffId?: number) => void;
  setBookingId: (id: number) => void;
  reset: () => void;
}

const BookingContext = createContext<BookingSelection | null>(null);

export function BookingProvider({ children }: { children: ReactNode }) {
  const [service, setServiceState] = useState<Service | null>(null);
  const [staffId, setStaffId] = useState<number | null>(null);
  const [date, setDateState] = useState<string | null>(null);
  const [slot, setSlotState] = useState<string | null>(null);
  const [bookingId, setBookingIdState] = useState<number | null>(null);
  const value = useMemo<BookingSelection>(() => ({
    service, staffId, date, slot, bookingId,
    setService: (next) => { setServiceState(next); setStaffId(null); setDateState(null); setSlotState(null); setBookingIdState(null); },
    setStaff: (next) => { setStaffId(next); setDateState(null); setSlotState(null); },
    setDate: (next) => { setDateState(next); setSlotState(null); },
    setSlot: (next, selectedStaffId) => { setSlotState(next); if (selectedStaffId !== undefined) setStaffId(selectedStaffId); },
    setBookingId: setBookingIdState,
    reset: () => { setServiceState(null); setStaffId(null); setDateState(null); setSlotState(null); setBookingIdState(null); },
  }), [service, staffId, date, slot, bookingId]);
  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>;
}

export function useBookingSelection(): BookingSelection {
  const context = useContext(BookingContext);
  if (!context) throw new Error('BookingProvider is missing');
  return context;
}
