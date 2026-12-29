import { create } from 'zustand';

import type { AuthSession } from '@/types/domain';

type AuthStatus = 'loading' | 'signed-in' | 'signed-out';

interface AuthState {
  status: AuthStatus;
  session: AuthSession | null;
  /** Whether this device has passed the sign-in screen once (signed in or chose "Continue as guest"). */
  welcomeDone: boolean | null;
  /** Set when an admin signs in, so Home forwards them to the dashboard once. */
  openAdminAfterSignIn: boolean;
  setOpenAdminAfterSignIn: (open: boolean) => void;
  setSession: (session: AuthSession | null) => void;
  setWelcomeDone: (done: boolean) => void;
}

/** Mirrors the session reported by the auth repository. Authorisation is enforced by the backend. */
export const useAuthStore = create<AuthState>()((set) => ({
  status: 'loading',
  session: null,
  welcomeDone: null,
  openAdminAfterSignIn: false,
  setOpenAdminAfterSignIn: (openAdminAfterSignIn) => set({ openAdminAfterSignIn }),
  setSession: (session) => set({ session, status: session ? 'signed-in' : 'signed-out' }),
  setWelcomeDone: (welcomeDone) => set({ welcomeDone }),
}));
