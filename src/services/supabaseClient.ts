/**
 * @file Inisialisasi klien Supabase tunggal dengan penyimpanan sesi terenkripsi SecureStore.
 * @layer Services
 */

import { createClient } from '@supabase/supabase-js';
import { ExpoSecureStoreAdapter } from '@/services/secureStorage';

const PLACEHOLDER_URL = 'https://your-project-id.supabase.co';
const PLACEHOLDER_ANON_KEY = 'your-supabase-anon-key';
const FALLBACK_CLIENT_URL = 'https://placeholder.supabase.co';
const FALLBACK_CLIENT_KEY = 'placeholder-anon-key';

/** Konfigurasi lingkungan Supabase yang terbaca dari variabel EXPO_PUBLIC_. */
export interface SupabaseEnvConfig {
  url: string;
  anonKey: string;
  isConfigured: boolean;
}

/**
 * Menghapus garis miring di akhir URL agar penggabungan endpoint konsisten.
 * @param rawUrl String URL mentah dari variabel lingkungan.
 * @returns String URL yang sudah dirapikan.
 */
function normalizeBaseUrl(rawUrl: string): string {
  return rawUrl.trim().replace(/\/+$/, '');
}

/**
 * Membaca dan memvalidasi variabel lingkungan Supabase dari .env lokal.
 * @returns Objek konfigurasi Supabase beserta status kesiapannya.
 */
export function getSupabaseEnv(): SupabaseEnvConfig {
  const rawUrl = normalizeBaseUrl(process.env.EXPO_PUBLIC_SUPABASE_URL ?? '');
  const rawKey = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '').trim();

  const hasValidUrl =
    rawUrl.length > 0 && rawUrl !== PLACEHOLDER_URL && rawUrl.startsWith('https://');
  const hasValidKey = rawKey.length > 0 && rawKey !== PLACEHOLDER_ANON_KEY;

  return {
    url: rawUrl,
    anonKey: rawKey,
    isConfigured: hasValidUrl && hasValidKey,
  };
}

/**
 * Memeriksa apakah URL dan anon key Supabase sudah diisi dengan nilai proyek aktif.
 * @returns True jika konfigurasi .env sudah valid, false jika masih placeholder atau kosong.
 */
export function isSupabaseConfigured(): boolean {
  return getSupabaseEnv().isConfigured;
}

const initialEnv = getSupabaseEnv();
const resolvedUrl = initialEnv.isConfigured ? initialEnv.url : FALLBACK_CLIENT_URL;
const resolvedKey = initialEnv.isConfigured ? initialEnv.anonKey : FALLBACK_CLIENT_KEY;

/**
 * Klien Supabase tunggal untuk autentikasi dan SDK internal dengan penyimpanan SecureStore.
 */
export const supabase = createClient(resolvedUrl, resolvedKey, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
