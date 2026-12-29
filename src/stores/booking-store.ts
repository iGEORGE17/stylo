import { create } from 'zustand';

import type { BookingReceipt, DateKey, Minutes } from '@/types/domain';

interface CustomerDraft {
  customerName: string;
  customerPhone: string;
  notes: string;
}

interface BookingState extends CustomerDraft {
  serviceId: string | null;
  date: DateKey | null;
  startMinutes: Minutes | null;
  lastBooking: BookingReceipt | null;
  /** Set when a signed-out customer starts booking, so the booking resumes after sign-in. */
  resumeAfterSignIn: boolean;
  setResumeAfterSignIn: (resume: boolean) => void;
  selectService: (serviceId: string) => void;
  selectDate: (date: DateKey) => void;
  selectTime: (startMinutes: Minutes | null) => void;
  updateCustomer: (draft: Partial<CustomerDraft>) => void;
  completeBooking: (receipt: BookingReceipt) => void;
  reset: () => void;
}

const emptyDraft = {
  serviceId: null,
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
  selectService: (serviceId) => {
    if (get().serviceId === serviceId) return;
    set({ serviceId, date: null, startMinutes: null });
  },
  selectDate: (date) => {
    if (get().date === date) return;
    set({ date, startMinutes: null });
  },
  selectTime: (startMinutes) => set({ startMinutes }),
  updateCustomer: (draft) => set(draft),
  completeBooking: (receipt) => set({ ...emptyDraft, lastBooking: receipt }),
  reset: () => set({ ...emptyDraft, lastBooking: null, resumeAfterSignIn: false }),
}));
