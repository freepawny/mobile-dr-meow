/**
 * @file Context global untuk status autentikasi, validasi cold start, dan sinkronisasi sesi internal DR. MEOWW.
 * @layer Contexts
 */

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { setUnauthorizedHandler } from '@/services/apiClient';
import {
  revalidateActiveSession,
  revalidateColdStartSession,
  signInInternal,
  signOutInternal,
  type SignInParams,
} from '@/services/authService';
import { saveSession } from '@/services/secureStorage';
import { supabase } from '@/services/supabaseClient';
import type { ApiResponse, AuthSession } from '@/types';

/** Nilai kontrak AuthContext untuk seluruh komponen, layar, dan route guard. */
export interface AuthContextValue {
  session: AuthSession | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signIn: (params: SignInParams) => Promise<ApiResponse<AuthSession>>;
  signOut: () => Promise<void>;
  revalidateSession: (signal?: AbortSignal) => Promise<boolean>;
  setActiveSession: (nextSession: AuthSession) => Promise<boolean>;
  signOutLocal: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Provider status autentikasi global yang memvalidasi sesi secara aman saat cold start.
 * @param props Properti children pembungkus pohon komponen.
 * @returns Elemen React Provider untuk AuthContext.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    const hydrateSession = async () => {
      const result = await revalidateColdStartSession(controller.signal);
      if (!isMounted) {
        return;
      }

      if (result.ok) {
        setSession(result.data);
        setAuthError(null);
      } else if (result.error.code !== 'REQUEST_ABORTED') {
        setSession(null);
        setAuthError(result.error.message);
      }
      setIsLoading(false);
    };

    void hydrateSession();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, sbSession) => {
      if (event === 'SIGNED_OUT') {
        setSession(null);
        return;
      }

      if (event === 'TOKEN_REFRESHED' && sbSession?.access_token && sbSession.refresh_token) {
        setSession((prev) => {
          if (!prev) {
            return null;
          }
          const updated: AuthSession = {
            ...prev,
            accessToken: sbSession.access_token,
            refreshToken: sbSession.refresh_token,
          };
          void saveSession(updated);
          return updated;
        });
      }
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setSession(null);
      setAuthError('Sesi berakhir atau tidak sah. Silakan login kembali.');
    });

    return () => {
      setUnauthorizedHandler(null);
    };
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const signIn = useCallback(async (params: SignInParams): Promise<ApiResponse<AuthSession>> => {
    setAuthError(null);
    const result = await signInInternal(params);
    if (result.ok) {
      setSession(result.data);
      return result;
    }
    setAuthError(result.error.message);
    return result;
  }, []);

  const setActiveSession = useCallback(async (nextSession: AuthSession): Promise<boolean> => {
    const saved = await saveSession(nextSession);
    if (!saved) {
      return false;
    }
    setSession(nextSession);
    setAuthError(null);
    return true;
  }, []);

  const signOutLocal = useCallback(async (): Promise<void> => {
    await signOutInternal();
    setSession(null);
    setAuthError(null);
  }, []);

  const signOut = useCallback(async (): Promise<void> => {
    await signOutInternal();
    setSession(null);
    setAuthError(null);
  }, []);

  const revalidateSession = useCallback(async (signal?: AbortSignal): Promise<boolean> => {
    const result = await revalidateActiveSession(signal);
    if (result.ok) {
      setSession(result.data);
      return Boolean(result.data);
    }
    if (result.error.code !== 'REQUEST_ABORTED') {
      setSession(null);
      setAuthError(result.error.message);
    }
    return false;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        isLoading,
        isAuthenticated: session !== null,
        authError,
        clearAuthError,
        signIn,
        signOut,
        revalidateSession,
        setActiveSession,
        signOutLocal,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook untuk mengakses status sesi autentikasi internal dari komponen atau route guard.
 * @returns Nilai AuthContextValue yang aktif.
 * @throws Error jika dipanggil di luar AuthProvider.
 */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus dipanggil di dalam AuthProvider');
  }
  return ctx;
}
