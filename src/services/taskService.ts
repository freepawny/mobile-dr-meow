/**
 * @file Layanan operasional tugas internal, pembaruan klinis, dan foto bukti.
 * @layer Services
 */

import { File } from 'expo-file-system';
import { CAMERA_CONFIG, SUPABASE_BUCKETS } from '@/constants/config';
import { apiGet, apiPatch, apiPost } from '@/services/apiClient';
import { enqueue } from '@/services/offlineQueue';
import { getSession } from '@/services/secureStorage';
import { isSupabaseConfigured, supabase } from '@/services/supabaseClient';
import type {
  ApiError,
  ApiResponse,
  AuthSession,
  InternalTaskDTO,
  OfflineQueueItem,
  UpdateTaskRequestDTO,
} from '@/types';
import { isTempNormal } from '@/utils/businessLogic';
import {
  decodeBase64DataUri,
  parseBookingIds,
  parseLatestTaskUpdateList,
  parseTaskList,
  validateUpdatePayload,
} from '@/utils/taskParsers';

const PHOTO_BUCKETS = [SUPABASE_BUCKETS.HANDOVER_PHOTOS, SUPABASE_BUCKETS.INTAKE_PHOTOS] as const;

const BOOKING_SELECT_COLUMNS =
  'id,booking_code,branch_id,cat_name,service_method,grooming_status,dispatch_status,booking_date,time_slot,customer_name,customer_phone,weight_category,temperament,pickup_lat,pickup_lng';

/** Hasil penyimpanan mutasi tugas secara langsung atau tertunda di antrean offline. */
export type TaskUpdateResult =
  | { status: 'synced' }
  | { status: 'pending'; queueId: string };

/** Hasil unggah foto bukti ke Supabase Storage privat. */
export interface UploadedTaskPhoto {
  path: string;
  signedUrl: string;
}

/** Opsi tambahan saat mengirim pembaruan status tugas. */
export interface TaskUpdateOptions {
  localPhotoUri?: string;
  photoSignedUrl?: string;
}

/**
 * Mengambil sesi terautentikasi yang diperlukan layanan internal.
 * @returns ApiResponse berisi AuthSession aktif atau error otorisasi/konfigurasi.
 */
async function requireInternalSession(): Promise<ApiResponse<AuthSession>> {
  const session = await getSession();
  if (!session) {
    return {
      ok: false,
      error: {
        code: 'HTTP_401',
        status: 401,
        message: 'Sesi tidak ditemukan. Silakan masuk kembali.',
        retryable: false,
      },
    };
  }
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error: {
        code: 'CONFIG_ERROR',
        message: 'Konfigurasi layanan belum tersedia.',
        retryable: false,
      },
    };
  }
  return { ok: true, data: session };
}

/**
 * Menentukan apakah kegagalan API layak masuk antrean offline.
 * @param error Objek error terstruktur dari API client.
 * @returns True bila error bersifat jaringan/sementara dan bukan penolakan otorisasi.
 */
function shouldQueueUpdate(error: ApiError): boolean {
  return error.retryable && error.status !== 401 && error.status !== 403;
}

/**
 * Menyimpan mutasi tugas ke antrean offline tanpa menyertakan token atau signed URL.
 * @param payload DTO mutasi tugas yang sudah tervalidasi.
 * @param localPhotoUri URI foto lokal opsional untuk diunggah ulang saat online.
 * @returns Status pending atau error antrean lokal.
 */
