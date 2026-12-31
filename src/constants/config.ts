/**
 * @file Konfigurasi terpusat aplikasi (kunci storage, API timeout/retry, bucket, dan notifikasi).
 * @layer Constants
 */

/** Kunci penyimpanan non-sensitif untuk AsyncStorage. */
export const STORAGE_KEYS = {
  LAST_BOOKING_CODE: '@drmeoww/last_booking_code',
  PENDING_TASK_UPDATES: '@drmeoww/pending_task_updates',
  HAS_SEEN_WELCOME: '@drmeoww/has_seen_welcome',
} as const;

/** Kunci penyimpanan terenkripsi untuk expo-secure-store. */
export const SECURE_KEYS = {
  AUTH_SESSION: 'drmeoww_auth_session',
  SUPABASE_SESSION_PREFIX: 'drmeoww_sb_',
} as const;

/** Konfigurasi permintaan HTTP, timeout, dan batas retry untuk API client. */
export const API_CONFIG = {
  TIMEOUT_MS: 10000,
  MAX_GET_RETRIES: 2,
  RETRY_DELAYS_MS: [500, 1500] as const,
  IMAGE_UPLOAD_QUALITY: 0.6,
  IMAGE_MAX_WIDTH: 1080,
} as const;

/** Nama private storage bucket di Supabase Storage. */
export const SUPABASE_BUCKETS = {
  HANDOVER_PHOTOS: 'handover-photos',
  INTAKE_PHOTOS: 'intake-photos',
} as const;

/** Konfigurasi kanal notifikasi lokal Android dan Expo Notifications. */
export const NOTIFICATION_CONFIG = {
  CHANNEL_ID: 'booking-updates',
  CHANNEL_NAME: 'Pembaruan Status Grooming',
} as const;

/** Parameter pembacaan sensor gerak (Accelerometer) untuk indikator kestabilan kamera. */
export const SENSOR_CONFIG = {
  UPDATE_INTERVAL_MS: 200,
  STABILITY_TOLERANCE_G: 0.1,
} as const;

/** Konfigurasi unggah foto bukti dan URI gambar PNG valid untuk simulasi kamera di emulator. */
export const CAMERA_CONFIG = {
  SIGNED_URL_EXPIRY_SECONDS: 3600,
  GUEST_SIGNED_URL_EXPIRY_SECONDS: 604800,
  MOCK_PHOTO_DATA_URI:
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPj/HwADBwIAMCbHYQAAAABJRU5ErkJggg==',
} as const;
