/**
 * @file Layanan operasional tugas internal, pembaruan klinis, dan foto bukti.
 * @layer Services
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { API_CONFIG, SUPABASE_BUCKETS } from '@/constants/config';
import { getSession } from '@/services/secureStorage';
import { enqueue } from '@/services/offlineQueue';
import { isTempNormal } from '@/utils/businessLogic';
import type {
  ApiError,
  ApiResponse,
  BookingStatus,
  CatTemperament,
  DispatchStatus,
  InternalTaskDTO,
  OfflineQueueItem,
  UpdateTaskRequestDTO,
} from '@/types';

const SIGNED_URL_EXPIRY_SECONDS = 60 * 60;
const PHOTO_BUCKETS = [SUPABASE_BUCKETS.HANDOVER_PHOTOS, SUPABASE_BUCKETS.INTAKE_PHOTOS] as const;

type TaskUpdateResult =
  | { status: 'synced' }
  | { status: 'pending'; queueId: string };
type UploadedTaskPhoto = { path: string; signedUrl: string };

interface AuthenticatedClient {
  client: SupabaseClient;
  userId: string;
  role: 'driver' | 'staff';
}

/**
 * Menjalankan fetch dengan timeout terpusat tanpa mencatat header atau token.
 * @param input Request URL atau objek request dari Supabase SDK.
 * @param init Opsi request yang disediakan Supabase SDK.
 * @returns Respons jaringan.
 */
async function fetchWithTimeout(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_CONFIG.TIMEOUT_MS);
  const sourceSignal = init?.signal;
  const abortFromSource = (): void => controller.abort();

  if (sourceSignal?.aborted) {
    controller.abort();
  } else {
    sourceSignal?.addEventListener('abort', abortFromSource, { once: true });
  }

  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
    sourceSignal?.removeEventListener('abort', abortFromSource);
  }
}

/**
 * Memastikan nilai merupakan objek yang dapat diperiksa dengan aman.
 * @param value Nilai yang akan diperiksa.
 * @returns True bila nilai merupakan objek non-null dan bukan array.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Memastikan teks tidak membawa token berbentuk JWT ke request atau antrean.
 * @param value Teks yang akan diperiksa.
 * @returns True bila nilai berupa teks yang aman.
 */
function isSafeText(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    !/[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/.test(value)
  );
}

/**
 * Memvalidasi status grooming yang diizinkan kontrak domain.
 * @param value Status mentah.
 * @returns True bila status valid.
 */
function isBookingStatus(value: unknown): value is BookingStatus {
  return (
    value === 'waiting' ||
    value === 'bathing' ||
    value === 'drying_finishing' ||
    value === 'ready'
  );
}

/**
 * Memvalidasi status pengiriman yang diizinkan kontrak domain.
 * @param value Status mentah.
 * @returns True bila status valid.
 */
function isDispatchStatus(value: unknown): value is DispatchStatus {
  return (
    value === 'assigned' ||
    value === 'heading_to_location' ||
    value === 'picked_up' ||
    value === 'delivering_home' ||
    value === 'completed'
  );
}

/**
 * Memvalidasi temperamen kucing dari kontrak DTO.
 * @param value Temperamen mentah.
 * @returns True bila nilai valid.
 */
function isCatTemperament(value: unknown): value is CatTemperament {
  return value === 'normal' || value === 'anxious' || value === 'aggressive';
}

/**
 * Mengubah error jaringan/HTTP menjadi pesan aman untuk konsumen service.
 * @param error Error Supabase atau fetch.
 * @returns Error terstruktur tanpa menyalin detail sensitif.
 */
