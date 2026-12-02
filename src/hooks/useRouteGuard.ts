/**
 * @file Custom hook proteksi akses rute grup internal berdasarkan sesi JWT, role, dan cabang.
 * @layer Hooks
 */

import { useSegments, type Href } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import type { AuthSession, InternalRole } from '@/types';

/** Hasil evaluasi akses rute internal untuk layout atau layar terproteksi. */
export interface UseRouteGuardResult {
  isChecking: boolean;
  isAuthorized: boolean;
  redirectHref: Href | null;
  session: AuthSession | null;
}

/**
 * Memeriksa apakah pengguna memiliki sesi internal yang sah untuk rute saat ini.
 * @param allowedRoles Daftar role opsional jika rute dibatasi untuk peran tertentu.
 * @returns Status pemeriksaan, status otorisasi, target redirect, dan sesi aktif.
 */
export function useRouteGuard(allowedRoles?: readonly InternalRole[]): UseRouteGuardResult {
  const { session, isLoading } = useAuth();
  const segments = useSegments();

  if (isLoading) {
    return {
      isChecking: true,
      isAuthorized: false,
      redirectHref: null,
      session: null,
    };
  }

  const segmentList: readonly string[] = segments;
  const inInternalGroup = segmentList[0] === '(internal)';
  const isLoginRoute = inInternalGroup && segmentList[1] === 'login';

  const hasValidSession =
    session !== null &&
    (session.role === 'driver' || session.role === 'staff') &&
    (session.branchId === 'sukun' || session.branchId === 'pakis');

  const isRoleAllowed =
    !allowedRoles || (session !== null && allowedRoles.includes(session.role));

  if (isLoginRoute) {
    return {
      isChecking: false,
      isAuthorized: true,
      redirectHref: null,
      session,
    };
  }

  if (inInternalGroup && !isLoginRoute) {
    if (!hasValidSession || !isRoleAllowed) {
      return {
        isChecking: false,
        isAuthorized: false,
        redirectHref: '/(internal)/login',
        session: null,
      };
    }
    return {
      isChecking: false,
      isAuthorized: true,
      redirectHref: null,
      session,
    };
  }

  return {
    isChecking: false,
    isAuthorized: true,
    redirectHref: null,
    session,
  };
}