async function queueFailedUpdate(
  payload: UpdateTaskRequestDTO,
  localPhotoUri?: string
): Promise<ApiResponse<TaskUpdateResult>> {
  const queueId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const item: OfflineQueueItem = {
    queueId,
    bookingId: payload.bookingId,
    payload,
    createdAt: new Date().toISOString(),
    retryCount: 0,
    ...(localPhotoUri ? { localPhotoUri } : {}),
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
}

/**
 * Membaca berkas foto lokal dari data URI maupun URI berkas perangkat menjadi biner siap unggah.
 * @param localPhotoUri URI gambar dari kamera atau foto simulasi.
 * @returns Data byte ArrayBuffer, MIME type, dan ekstensi berkas.
 */
async function readLocalPhotoBinary(localPhotoUri: string): Promise<
  ApiResponse<{
    body: ArrayBuffer;
    mimeType: string;
    extension: string;
  }>
> {
  if (localPhotoUri.startsWith('data:image/')) {
    const decoded = decodeBase64DataUri(localPhotoUri);
    if (!decoded) {
      return {
        ok: false,
        error: {
          code: 'UNSUPPORTED_PHOTO',
          message: 'Format foto simulasi tidak valid.',
          retryable: false,
        },
      };
    }
    const copy = new Uint8Array(decoded.bytes.byteLength);
    copy.set(decoded.bytes);
    return {
      ok: true,
      data: {
        body: copy.buffer,
        mimeType: decoded.mimeType,
        extension: decoded.extension,
      },
    };
  }

  try {
    const file = new File(localPhotoUri);
    const body = await file.arrayBuffer();

    if (body.byteLength === 0) {
      return {
        ok: false,
        error: {
          code: 'UNSUPPORTED_PHOTO',
          message: 'Berkas foto tidak boleh kosong.',
          retryable: false,
        },
      };
    }

    const lowerExt = file.extension.toLowerCase();
    const lowerUri = localPhotoUri.toLowerCase();
    let mimeType = 'image/jpeg';
    let extension = 'jpg';

    if (lowerExt === '.png' || lowerUri.endsWith('.png')) {
      mimeType = 'image/png';
      extension = 'png';
    } else if (lowerExt === '.webp' || lowerUri.endsWith('.webp')) {
      mimeType = 'image/webp';
      extension = 'webp';
    }

    return { ok: true, data: { body, mimeType, extension } };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal membaca berkas lokal';
    console.error('[taskService.readLocalPhotoBinary]', message);
    return {
      ok: false,
      error: {
        code: 'LOCAL_PHOTO_UNAVAILABLE',
        message: 'Foto lokal tidak dapat dibaca dari perangkat.',
        retryable: false,
      },
    };
  }
}

/**
 * Memperbarui baris bookings dan mencatat riwayat pembaruan ke task_updates.
 * @param payload DTO mutasi tugas.
 * @param options Opsi foto lokal dan signed URL opsional.
 * @param queueOnFailure Apakah kegagalan jaringan harus disimpan ke antrean offline.
 * @returns ApiResponse berisi status sinkronisasi atau error terstruktur.
 */
async function persistTaskUpdate(
  payload: UpdateTaskRequestDTO,
  options: TaskUpdateOptions | undefined,
  queueOnFailure: boolean
): Promise<ApiResponse<TaskUpdateResult>> {
  const validated = validateUpdatePayload(payload, options?.localPhotoUri);
  if (!validated.ok) {
    return validated;
  }

  const auth = await requireInternalSession();
  if (!auth.ok) {
    return auth;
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
    const patchResult = await apiPatch<{ id: string }[]>(
      `/rest/v1/bookings?id=eq.${encodeURIComponent(taskPayload.bookingId)}&select=id`,
      bookingUpdate,
      {
        requiresAuth: true,
        headers: { Prefer: 'return=representation' },
        parse: parseBookingIds,
      }
    );

    if (!patchResult.ok) {
      if (queueOnFailure && shouldQueueUpdate(patchResult.error)) {
        return queueFailedUpdate(taskPayload, options?.localPhotoUri);
      }
      return patchResult;
    }

    if (patchResult.data.length === 0) {
      return {
        ok: false,
        error: {
          code: 'HTTP_404',
          status: 404,
          message: 'Tugas tidak ditemukan atau tidak dapat diakses.',
          retryable: false,
        },
      };
    }
  }

  const historyRecord = {
    booking_id: taskPayload.bookingId,
    updated_by: auth.data.userId,
    actor_role: auth.data.role,
    ...(taskPayload.temperatureC === undefined
      ? {}
      : {
          temperature_c: taskPayload.temperatureC,
          is_temp_normal: isTempNormal(taskPayload.temperatureC),
        }),
    ...(taskPayload.photoPath === undefined ? {} : { photo_path: taskPayload.photoPath }),
    ...(options?.photoSignedUrl === undefined ? {} : { photo_signed_url: options.photoSignedUrl }),
    ...(taskPayload.notes === undefined ? {} : { notes: taskPayload.notes }),
  };

  const historyResult = await apiPost<unknown>('/rest/v1/task_updates', historyRecord, {
    requiresAuth: true,
  });

  if (!historyResult.ok) {
    if (queueOnFailure && shouldQueueUpdate(historyResult.error)) {
      return queueFailedUpdate(taskPayload, options?.localPhotoUri);
    }
    return historyResult;
  }

  return { ok: true, data: { status: 'synced' } };
}

/**
 * Mengambil daftar tugas operasional cabang aktif yang terproteksi RLS.
 * @param signal AbortSignal opsional untuk membatalkan permintaan saat unmount.
 * @returns ApiResponse berisi daftar InternalTaskDTO cabang aktif.
 */
export async function fetchBranchTasks(
  signal?: AbortSignal
): Promise<ApiResponse<InternalTaskDTO[]>> {
  const auth = await requireInternalSession();
  if (!auth.ok) {
    return auth;
  }

  const path =
    `/rest/v1/bookings?branch_id=eq.${encodeURIComponent(auth.data.branchId)}` +
    `&select=${BOOKING_SELECT_COLUMNS}&order=booking_date.asc,time_slot.asc`;

  return apiGet<InternalTaskDTO[]>(path, {
    requiresAuth: true,
    signal,
    parse: parseTaskList,
  });
}

/**
 * Mengambil detail satu tugas beserta catatan klinis dan foto terbaru dari task_updates.
 * @param taskId UUID booking yang ingin ditampilkan di SCR-06.
 * @param signal AbortSignal opsional untuk pembatalan request.
 * @returns ApiResponse berisi InternalTaskDTO lengkap atau error terstruktur.
 */
export async function fetchTaskDetailById(
  taskId: string,
  signal?: AbortSignal
): Promise<ApiResponse<InternalTaskDTO>> {
  const trimmedId = taskId.trim();
  if (!trimmedId) {
    return {
      ok: false,
      error: {
        code: 'INVALID_INPUT',
        message: 'ID tugas tidak valid.',
        retryable: false,
      },
    };
  }

  const auth = await requireInternalSession();
  if (!auth.ok) {
    return auth;
  }

  const bookingPath =
    `/rest/v1/bookings?id=eq.${encodeURIComponent(trimmedId)}` +
    `&branch_id=eq.${encodeURIComponent(auth.data.branchId)}&select=${BOOKING_SELECT_COLUMNS}`;
  const bookingResult = await apiGet<InternalTaskDTO[]>(bookingPath, {
    requiresAuth: true,
    signal,
    parse: parseTaskList,
  });

  if (!bookingResult.ok) {
    return bookingResult;
  }

  const task = bookingResult.data[0];
  if (!task) {
    return {
      ok: false,
      error: {
        code: 'HTTP_404',
        status: 404,
        message: 'Tugas tidak ditemukan atau bukan milik cabang Anda.',
        retryable: false,
      },
    };
  }

  const updatesPath =
    `/rest/v1/task_updates?booking_id=eq.${encodeURIComponent(trimmedId)}` +
    '&select=temperature_c,is_temp_normal,photo_path,photo_signed_url,notes' +
    '&order=created_at.desc&limit=1';
  const updatesResult = await apiGet(updatesPath, {
    requiresAuth: true,
    signal,
    parse: parseLatestTaskUpdateList,
  });

  if (!updatesResult.ok || updatesResult.data.length === 0) {
    return { ok: true, data: task };
  }

  const latest = updatesResult.data[0];
  let resolvedSignedUrl = latest.photoSignedUrl;
  if (latest.photoPath) {
    const refreshed = await getSignedPhotoUrl(latest.photoPath);
    if (refreshed.ok) {
      resolvedSignedUrl = refreshed.data;
    }
  }

  return {
    ok: true,
    data: {
      ...task,
      ...(latest.temperatureC === undefined ? {} : { temperatureC: latest.temperatureC }),
      ...(latest.isTempNormal === undefined ? {} : { isTempNormal: latest.isTempNormal }),
      ...(latest.photoPath === undefined ? {} : { photoPath: latest.photoPath }),
      ...(resolvedSignedUrl === undefined ? {} : { photoSignedUrl: resolvedSignedUrl }),
      ...(latest.notes === undefined ? {} : { notes: latest.notes }),
    },
  };
}

/**
 * Memperbarui status tugas dan skrining klinis; otomatis masuk antrean offline bila gagal jaringan.
 * @param payload Data pembaruan status, suhu, temperamen, dan path foto.
 * @param options URI foto lokal opsional untuk tunda-unggah offline dan signed URL untuk guest.
 * @returns Status synced atau pending beserta queueId.
 */
export async function updateTaskStatus(
  payload: UpdateTaskRequestDTO,
  options?: TaskUpdateOptions
): Promise<ApiResponse<TaskUpdateResult>> {
  return persistTaskUpdate(payload, options, true);
}

/**
 * Mengirim satu item antrean offline tanpa menduplikasi antrean ketika masih gagal jaringan.
 * @param item Item antrean FIFO dari offlineQueue.flush.
 * @returns ApiResponse hasil pengiriman untuk menentukan penghapusan item antrean.
 */
export async function sendQueuedTaskUpdate(
  item: OfflineQueueItem
): Promise<ApiResponse<unknown>> {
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
  let photoSignedUrl: string | undefined;

  if (item.localPhotoUri && !payload.photoPath) {
    const uploadResult = await uploadTaskPhoto(item.bookingId, item.localPhotoUri);
    if (!uploadResult.ok) {
      return uploadResult;
    }
    payload = { ...payload, photoPath: uploadResult.data.path };
    photoSignedUrl = uploadResult.data.signedUrl;
  }

  const result = await persistTaskUpdate(payload, { photoSignedUrl }, false);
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
}

/**
 * Mengunggah foto bukti dari berkas lokal atau data URI ke bucket privat cabang di Supabase Storage.
 * @param bookingId UUID booking tujuan direktori penyimpanan.
 * @param localPhotoUri URI gambar lokal atau data URI simulasi.
 * @returns Path bucket/objek dan signed URL berbatas waktu.
 */
export async function uploadTaskPhoto(
  bookingId: string,
  localPhotoUri: string
): Promise<ApiResponse<UploadedTaskPhoto>> {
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

  const auth = await requireInternalSession();
  if (!auth.ok) {
    return auth;
  }

  const binaryResult = await readLocalPhotoBinary(localPhotoUri);
  if (!binaryResult.ok) {
    return binaryResult;
  }

  const bucket =
    auth.data.role === 'driver'
      ? SUPABASE_BUCKETS.HANDOVER_PHOTOS
      : SUPABASE_BUCKETS.INTAKE_PHOTOS;
  const storagePath =
    `${auth.data.branchId}/${encodeURIComponent(bookingId)}/` +
    `${Date.now()}-${Math.random().toString(36).slice(2)}.${binaryResult.data.extension}`;

  try {
    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(storagePath, binaryResult.data.body, {
        contentType: binaryResult.data.mimeType,
        upsert: false,
      });

    if (uploadError) {
      console.warn('[taskService.uploadTaskPhoto]', uploadError.message);
      return {
        ok: false,
        error: {
          code: 'STORAGE_UPLOAD_FAILED',
          message: 'Foto gagal diunggah ke server. Coba lagi saat koneksi stabil.',
          retryable: true,
        },
      };
    }

    const photoPath = `${bucket}/${storagePath}`;
    const signedUrlResult = await getSignedPhotoUrl(
      photoPath,
      CAMERA_CONFIG.GUEST_SIGNED_URL_EXPIRY_SECONDS
    );
    if (!signedUrlResult.ok) {
      return signedUrlResult;
    }

    return {
      ok: true,
      data: { path: photoPath, signedUrl: signedUrlResult.data },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal mengunggah foto';
    console.error('[taskService.uploadTaskPhoto]', message);
    return {
      ok: false,
      error: {
        code: 'NETWORK_ERROR',
        message: 'Tidak dapat mengunggah foto ke server saat ini.',
        retryable: true,
      },
    };
  }
}

/**
 * Membuat signed URL berbatas waktu untuk membaca foto bukti dari bucket privat.
 * @param photoPath Path berformat "bucket/branchId/bookingId/filename".
 * @param expiresInSeconds Masa berlaku URL dalam detik.
 * @returns ApiResponse berisi signed URL atau error terstruktur.
 */
export async function getSignedPhotoUrl(
  photoPath: string,
  expiresInSeconds: number = CAMERA_CONFIG.SIGNED_URL_EXPIRY_SECONDS
): Promise<ApiResponse<string>> {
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

  const auth = await requireInternalSession();
  if (!auth.ok) {
    return auth;
  }

  try {
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(storagePath, expiresInSeconds);

    if (error || !data?.signedUrl) {
      console.warn('[taskService.getSignedPhotoUrl]', error?.message ?? 'Signed URL kosong');
      return {
        ok: false,
        error: {
          code: 'SIGNED_URL_FAILED',
          message: 'Tautan pratinjau foto tidak dapat dibuat saat ini.',
          retryable: true,
        },
      };
    }

    return { ok: true, data: data.signedUrl };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal membuat signed URL';
    console.error('[taskService.getSignedPhotoUrl]', message);
    return {
      ok: false,
      error: {
        code: 'NETWORK_ERROR',
        message: 'Gagal memuat tautan foto dari server.',
        retryable: true,
      },
    };
  }
}
