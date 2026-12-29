/**
 * @file Layanan reservasi tamu untuk membuat booking dan melacak status via Supabase RPC.
 * @layer Services
 */

import { STORAGE_KEYS } from '@/constants/config';
import { apiGet, apiPost } from '@/services/apiClient';
import { getStorageJson, setStorageJson } from '@/services/storageService';
import type {
  ApiResponse,
  BookingResponseDTO,
  BranchId,
  CreateBookingRequestDTO,
  DispatchStatus,
  ServiceMethod,
} from '@/types';

const BRANCH_IDS: BranchId[] = ['sukun', 'pakis'];
const SERVICE_METHODS: ServiceMethod[] = ['drop_off', 'on_site', 'pick_up_delivery', 'house_call'];
const GROOMING_STATUSES: BookingResponseDTO['groomingStatus'][] = [
  'waiting',
  'bathing',
  'drying_finishing',
  'ready',
];
const DISPATCH_STATUSES: DispatchStatus[] = [
  'assigned',
  'heading_to_location',
  'picked_up',
  'delivering_home',
  'completed',
];

/**
 * Memeriksa apakah nilai string termasuk salah satu nilai enum yang diizinkan.
 * @param value Nilai mentah dari server.
 * @param allowed Daftar nilai valid.
 * @returns True jika nilai termasuk daftar yang diizinkan.
 */
function isAllowed<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value);
}

/** Bentuk respons RPC mentah dari Supabase sebelum dinormalisasi ke DTO. */
interface BookingRpcRaw {
  id?: unknown;
  bookingCode?: unknown;
  branchId?: unknown;
  catName?: unknown;
  serviceMethod?: unknown;
  groomingStatus?: unknown;
  dispatchStatus?: unknown;
  temperatureC?: unknown;
  isTempNormal?: unknown;
  photoSignedUrl?: unknown;
  bookingDate?: unknown;
  timeSlot?: unknown;
}

/**
 * Memvalidasi dan menormalkan payload booking dari RPC/REST ke BookingResponseDTO.
 * @param raw Data mentah dari server.
 * @returns BookingResponseDTO yang valid atau null jika format tidak sesuai.
 */
function sanitizeBookingResponse(raw: unknown): BookingResponseDTO | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }
  const candidate = raw as BookingRpcRaw;
  if (
    typeof candidate.id !== 'string' ||
    typeof candidate.bookingCode !== 'string' ||
    !isAllowed(candidate.branchId, BRANCH_IDS) ||
    typeof candidate.catName !== 'string' ||
    !isAllowed(candidate.serviceMethod, SERVICE_METHODS) ||
    !isAllowed(candidate.groomingStatus, GROOMING_STATUSES) ||
    typeof candidate.bookingDate !== 'string' ||
    typeof candidate.timeSlot !== 'string'
  ) {
    return null;
  }

  const booking: BookingResponseDTO = {
    id: candidate.id,
    bookingCode: candidate.bookingCode,
    branchId: candidate.branchId,
    catName: candidate.catName,
    serviceMethod: candidate.serviceMethod,
    groomingStatus: candidate.groomingStatus,
    bookingDate: candidate.bookingDate,
    timeSlot: candidate.timeSlot,
  };

  if (isAllowed(candidate.dispatchStatus, DISPATCH_STATUSES)) {
    booking.dispatchStatus = candidate.dispatchStatus;
  }
  if (typeof candidate.temperatureC === 'number' && Number.isFinite(candidate.temperatureC)) {
    booking.temperatureC = candidate.temperatureC;
  }
  if (typeof candidate.isTempNormal === 'boolean') {
    booking.isTempNormal = candidate.isTempNormal;
  }
  if (typeof candidate.photoSignedUrl === 'string' && candidate.photoSignedUrl.trim().length > 0) {
    booking.photoSignedUrl = candidate.photoSignedUrl;
  }

  return booking;
}

/**
 * Memvalidasi string kode booking non-kosong untuk penyimpanan lokal.
 * @param raw Nilai mentah dari storage.
 * @returns Kode booking tervalidasi atau null.
 */
