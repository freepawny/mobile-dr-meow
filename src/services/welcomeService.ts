/**
 * @file Layanan penyimpanan non-sensitif untuk penanda layar Welcome Hero sudah pernah dibuka.
 * @layer Services
 */

import { STORAGE_KEYS } from '@/constants/config';
import { getStorageJson, setStorageJson } from '@/services/storageService';

/**
 * Memvalidasi bahwa nilai penyimpanan adalah boolean murni.
 * @param raw Nilai mentah dari hasil JSON parse.
 * @returns Nilai boolean atau null jika tidak valid.
 */
function sanitizeBoolean(raw: unknown): boolean | null {
  return typeof raw === 'boolean' ? raw : null;
}

/**
 * Memeriksa apakah pengguna pernah melewati layar Welcome Hero sebelumnya.
 * @returns True jika sudah pernah melewati Welcome Hero.
 */
export async function getHasSeenWelcome(): Promise<boolean> {
  return getStorageJson<boolean>(STORAGE_KEYS.HAS_SEEN_WELCOME, sanitizeBoolean, false);
}

/**
 * Menandai bahwa layar Welcome Hero telah selesai dilihat pengguna.
 * @returns True jika status berhasil disimpan ke AsyncStorage.
 */
export async function markWelcomeSeen(): Promise<boolean> {
  return setStorageJson<boolean>(STORAGE_KEYS.HAS_SEEN_WELCOME, true, sanitizeBoolean);
}