function mapServiceError(error: unknown): ApiError {
  const candidate = isRecord(error) ? error : {};
  const statusValue = candidate.status;
  const errorCode = typeof candidate.code === 'string' ? candidate.code : undefined;
  const status =
    typeof statusValue === 'number'
      ? statusValue
      : typeof statusValue === 'string' && /^\d{3}$/.test(statusValue)
        ? Number(statusValue)
        : errorCode && /^\d{3}$/.test(errorCode)
          ? Number(errorCode)
        : undefined;
  const name = error instanceof Error ? error.name : '';
  const message = error instanceof Error ? error.message.toLowerCase() : '';

  if (
    name === 'AbortError' ||
    name === 'TimeoutError' ||
    message.includes('timeout') ||
    message.includes('timed out')
  ) {
    return {
      code: 'TIMEOUT',
      status: 408,
      message: 'Koneksi melewati batas waktu. Periksa jaringan lalu coba lagi.',
      retryable: true,
    };
  }

  if (status === 401 || errorCode === 'PGRST301' || errorCode === 'invalid_jwt') {
    return {
      code: 'UNAUTHORIZED',
      status,
      message: 'Sesi tidak valid. Silakan masuk kembali.',
      retryable: false,
    };
  }
  if (status === 403 || errorCode === '42501') {
    return {
      code: 'FORBIDDEN',
      status,
      message: 'Akun tidak berwenang mengakses tugas ini.',
      retryable: false,
    };
  }
  if (status === 404) {
    return {
      code: 'NOT_FOUND',
      status,
      message: 'Tugas atau foto tidak ditemukan.',
      retryable: false,
    };
  }
  if (status === 400) {
    return {
      code: 'INVALID_REQUEST',
      status,
      message: 'Data tidak valid. Periksa kembali isian tugas.',
      retryable: false,
    };
  }
  if (status === 408 || status === 429) {
    return {
      code: `HTTP_${status}`,
      status,
      message: status === 429 ? 'Terlalu banyak permintaan. Coba lagi sebentar.' : 'Koneksi timeout.',
      retryable: true,
    };
  }
  if (status !== undefined && status >= 500) {
    return {
      code: 'SERVER_ERROR',
      status,
      message: 'Layanan sedang mengalami gangguan sementara.',
      retryable: true,
    };
  }

  if (
    error instanceof TypeError ||
    message.includes('network') ||
    message.includes('fetch failed') ||
    message.includes('offline')
  ) {
    return {
      code: 'OFFLINE',
      message: 'Tidak dapat terhubung ke server. Periksa koneksi internet.',
      retryable: true,
    };
  }

  return {
    code: errorCode ?? 'REQUEST_FAILED',
    ...(status === undefined ? {} : { status }),
    message: 'Permintaan gagal diproses.',
    retryable: false,
  };
}

/**
 * Membuat client Supabase menggunakan sesi terenkripsi dan RLS server.
 * @returns Client terautentikasi atau error aman untuk ditampilkan.
 */
async function getAuthenticatedClient(): Promise<ApiResponse<AuthenticatedClient>> {
  try {
    const session = await getSession();
    if (!session) {
      return {
        ok: false,
        error: {
          code: 'UNAUTHORIZED',
          status: 401,
          message: 'Sesi tidak ditemukan. Silakan masuk kembali.',
          retryable: false,
        },
      };
    }

    const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    if (
      !supabaseUrl ||
      !supabaseAnonKey ||
      supabaseUrl.includes('your-project-id') ||
      supabaseAnonKey.includes('your-supabase-anon-key')
    ) {
      return {
        ok: false,
        error: {
          code: 'SUPABASE_CONFIG_MISSING',
          message: 'Konfigurasi layanan belum tersedia.',
          retryable: false,
        },
      };
    }

    const client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
      global: {
        fetch: fetchWithTimeout,
        headers: { Authorization: `Bearer ${session.accessToken}` },
      },
    });

    return {
      ok: true,
      data: { client, userId: session.userId, role: session.role },
    };
  } catch (error) {
    const mapped = mapServiceError(error);
    console.error('[taskService.getAuthenticatedClient]', mapped.code);
    return { ok: false, error: mapped };
  }
}

/**
 * Converts one Supabase bookings row into the shared task DTO.
 * @param raw Row returned by PostgREST.
 * @returns Task DTO or null when the row violates the contract.
 */
