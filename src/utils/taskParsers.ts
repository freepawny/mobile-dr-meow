/**
 * @file Fungsi murni untuk parsing respons API tugas, validasi payload mutasi, dan dekode data URI gambar.
 * @layer Utils
 */

import type {
  ApiResponse,
  BookingStatus,
  CatTemperament,
  DispatchStatus,
  InternalTaskDTO,
  UpdateTaskRequestDTO,
} from '@/types';

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Baris terbaru riwayat pembaruan tugas dari tabel task_updates. */
export interface LatestTaskUpdateRow {
  temperatureC?: number;
  isTempNormal?: boolean;
  photoPath?: string;
  photoSignedUrl?: string;
  notes?: string;
}

/** Hasil dekode berkas gambar dari string data URI base64. */
export interface DecodedImageDataUri {
  bytes: Uint8Array;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  extension: 'png' | 'jpg' | 'webp';
}

/**
 * Memastikan nilai merupakan objek non-null dan bukan array.
 * @param value Nilai yang akan diperiksa.
 * @returns True bila nilai berupa record biasa.
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Memastikan teks tidak membawa token berbentuk JWT ke request atau antrean lokal.
 * @param value Teks yang akan diperiksa.
 * @returns True bila nilai berupa string aman.
 */
export function isSafeText(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    !/[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/.test(value)
  );
}

/**
 * Memvalidasi status grooming yang diizinkan kontrak domain.
 * @param value Status mentah.
 * @returns True bila status grooming valid.
 */
export function isBookingStatus(value: unknown): value is BookingStatus {
  return (
    value === 'waiting' ||
    value === 'bathing' ||
    value === 'drying_finishing' ||
    value === 'ready'
  );
}

/**
 * Memvalidasi status pengiriman kurir yang diizinkan kontrak domain.
 * @param value Status mentah.
 * @returns True bila status pengiriman valid.
 */
export function isDispatchStatus(value: unknown): value is DispatchStatus {
  return (
    value === 'assigned' ||
    value === 'heading_to_location' ||
    value === 'picked_up' ||
    value === 'delivering_home' ||
    value === 'completed'
  );
}

/**
 * Memvalidasi temperamen kucing sesuai kontrak DTO.
 * @param value Nilai temperamen mentah.
 * @returns True bila nilai valid.
 */
export function isCatTemperament(value: unknown): value is CatTemperament {
  return value === 'normal' || value === 'anxious' || value === 'aggressive';
}

/**
 * Mengonversi satu baris bookings dari PostgREST menjadi InternalTaskDTO.
 * @param raw Data baris mentah dari server.
 * @returns InternalTaskDTO yang valid atau null jika tidak sesuai kontrak.
 */
export function parseTask(raw: unknown): InternalTaskDTO | null {
  if (!isRecord(raw)) {
    return null;
  }

  const requiredStrings = [
    'id',
    'booking_code',
    'branch_id',
    'cat_name',
    'service_method',
    'grooming_status',
    'booking_date',
    'time_slot',
    'customer_name',
    'customer_phone',
    'weight_category',
    'temperament',
  ] as const;
  if (requiredStrings.some((key) => typeof raw[key] !== 'string')) {
    return null;
  }

  const branchId = raw.branch_id;
  const serviceMethod = raw.service_method;
  const weightCategory = raw.weight_category;
  if (
    (branchId !== 'sukun' && branchId !== 'pakis') ||
    !isBookingStatus(raw.grooming_status) ||
    !isCatTemperament(raw.temperament) ||
    (serviceMethod !== 'drop_off' &&
      serviceMethod !== 'on_site' &&
      serviceMethod !== 'pick_up_delivery' &&
      serviceMethod !== 'house_call') ||
    (weightCategory !== 'XS' &&
      weightCategory !== 'S' &&
      weightCategory !== 'M_L' &&
      weightCategory !== 'XL')
  ) {
    return null;
  }

  const task: InternalTaskDTO = {
    id: raw.id as string,
    bookingCode: raw.booking_code as string,
    branchId,
    catName: raw.cat_name as string,
    serviceMethod,
    groomingStatus: raw.grooming_status,
    bookingDate: raw.booking_date as string,
    timeSlot: raw.time_slot as string,
    customerName: raw.customer_name as string,
    customerPhone: raw.customer_phone as string,
    weightCategory,
    temperament: raw.temperament,
  };

  if (raw.dispatch_status !== null && raw.dispatch_status !== undefined) {
    if (!isDispatchStatus(raw.dispatch_status)) {
      return null;
    }
    task.dispatchStatus = raw.dispatch_status;
  }

  const hasLatitude = typeof raw.pickup_lat === 'number';
  const hasLongitude = typeof raw.pickup_lng === 'number';
  if (hasLatitude !== hasLongitude) {
    return null;
  }
  if (hasLatitude && hasLongitude) {
    task.pickupCoordinates = {
      latitude: raw.pickup_lat as number,
      longitude: raw.pickup_lng as number,
    };
  }

  return task;
}

