import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { repositories } from '@/data';
import { AppError } from '@/data/errors';
import { loadWelcomeDone, saveWelcomeDone } from '@/lib/preferences';
import { queryKeys } from '@/lib/query-keys';
import { useAuthStore } from '@/stores/auth-store';
import type { SignUpInput, SocialProvider } from '@/types/domain';

/** Loads the stored session and device flags once, then keeps the auth store in sync with the backend. */
export function useAuthSessionSync() {
  const setSession = useAuthStore((state) => state.setSession);
  const setWelcomeDone = useAuthStore((state) => state.setWelcomeDone);
  useEffect(() => {
    let active = true;
    repositories.auth
      .getSession()
      .then((session) => active && setSession(session))
      .catch(() => active && setSession(null));
    loadWelcomeDone().then((done) => active && setWelcomeDone(done));
    const unsubscribe = repositories.auth.onSessionChange(setSession);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [setSession, setWelcomeDone]);
}

/** Remembers that this device has been past the sign-in screen, so it is not shown on every launch. */
export function useFinishWelcome() {
  const setWelcomeDone = useAuthStore((state) => state.setWelcomeDone);
  return () => {
    setWelcomeDone(true);
    saveWelcomeDone();
  };
}

export function useSignIn() {
  const finishWelcome = useFinishWelcome();
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      repositories.auth.signIn(email, password),
    onSuccess: finishWelcome,
  });
}

/** Admin login: signs in, then refuses accounts that are not the salon admin. */
export function useAdminSignIn() {
  return useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const session = await repositories.auth.signIn(email, password);
      if (!session.isAdmin) {
        await repositories.auth.signOut();
        throw new AppError('NOT_ADMIN');
      }
      return session;
    },
  });
}

export function useSignUp() {
  const finishWelcome = useFinishWelcome();
  return useMutation({
    mutationFn: (input: SignUpInput) => repositories.auth.signUp(input),
    onSuccess: finishWelcome,
  });
}

export function useSocialSignIn() {
  const finishWelcome = useFinishWelcome();
  return useMutation({
    mutationFn: (provider: SocialProvider) => repositories.auth.signInWithProvider(provider),
    onSuccess: (session) => {
      if (session) finishWelcome();
    },
  });
}

export function useRequestPasswordReset() {
  return useMutation({ mutationFn: (email: string) => repositories.auth.requestPasswordReset(email) });
}

export function useCompleteAuthLink() {
  return useMutation({ mutationFn: (url: string) => repositories.auth.completeAuthLink(url) });
}

export function useUpdatePassword() {
  return useMutation({ mutationFn: (password: string) => repositories.auth.updatePassword(password) });
}

export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => repositories.auth.signOut(),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: queryKeys.allAppointments });
      queryClient.removeQueries({ queryKey: queryKeys.blockedSlots });
      queryClient.removeQueries({ queryKey: queryKeys.allMyBookings });
    },
  });
}
