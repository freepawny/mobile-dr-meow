/**
 * @file Wrapper aman untuk pembacaan dan penulisan data non-sensitif di AsyncStorage.
 * @layer Services
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Membaca dan memvalidasi data JSON non-sensitif dari AsyncStorage.
 * @param key Kunci penyimpanan yang terdaftar pada STORAGE_KEYS.
 * @param sanitize Fungsi validator untuk memverifikasi struktur data hasil parse.
 * @param fallback Nilai default apabila data belum ada, korup, atau gagal divalidasi.
 * @returns Data tervalidasi atau nilai fallback.
 */
export async function getStorageJson<T>(
  key: string,
  sanitize: (raw: unknown) => T | null,
  fallback: T
): Promise<T> {
  try {
    const rawValue = await AsyncStorage.getItem(key);
    if (rawValue === null) {
      return fallback;
    }
    const parsed: unknown = JSON.parse(rawValue);
    const validated = sanitize(parsed);
    if (validated === null) {
      console.warn('[storageService.getStorageJson]', `Data tidak valid pada key ${key}`);
      return fallback;
    }
    return validated;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal membaca storage lokal';
    console.error('[storageService.getStorageJson]', message);
    return fallback;
  }
}

/**
 * Menyimpan data JSON non-sensitif ke AsyncStorage setelah melewati validator.
 * @param key Kunci penyimpanan yang terdaftar pada STORAGE_KEYS.
 * @param value Nilai yang akan diserialisasi dan disimpan.
 * @param sanitize Fungsi validator sebelum penulisan data.
 * @returns True jika berhasil disimpan, false jika gagal atau tidak valid.
 */
export async function setStorageJson<T>(
  key: string,
  value: T,
  sanitize: (raw: unknown) => T | null
): Promise<boolean> {
  try {
    const validated = sanitize(value);
    if (validated === null) {
      console.warn('[storageService.setStorageJson]', `Penulisan ditolak untuk key ${key}`);
      return false;
    }
    await AsyncStorage.setItem(key, JSON.stringify(validated));
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal menulis storage lokal';
    console.error('[storageService.setStorageJson]', message);
    return false;
  }
}