/**
 * Memvalidasi daftar baris bookings dari PostgREST.
 * @param raw Respons JSON mentah dari server.
 * @returns Array InternalTaskDTO atau null jika struktur tidak valid.
 */
export function parseTaskList(raw: unknown): InternalTaskDTO[] | null {
  if (!Array.isArray(raw)) {
    return null;
  }

  const tasks: InternalTaskDTO[] = [];
  for (const row of raw) {
    const task = parseTask(row);
    if (!task) {
      return null;
    }
    tasks.push(task);
  }
  return tasks;
}

/**
 * Memvalidasi daftar ID booking yang dikembalikan oleh operasi PATCH.
 * @param raw Respons JSON mentah dari server.
 * @returns Array objek ber-ID atau null bila format tidak sesuai.
 */
export function parseBookingIds(raw: unknown): { id: string }[] | null {
  if (!Array.isArray(raw)) {
    return null;
  }

  const bookingIds: { id: string }[] = [];
  for (const row of raw) {
    if (!isRecord(row) || typeof row.id !== 'string') {
      return null;
    }
    bookingIds.push({ id: row.id });
  }
  return bookingIds;
}

/**
 * Memvalidasi respons array riwayat pembaruan dari tabel task_updates.
 * @param raw Respons JSON mentah dari PostgREST.
 * @returns Array LatestTaskUpdateRow atau null bila tidak valid.
 */
export function parseLatestTaskUpdateList(raw: unknown): LatestTaskUpdateRow[] | null {
  if (!Array.isArray(raw)) {
    return null;
  }

  const rows: LatestTaskUpdateRow[] = [];
  for (const item of raw) {
    if (!isRecord(item)) {
      return null;
    }
    const row: LatestTaskUpdateRow = {};
    if (typeof item.temperature_c === 'number' && Number.isFinite(item.temperature_c)) {
      row.temperatureC = item.temperature_c;
    }
    if (typeof item.is_temp_normal === 'boolean') {
      row.isTempNormal = item.is_temp_normal;
    }
    if (typeof item.photo_path === 'string' && item.photo_path.trim().length > 0) {
      row.photoPath = item.photo_path;
    }
    if (typeof item.photo_signed_url === 'string' && item.photo_signed_url.trim().length > 0) {
      row.photoSignedUrl = item.photo_signed_url;
    }
    if (typeof item.notes === 'string') {
      row.notes = item.notes;
    }
    rows.push(row);
  }
  return rows;
}

/**
 * Memvalidasi payload pembaruan tugas beserta aturan skrining klinis wajib.
 * @param payload DTO pembaruan tugas.
 * @param localPhotoUri URI foto lokal opsional.
 * @returns ApiResponse berisi payload tervalidasi atau error validasi.
 */