function parseTask(raw: unknown): InternalTaskDTO | null {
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
 * Menyusun request mutasi dengan hanya field yang diizinkan kontrak.
 * @param payload DTO mentah yang akan divalidasi.
 * @param localPhotoUri URI lokal opsional untuk dikirim kembali setelah online.
 * @returns DTO valid atau ApiError validasi.
 */
function validateUpdatePayload(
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
 * Memetakan nilai HTTP/status untuk pembedaan kegagalan jaringan yang layak diantrekan.
 * @param error Error terstruktur hasil operasi API.
 * @returns True bila operasi aman ditunda ke antrean offline.
 */
function shouldQueueUpdate(error: ApiError): boolean {
  return error.retryable && error.code !== 'UNAUTHORIZED' && error.code !== 'FORBIDDEN';
}

/**
 * Mengantrekan pembaruan yang gagal karena jaringan tanpa menyimpan kredensial.
 * @param payload DTO mutasi tugas.
 * @param localPhotoUri URI foto lokal opsional untuk proses sinkronisasi berikutnya.
 * @returns Hasil pending atau error antrean.
 */
async function queueFailedUpdate(
  payload: UpdateTaskRequestDTO,
  localPhotoUri?: string
): Promise<ApiResponse<TaskUpdateResult>> {
  try {
    const queueId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const item: OfflineQueueItem = {
      queueId,
      bookingId: payload.bookingId,
      payload,
      createdAt: new Date().toISOString(),
      retryCount: 0,
      ...(localPhotoUri === undefined ? {} : { localPhotoUri }),
    };
    const saved = await enqueue(item);
    if (!saved) {
      return {
        ok: false,
        error: {
          code: 'OFFLINE_QUEUE_FAILED',
          message: 'Pembaruan gagal dikirim dan tidak dapat disimpan ke antrean lokal.',
          retryable: true,
        },
      };
    }

    return { ok: true, data: { status: 'pending', queueId } };
  } catch (error) {
    const mapped = mapServiceError(error);
    console.error('[taskService.queueFailedUpdate]', mapped.code);
    return {
      ok: false,
      error: {
        code: 'OFFLINE_QUEUE_FAILED',
        message: 'Pembaruan gagal dikirim dan tidak dapat disimpan ke antrean lokal.',
        retryable: true,
      },
    };
  }
}

/**
 * Mengambil tugas yang diizinkan oleh kebijakan RLS untuk sesi pengguna saat ini.
 * @returns Daftar tugas cabang dalam urutan tanggal dan waktu.
 */
export async function fetchBranchTasks(): Promise<ApiResponse<InternalTaskDTO[]>> {
  try {
    const authenticated = await getAuthenticatedClient();
    if (!authenticated.ok) {
      return authenticated;
    }

    const { data, error } = await authenticated.data.client
      .from('bookings')
      .select(
        'id, booking_code, branch_id, cat_name, service_method, grooming_status, dispatch_status, booking_date, time_slot, customer_name, customer_phone, weight_category, temperament, pickup_lat, pickup_lng'
      )
      .order('booking_date', { ascending: true })
      .order('time_slot', { ascending: true });

    if (error) {
      const mapped = mapServiceError(error);
      console.warn('[taskService.fetchBranchTasks]', mapped.code);
      return { ok: false, error: mapped };
    }

    const rows: unknown = data;
    if (!Array.isArray(rows)) {
      return {
        ok: false,
        error: {
          code: 'INVALID_PAYLOAD',
          message: 'Format daftar tugas dari server tidak valid.',
          retryable: false,
        },
      };
    }

    const tasks: InternalTaskDTO[] = [];
    for (const row of rows) {
      const task = parseTask(row);
      if (!task) {
        return {
          ok: false,
          error: {
            code: 'INVALID_PAYLOAD',
            message: 'Format salah satu tugas dari server tidak valid.',
            retryable: false,
          },
        };
      }
      tasks.push(task);
    }

    return { ok: true, data: tasks };
  } catch (error) {
    const mapped = mapServiceError(error);
    console.error('[taskService.fetchBranchTasks]', mapped.code);
    return { ok: false, error: mapped };
  }
}

/**
 * Memperbarui status booking dan mencatat riwayat/skrining klinis.
 * Kegagalan jaringan yang dapat dicoba ulang disimpan sebagai antrean pending.
 * @param payload Status/skrining tugas yang akan diperbarui.
 * @param localPhotoUri URI foto lokal opsional untuk antrean offline.
 * @returns Status synced, pending, atau ApiError yang dipetakan.
 */
async function persistTaskUpdate(
  payload: UpdateTaskRequestDTO,
  localPhotoUri: string | undefined,
  queueOnFailure: boolean
): Promise<ApiResponse<TaskUpdateResult>> {
  try {
    const validated = validateUpdatePayload(payload, localPhotoUri);
    if (!validated.ok) {
      return validated;
    }

    const authenticated = await getAuthenticatedClient();
    if (!authenticated.ok) {
      return authenticated;
    }

    const taskPayload = validated.data;
    const bookingUpdate = {
      ...(taskPayload.groomingStatus === undefined
        ? {}
        : { grooming_status: taskPayload.groomingStatus }),
      ...(taskPayload.dispatchStatus === undefined
        ? {}
        : { dispatch_status: taskPayload.dispatchStatus }),
      ...(taskPayload.temperament === undefined ? {} : { temperament: taskPayload.temperament }),
    };

    if (Object.keys(bookingUpdate).length > 0) {
      const { data: updatedBooking, error: bookingError } = await authenticated.data.client
        .from('bookings')
        .update(bookingUpdate)
        .eq('id', taskPayload.bookingId)
        .select('id')
        .maybeSingle();

      if (bookingError) {
        const mapped = mapServiceError(bookingError);
        if (shouldQueueUpdate(mapped)) {
          return queueOnFailure
            ? queueFailedUpdate(taskPayload, localPhotoUri)
            : { ok: false, error: mapped };
        }
        console.warn('[taskService.persistTaskUpdate]', mapped.code);
        return { ok: false, error: mapped };
      }

      if (!updatedBooking) {
        return {
          ok: false,
          error: {
            code: 'NOT_FOUND',
            status: 404,
            message: 'Tugas tidak ditemukan atau tidak dapat diakses.',
            retryable: false,
          },
        };
      }
    }

    const historyRecord = {
      booking_id: taskPayload.bookingId,
      updated_by: authenticated.data.userId,
      actor_role: authenticated.data.role,
      ...(taskPayload.temperatureC === undefined
        ? {}
        : {
            temperature_c: taskPayload.temperatureC,
            is_temp_normal: isTempNormal(taskPayload.temperatureC),
          }),
      ...(taskPayload.photoPath === undefined ? {} : { photo_path: taskPayload.photoPath }),
      ...(taskPayload.notes === undefined ? {} : { notes: taskPayload.notes }),
    };
    const { error: historyError } = await authenticated.data.client
      .from('task_updates')
      .insert(historyRecord);

    if (historyError) {
      const mapped = mapServiceError(historyError);
      if (shouldQueueUpdate(mapped)) {
        return queueOnFailure
          ? queueFailedUpdate(taskPayload, localPhotoUri)
          : { ok: false, error: mapped };
      }
      console.warn('[taskService.persistTaskUpdate]', mapped.code);
      return { ok: false, error: mapped };
    }

    return { ok: true, data: { status: 'synced' } };
  } catch (error) {
    const mapped = mapServiceError(error);
    console.error('[taskService.persistTaskUpdate]', mapped.code);
    if (queueOnFailure && shouldQueueUpdate(mapped)) {
      return queueFailedUpdate(payload, localPhotoUri);
    }
    return { ok: false, error: mapped };
  }
}

/**
 * Memperbarui status booking dan mencatat riwayat/skrining klinis.
 * Kegagalan jaringan yang dapat dicoba ulang disimpan sebagai antrean pending.
 * @param payload Status/skrining tugas yang akan diperbarui.
 * @param localPhotoUri URI foto lokal opsional untuk antrean offline.
 * @returns Status synced, pending, atau ApiError yang dipetakan.
 */
export async function updateTaskStatus(
  payload: UpdateTaskRequestDTO,
  localPhotoUri?: string
): Promise<ApiResponse<TaskUpdateResult>> {
  try {
    return await persistTaskUpdate(payload, localPhotoUri, true);
  } catch (error) {
    const mapped = mapServiceError(error);
    console.error('[taskService.updateTaskStatus]', mapped.code);
    return { ok: false, error: mapped };
  }
}

/**
 * Mengirim item antrean sekali tanpa membuat antrean baru bila jaringan masih gagal.
 * @param item Item antrean yang sedang diproses oleh offlineQueue.flush.
 * @returns Hasil pengiriman untuk menentukan apakah flush boleh menghapus item.
 */
export async function sendQueuedTaskUpdate(
  item: OfflineQueueItem
): Promise<ApiResponse<unknown>> {
  try {
    if (item.bookingId !== item.payload.bookingId) {
      return {
        ok: false,
        error: {
          code: 'INVALID_QUEUE_ITEM',
          message: 'Data tugas di antrean tidak konsisten.',
          retryable: false,
        },
      };
    }

    let payload = item.payload;
    if (item.localPhotoUri && !payload.photoPath) {
      const upload = await uploadTaskPhoto(item.bookingId, item.localPhotoUri);
      if (!upload.ok) {
        return upload;
      }
      payload = { ...payload, photoPath: upload.data.path };
    }

    const result = await persistTaskUpdate(payload, undefined, false);
    if (!result.ok) {
      return result;
    }
    if (result.data.status !== 'synced') {
      return {
        ok: false,
        error: {
          code: 'QUEUE_SEND_INCOMPLETE',
          message: 'Pembaruan antrean belum tersinkron.',
          retryable: true,
        },
      };
    }
    return { ok: true, data: undefined };
  } catch (error) {
    const mapped = mapServiceError(error);
    console.error('[taskService.sendQueuedTaskUpdate]', mapped.code);
    return { ok: false, error: mapped };
  }
}

/**
 * Mengambil berkas lokal dan mengunggahnya ke bucket privat sesuai peran pengguna.
 * @param bookingId ID booking untuk direktori objek.
 * @param localPhotoUri URI berkas lokal dari kamera/pemilih foto.
 * @returns Path bucket/path untuk disimpan dan signed URL untuk ditampilkan.
 */
export async function uploadTaskPhoto(
  bookingId: string,
  localPhotoUri: string
): Promise<ApiResponse<UploadedTaskPhoto>> {
  try {
    if (!bookingId.trim() || !localPhotoUri.trim()) {
      return {
        ok: false,
        error: {
          code: 'INVALID_PHOTO',
          message: 'ID tugas dan lokasi foto wajib tersedia.',
          retryable: false,
        },
      };
    }

    const authenticated = await getAuthenticatedClient();
    if (!authenticated.ok) {
      return authenticated;
    }

    const response = await fetchWithTimeout(localPhotoUri);
    if (!response.ok) {
      return {
        ok: false,
        error: {
          code: 'LOCAL_PHOTO_UNAVAILABLE',
          message: 'Foto lokal tidak dapat dibaca pada perangkat.',
          retryable: false,
        },
      };
    }

    const photoBlob = await response.blob();
    const mimeType = photoBlob.type.toLowerCase();
    const extensionByMime: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
    };
    const extension = extensionByMime[mimeType];
    if (!extension || photoBlob.size === 0) {
      return {
        ok: false,
        error: {
          code: 'UNSUPPORTED_PHOTO',
          message: 'Format foto harus JPEG, PNG, atau WebP dan tidak boleh kosong.',
          retryable: false,
        },
      };
    }

    const bucket =
      authenticated.data.role === 'driver'
        ? SUPABASE_BUCKETS.HANDOVER_PHOTOS
        : SUPABASE_BUCKETS.INTAKE_PHOTOS;
    const storagePath = `${encodeURIComponent(bookingId)}/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2)}.${extension}`;
    const { error: uploadError } = await authenticated.data.client.storage
      .from(bucket)
      .upload(storagePath, photoBlob, { contentType: mimeType, upsert: false });

    if (uploadError) {
      const mapped = mapServiceError(uploadError);
      console.warn('[taskService.uploadTaskPhoto]', mapped.code);
      return { ok: false, error: mapped };
    }

    const photoPath = `${bucket}/${storagePath}`;
    const signedUrl = await getSignedPhotoUrl(photoPath);
    if (!signedUrl.ok) {
      return signedUrl;
    }

    return {
      ok: true,
      data: { path: photoPath, signedUrl: signedUrl.data },
    };
  } catch (error) {
    const mapped = mapServiceError(error);
    console.error('[taskService.uploadTaskPhoto]', mapped.code);
    return { ok: false, error: mapped };
  }
}

/**
 * Membuat signed URL dari nilai photo_path berformat "bucket/path".
 * @param photoPath Path tersimpan pada riwayat task_updates.
 * @param expiresInSeconds Masa berlaku URL dalam detik.
 * @returns Signed URL sementara atau ApiError terstruktur.
 */
export async function getSignedPhotoUrl(
  photoPath: string,
  expiresInSeconds = SIGNED_URL_EXPIRY_SECONDS
): Promise<ApiResponse<string>> {
  try {
    const [bucketValue, ...pathParts] = photoPath.split('/');
    const bucket = PHOTO_BUCKETS.find((candidate) => candidate === bucketValue);
    const storagePath = pathParts.join('/');
    if (
      !bucket ||
      !storagePath ||
      !Number.isSafeInteger(expiresInSeconds) ||
      expiresInSeconds <= 0
    ) {
      return {
        ok: false,
        error: {
          code: 'INVALID_PHOTO_PATH',
          message: 'Path foto atau masa berlaku signed URL tidak valid.',
          retryable: false,
        },
      };
    }

    const authenticated = await getAuthenticatedClient();
    if (!authenticated.ok) {
      return authenticated;
    }

    const { data, error } = await authenticated.data.client.storage
      .from(bucket)
      .createSignedUrl(storagePath, expiresInSeconds);

    if (error) {
      const mapped = mapServiceError(error);
      console.warn('[taskService.getSignedPhotoUrl]', mapped.code);
      return { ok: false, error: mapped };
    }

    return { ok: true, data: data.signedUrl };
  } catch (error) {
    const mapped = mapServiceError(error);
    console.error('[taskService.getSignedPhotoUrl]', mapped.code);
    return { ok: false, error: mapped };
  }
}
