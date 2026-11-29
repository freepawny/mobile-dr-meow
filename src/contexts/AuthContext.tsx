/**
 * @file Context global untuk status autentikasi dan sesi akun internal DR. MEOWW.
 * @layer Contexts
 */

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { clearSession, getSession, saveSession } from '@/services/secureStorage';
import type { AuthSession } from '@/types';

/** Nilai kontrak AuthContext untuk seluruh komponen dan route guard. */
export interface AuthContextValue {
  session: AuthSession | null;
  isLoading: boolean;
  setActiveSession: (nextSession: AuthSession) => Promise<boolean>;
  signOutLocal: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Provider status autentikasi global yang memulihkan sesi secara aman saat cold start.
 * @param props Properti children pembungkus pohon komponen.
 * @returns Elemen React Provider untuk AuthContext.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;

    const hydrateSession = async () => {
      const stored = await getSession();
      if (!isMounted) {
        return;
      }
      if (stored && stored.keepLoggedIn) {
        setSession(stored);
      } else if (stored && !stored.keepLoggedIn) {
        await clearSession();
        if (isMounted) {
          setSession(null);
        }
      }
      if (isMounted) {
        setIsLoading(false);
      }
    };

    void hydrateSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const setActiveSession = useCallback(async (nextSession: AuthSession): Promise<boolean> => {
    const saved = await saveSession(nextSession);
    if (!saved) {
      return false;
    }
    setSession(nextSession);
    return true;
  }, []);

  const signOutLocal = useCallback(async (): Promise<void> => {
    await clearSession();
    setSession(null);
  }, []);

  return (
    <AuthContext.Provider value={{ session, isLoading, setActiveSession, signOutLocal }}>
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