export function validateUpdatePayload(
  payload: UpdateTaskRequestDTO,
  localPhotoUri?: string
): ApiResponse<UpdateTaskRequestDTO> {
  if (
    !payload ||
    typeof payload.bookingId !== 'string' ||
    payload.bookingId.trim().length === 0 ||
    (payload.groomingStatus !== undefined && !isBookingStatus(payload.groomingStatus)) ||
    (payload.dispatchStatus !== undefined && !isDispatchStatus(payload.dispatchStatus)) ||
    (payload.temperament !== undefined && !isCatTemperament(payload.temperament)) ||
    (payload.temperatureC !== undefined &&
      (typeof payload.temperatureC !== 'number' || !Number.isFinite(payload.temperatureC))) ||
    (payload.photoPath !== undefined && !isSafeText(payload.photoPath)) ||
    (payload.notes !== undefined && !isSafeText(payload.notes)) ||
    (localPhotoUri !== undefined && !isSafeText(localPhotoUri)) ||
    (payload.groomingStatus === undefined &&
      payload.dispatchStatus === undefined &&
      payload.temperatureC === undefined &&
      payload.temperament === undefined &&
      payload.photoPath === undefined &&
      payload.notes === undefined)
  ) {
    return {
      ok: false,
      error: {
        code: 'INVALID_TASK_UPDATE',
        message: 'Data pembaruan tugas tidak valid atau kosong.',
        retryable: false,
      },
    };
  }

  if (payload.groomingStatus !== undefined && payload.temperatureC === undefined) {
    return {
      ok: false,
      error: {
        code: 'CLINICAL_SCREENING_REQUIRED',
        message: 'Pembaruan status perawatan membutuhkan data skrining suhu.',
        retryable: false,
      },
    };
  }

  return {
    ok: true,
    data: {
      bookingId: payload.bookingId,
      ...(payload.groomingStatus === undefined ? {} : { groomingStatus: payload.groomingStatus }),
      ...(payload.dispatchStatus === undefined ? {} : { dispatchStatus: payload.dispatchStatus }),
      ...(payload.temperatureC === undefined ? {} : { temperatureC: payload.temperatureC }),
      ...(payload.temperament === undefined ? {} : { temperament: payload.temperament }),
      ...(payload.photoPath === undefined ? {} : { photoPath: payload.photoPath }),
      ...(payload.notes === undefined ? {} : { notes: payload.notes }),
    },
  };
}

/**
 * Mendekode data URI gambar base64 (PNG/JPEG/WebP) menjadi Uint8Array secara murni tanpa bergantung atob.
 * @param dataUri String data URI berawalan data:image/...;base64,.
 * @returns Objek byte, MIME type, dan ekstensi file atau null jika format tidak didukung.
 */
export function decodeBase64DataUri(dataUri: string): DecodedImageDataUri | null {
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/i.exec(
    dataUri.trim()
  );
  if (!match) {
    return null;
  }

  const mimeRaw = match[1].toLowerCase() as 'image/png' | 'image/jpeg' | 'image/webp';
  const base64 = match[2];
  if (base64.length === 0 || base64.length % 4 !== 0) {
    return null;
  }

  let padding = 0;
  if (base64.endsWith('==')) {
    padding = 2;
  } else if (base64.endsWith('=')) {
    padding = 1;
  }

  const outputLength = (base64.length / 4) * 3 - padding;
  if (outputLength <= 0) {
    return null;
  }

  const bytes = new Uint8Array(outputLength);
  let outIndex = 0;

  for (let i = 0; i < base64.length; i += 4) {
    const c1 = BASE64_ALPHABET.indexOf(base64[i]);
    const c2 = BASE64_ALPHABET.indexOf(base64[i + 1]);
    const c3 = base64[i + 2] === '=' ? 0 : BASE64_ALPHABET.indexOf(base64[i + 2]);
    const c4 = base64[i + 3] === '=' ? 0 : BASE64_ALPHABET.indexOf(base64[i + 3]);

    if (c1 < 0 || c2 < 0 || c3 < 0 || c4 < 0) {
      return null;
    }

    const chunk = (c1 << 18) | (c2 << 12) | (c3 << 6) | c4;
    bytes[outIndex++] = (chunk >> 16) & 0xff;
    if (base64[i + 2] !== '=' && outIndex < outputLength) {
      bytes[outIndex++] = (chunk >> 8) & 0xff;
    }
    if (base64[i + 3] !== '=' && outIndex < outputLength) {
      bytes[outIndex++] = chunk & 0xff;
    }
  }

  const extension = mimeRaw === 'image/png' ? 'png' : mimeRaw === 'image/webp' ? 'webp' : 'jpg';
  return { bytes, mimeType: mimeRaw, extension };
}
