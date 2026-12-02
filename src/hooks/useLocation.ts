/**
 * @file Hook lokasi sementara (stub simulasi) untuk menguji alur booking customer.
 * @layer Hooks
 *
 * TEMPORARY: File ini adalah stub kontrak agar branch customer dapat diuji mandiri.
 * Implementasi GPS asli (expo-location + izin foreground + mode simulasi) akan
 * menggantikan isi file ini pada sub-sprint hardware native.
 */

import { DEFAULT_FALLBACK_COORDS } from '@/constants/businessRules';
import type { GeoLocation } from '@/types';

/** Hasil pembacaan lokasi perangkat yang dikonsumsi layar booking. */
export interface UseLocationResult {
  coordinates: GeoLocation;
  isLoading: boolean;
  errorMessage: string | null;
  isFallback: boolean;
  refresh: () => void;
}

/**
 * Mengembalikan koordinat fallback Pusat Kota Malang sebagai simulasi lokasi.
 * @returns Kontrak lokasi yang kompatibel dengan implementasi GPS asli.
 */
export function useLocation(): UseLocationResult {
  return {
    coordinates: DEFAULT_FALLBACK_COORDS,
    isLoading: false,
    errorMessage: null,
    isFallback: true,
    refresh: () => undefined,
  };
}
