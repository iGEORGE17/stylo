import { create } from 'zustand';

import { toggleServiceId } from '@/features/bookings/selection';
import type { BookingReceipt, DateKey, Minutes } from '@/types/domain';

interface CustomerDraft {
  customerName: string;
  customerPhone: string;
  notes: string;
}

interface BookingState extends CustomerDraft {
  /** The chosen services, in the order they will be done. */
  serviceIds: string[];
  date: DateKey | null;
  startMinutes: Minutes | null;
  lastBooking: BookingReceipt | null;
  /** Set when a signed-out customer starts booking, so the booking resumes after sign-in. */
  resumeAfterSignIn: boolean;
  setResumeAfterSignIn: (resume: boolean) => void;
  /** Adds or removes a service. Changing the services clears the chosen time, which may no longer fit. */
  toggleService: (serviceId: string) => void;
  selectDate: (date: DateKey) => void;
  selectTime: (startMinutes: Minutes | null) => void;
  updateCustomer: (draft: Partial<CustomerDraft>) => void;
  completeBooking: (receipt: BookingReceipt) => void;
  reset: () => void;
}

const emptyDraft = {
  serviceIds: [] as string[],
  date: null,
  startMinutes: null,
  customerName: '',
  customerPhone: '',
  notes: '',
};

/** Local state for the in-progress booking. Server data lives in TanStack Query. */
export const useBookingStore = create<BookingState>()((set, get) => ({
  ...emptyDraft,
  lastBooking: null,
  resumeAfterSignIn: false,
  setResumeAfterSignIn: (resumeAfterSignIn) => set({ resumeAfterSignIn }),
  toggleService: (serviceId) => set({ serviceIds: toggleServiceId(get().serviceIds, serviceId), startMinutes: null }),
  selectDate: (date) => {
    if (get().date === date) return;
    set({ date, startMinutes: null });
  },
  selectTime: (startMinutes) => set({ startMinutes }),
  updateCustomer: (draft) => set(draft),
  completeBooking: (receipt) => set({ ...emptyDraft, lastBooking: receipt }),
  reset: () => set({ ...emptyDraft, lastBooking: null, resumeAfterSignIn: false }),
}));