function sanitizeBookingCode(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim().toUpperCase();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Menyimpan kode booking terakhir tamu ke AsyncStorage secara aman.
 * @param bookingCode Kode booking yang akan disimpan.
 * @returns True jika berhasil disimpan.
 */
export async function saveLastBookingCode(bookingCode: string): Promise<boolean> {
  return setStorageJson(STORAGE_KEYS.LAST_BOOKING_CODE, bookingCode, sanitizeBookingCode);
}

/**
 * Membaca kode booking terakhir tamu dari AsyncStorage.
 * @returns Kode booking terakhir atau null jika belum ada/tidak valid.
 */
export async function getLastBookingCode(): Promise<string | null> {
  return getStorageJson(STORAGE_KEYS.LAST_BOOKING_CODE, sanitizeBookingCode, null);
}

/**
 * Membuat reservasi tamu baru melalui RPC Supabase create_guest_booking.
 * @param payload Data reservasi dari form SCR-02.
 * @param signal AbortSignal opsional untuk pembatalan request.
 * @returns ApiResponse berisi BookingResponseDTO atau error terstruktur.
 */
export async function createGuestBooking(
  payload: CreateBookingRequestDTO,
  signal?: AbortSignal
): Promise<ApiResponse<BookingResponseDTO>> {
  const rpcPayload = {
    p_branch_id: payload.branchId,
    p_service_method: payload.serviceMethod,
    p_package_id: payload.packageId,
    p_cat_name: payload.catName,
    p_weight_category: payload.weightCategory,
    p_temperament: payload.temperament,
    p_booking_date: payload.bookingDate,
    p_time_slot: payload.timeSlot,
    p_customer_name: payload.customerName,
    p_customer_phone: payload.customerPhone,
    p_pickup_lat: payload.pickupCoordinates?.latitude ?? null,
    p_pickup_lng: payload.pickupCoordinates?.longitude ?? null,
    p_delivery_fee: payload.deliveryFee,
    p_total_price: payload.totalPrice,
  };

  const result = await apiPost<unknown>('/rest/v1/rpc/create_guest_booking', rpcPayload, { signal });
  if (!result.ok) {
    // Tingkatkan pesan error NETWORK_ERROR agar tidak menyalahkan koneksi internet
    // saat sebenarnya hostname/resolusi server bermasalah
    if (result.error?.code === 'NETWORK_ERROR') {
      console.warn('[bookingService.createGuestBooking]', result.error.message, '— kemungkinan: konfigurasi server / hostname salah');
    } else {
      console.error('[bookingService.createGuestBooking]', result.error.message);
    }
    return result;
  }

  const sanitized = sanitizeBookingResponse(result.data);
  if (!sanitized) {
    return {
      ok: false,
      error: {
        code: 'INVALID_PAYLOAD',
        message: 'Respons server booking tidak valid.',
        retryable: false,
      },
    };
  }

  await saveLastBookingCode(sanitized.bookingCode);
  return { ok: true, data: sanitized };
}

/**
 * Mengambil status pelacakan booking tamu melalui RPC get_booking_by_code.
 * @param bookingCode Kode booking yang dimasukkan pelanggan.
 * @param signal AbortSignal opsional untuk pembatalan request.
 * @returns ApiResponse berisi BookingResponseDTO atau error terstruktur.
 */
export async function getBookingByCode(
  bookingCode: string,
  signal?: AbortSignal
): Promise<ApiResponse<BookingResponseDTO>> {
  const normalizedCode = bookingCode.trim().toUpperCase();
  if (normalizedCode.length === 0) {
    return {
      ok: false,
      error: {
        code: 'INVALID_INPUT',
        message: 'Kode booking wajib diisi.',
        retryable: false,
      },
    };
  }

  const result = await apiGet<unknown>(
    `/rest/v1/rpc/get_booking_by_code?p_code=${encodeURIComponent(normalizedCode)}`,
    { signal }
  );
  if (!result.ok) {
    // Tingkatkan pesan error NETWORK_ERROR agar tidak menyalahkan koneksi internet
    if (result.error?.code === 'NETWORK_ERROR') {
      console.warn('[bookingService.getBookingByCode]', result.error.message, '— kemungkinan: konfigurasi server / hostname salah');
    } else {
      console.error('[bookingService.getBookingByCode]', result.error.message);
    }
    return result;
  }

  if (result.data === null || result.data === undefined) {
    return {
      ok: false,
      error: {
        code: 'NOT_FOUND',
        status: 404,
        message: 'Kode booking tidak ditemukan.',
        retryable: false,
      },
    };
  }

  const sanitized = sanitizeBookingResponse(result.data);
  if (!sanitized) {
    return {
      ok: false,
      error: {
        code: 'INVALID_PAYLOAD',
        message: 'Data tracking dari server tidak valid.',
        retryable: false,
      },
    };
  }

  return { ok: true, data: sanitized };
}
