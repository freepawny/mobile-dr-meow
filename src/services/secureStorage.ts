/**
 * @file Penyimpanan terenkripsi berbasis expo-secure-store untuk sesi autentikasi internal.
 * @layer Services
 */

import * as SecureStore from 'expo-secure-store';
import { SECURE_KEYS } from '@/constants/config';
import type { AuthSession } from '@/types';

/**
 * Memvalidasi bentuk objek AuthSession yang dibaca dari SecureStore.
 * @param raw Data mentah hasil JSON.parse.
 * @returns Objek AuthSession yang sah atau null jika tidak valid.
 */
function parseAuthSession(raw: unknown): AuthSession | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }
  const candidate = raw as Record<string, unknown>;
  const hasValidRole = candidate.role === 'driver' || candidate.role === 'staff';
  const hasValidBranch = candidate.branchId === 'sukun' || candidate.branchId === 'pakis';
  if (
    typeof candidate.accessToken !== 'string' ||
    typeof candidate.refreshToken !== 'string' ||
    typeof candidate.userId !== 'string' ||
    !hasValidRole ||
    !hasValidBranch ||
    typeof candidate.keepLoggedIn !== 'boolean'
  ) {
    return null;
  }
  return {
    accessToken: candidate.accessToken,
    refreshToken: candidate.refreshToken,
    userId: candidate.userId,
    role: candidate.role as AuthSession['role'],
    branchId: candidate.branchId as AuthSession['branchId'],
    keepLoggedIn: candidate.keepLoggedIn,
  };
}

/**
 * Menyimpan sesi autentikasi internal ke Android Keystore / iOS Keychain tanpa fallback AsyncStorage.
 * @param session Objek sesi aktif yang akan dienkripsi.
 * @returns True jika penyimpanan berhasil, false jika akses perangkat keras gagal.
 */
export async function saveSession(session: AuthSession): Promise<boolean> {
  try {
    await SecureStore.setItemAsync(SECURE_KEYS.AUTH_SESSION, JSON.stringify(session));
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal mengakses SecureStore';
    console.error('[secureStorage.saveSession]', message);
    return false;
  }
}

/**
 * Mengambil dan memvalidasi sesi autentikasi internal dari SecureStore.
 * @returns Objek AuthSession yang valid atau null jika belum login / gagal dibaca.
 */
export async function getSession(): Promise<AuthSession | null> {
  try {
    const raw = await SecureStore.getItemAsync(SECURE_KEYS.AUTH_SESSION);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    return parseAuthSession(parsed);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal membaca sesi terenkripsi';
    console.error('[secureStorage.getSession]', message);
    return null;
  }
}

/**
 * Menghapus seluruh data sesi autentikasi internal dari SecureStore saat logout.
 * @returns True jika penghapusan selesai tanpa error.
 */
export async function clearSession(): Promise<boolean> {
  try {
    await SecureStore.deleteItemAsync(SECURE_KEYS.AUTH_SESSION);
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal menghapus sesi terenkripsi';
    console.error('[secureStorage.clearSession]', message);
    return false;
  }
}

/**
 * Adapter storage untuk Supabase client agar token sesi disimpan aman di SecureStore.
 */
export const ExpoSecureStoreAdapter = {
  /**
   * Mengambil item terenkripsi berdasarkan key.
   * @param key Nama kunci penyimpanan.
   * @returns Nilai string tersimpan atau null.
   */
  getItem: async (key: string): Promise<string | null> => {
    try {
      return await SecureStore.getItemAsync(`${SECURE_KEYS.SUPABASE_SESSION_PREFIX}${key}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal membaca item SecureStore';
      console.error('[secureStorage.ExpoSecureStoreAdapter.getItem]', message);
      return null;
    }
  },
  /**
   * Menyimpan item terenkripsi berdasarkan key.
   * @param key Nama kunci penyimpanan.
   * @param value Nilai string yang akan disimpan.
   */
  setItem: async (key: string, value: string): Promise<void> => {
    try {
      await SecureStore.setItemAsync(`${SECURE_KEYS.SUPABASE_SESSION_PREFIX}${key}`, value);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menulis item SecureStore';
      console.error('[secureStorage.ExpoSecureStoreAdapter.setItem]', message);
    }
  },
  /**
   * Menghapus item terenkripsi berdasarkan key.
   * @param key Nama kunci penyimpanan.
   */
  removeItem: async (key: string): Promise<void> => {
    try {
      await SecureStore.deleteItemAsync(`${SECURE_KEYS.SUPABASE_SESSION_PREFIX}${key}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menghapus item SecureStore';
      console.error('[secureStorage.ExpoSecureStoreAdapter.removeItem]', message);
    }
  },
};
