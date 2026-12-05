/**
 * @file Antrean lokal untuk menyimpan dan menyinkronkan mutasi tugas saat offline.
 * @layer Services
 */

import { STORAGE_KEYS } from '@/constants/config';
import { getStorageJson, setStorageJson } from '@/services/storageService';
import type {
  ApiResponse,
  OfflineQueueItem,
  UpdateTaskRequestDTO,
} from '@/types';

type QueueSender = (item: OfflineQueueItem) => Promise<ApiResponse<unknown>>;

let isFlushing = false;
let queueOperation: Promise<void> = Promise.resolve();

/**
 * Menjalankan operasi antrean secara berurutan agar pembacaan dan penulisan tidak saling menimpa.
 * @param operation Operasi storage yang perlu dijalankan secara atomik terhadap operasi antrean lain.
 * @returns Hasil operasi.
 */
function withQueueLock<T>(operation: () => Promise<T>): Promise<T> {
  const previousOperation = queueOperation;
  let releaseOperation: () => void = () => undefined;
  queueOperation = new Promise<void>((resolve) => {
    releaseOperation = resolve;
  });

  return previousOperation.then(operation).finally(releaseOperation);
}

/**
 * Memastikan nilai merupakan objek biasa sebelum validasi struktur.
 * @param value Nilai yang akan diperiksa.
 * @returns True bila nilai berupa objek non-null dan bukan array.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Memastikan objek hanya berisi properti yang diizinkan.
 * @param value Objek yang akan diperiksa.
 * @param allowedKeys Daftar properti yang diizinkan.
 * @returns True bila seluruh properti dikenal.
 */
function hasOnlyKeys(value: Record<string, unknown>, allowedKeys: readonly string[]): boolean {
  return Object.keys(value).every((key) => allowedKeys.includes(key));
}

/**
 * Menolak string yang menyerupai JWT agar kredensial tidak masuk ke storage antrean.
 * @param value String yang akan diperiksa.
 * @returns True bila string aman untuk disimpan.
 */
function isSafeString(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    !/[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/.test(value)
  );
}

/**
 * Memvalidasi payload pembaruan tugas dan membangun objek baru dari field yang diizinkan.
 * @param raw Payload mentah dari storage atau pemanggil.
 * @returns Payload valid atau null bila bentuknya tidak valid atau mengandung JWT.
 */
function sanitizeTaskPayload(raw: unknown): UpdateTaskRequestDTO | null {
  if (
    !isRecord(raw) ||
    !hasOnlyKeys(raw, [
      'bookingId',
      'groomingStatus',
      'dispatchStatus',
      'temperatureC',
      'temperament',
      'photoPath',
      'notes',
    ]) ||
    !isSafeString(raw.bookingId) ||
    raw.bookingId.trim().length === 0
  ) {
    return null;
  }

  const payload: UpdateTaskRequestDTO = { bookingId: raw.bookingId };

  if (raw.groomingStatus !== undefined) {
    if (
      raw.groomingStatus !== 'waiting' &&
      raw.groomingStatus !== 'bathing' &&
      raw.groomingStatus !== 'drying_finishing' &&
      raw.groomingStatus !== 'ready'
    ) {
      return null;
    }
    payload.groomingStatus = raw.groomingStatus;
  }

  if (raw.dispatchStatus !== undefined) {
    if (
      raw.dispatchStatus !== 'assigned' &&
      raw.dispatchStatus !== 'heading_to_location' &&
      raw.dispatchStatus !== 'picked_up' &&
      raw.dispatchStatus !== 'delivering_home' &&
      raw.dispatchStatus !== 'completed'
    ) {
      return null;
    }
    payload.dispatchStatus = raw.dispatchStatus;
  }

  if (raw.temperatureC !== undefined) {
    if (typeof raw.temperatureC !== 'number' || !Number.isFinite(raw.temperatureC)) {
      return null;
    }
    payload.temperatureC = raw.temperatureC;
  }

  if (raw.temperament !== undefined) {
    if (
      raw.temperament !== 'normal' &&
      raw.temperament !== 'anxious' &&
      raw.temperament !== 'aggressive'
    ) {
      return null;
    }
    payload.temperament = raw.temperament;
  }

  if (raw.photoPath !== undefined) {
    if (!isSafeString(raw.photoPath)) {
      return null;
    }
    payload.photoPath = raw.photoPath;
  }

  if (raw.notes !== undefined) {
    if (!isSafeString(raw.notes)) {
      return null;
    }
    payload.notes = raw.notes;
  }

  return payload;
}

/**
 * Memvalidasi satu item antrean dan menyimpan hanya field DTO yang diizinkan.
 * @param raw Item mentah yang akan divalidasi.
 * @returns Item antrean bersih atau null bila bentuknya tidak valid.
 */
function sanitizeQueueItem(raw: unknown): OfflineQueueItem | null {
  if (
    !isRecord(raw) ||
    !hasOnlyKeys(raw, [
      'queueId',
      'bookingId',
      'payload',
      'localPhotoUri',
      'createdAt',
      'retryCount',
    ]) ||
    !isSafeString(raw.queueId) ||
    raw.queueId.trim().length === 0 ||
    !isSafeString(raw.bookingId) ||
    raw.bookingId.trim().length === 0 ||
    !isSafeString(raw.createdAt) ||
    Number.isNaN(Date.parse(raw.createdAt)) ||
    typeof raw.retryCount !== 'number' ||
    !Number.isSafeInteger(raw.retryCount) ||
    raw.retryCount < 0
  ) {
    return null;
  }

  const payload = sanitizeTaskPayload(raw.payload);
  if (!payload || payload.bookingId !== raw.bookingId) {
    return null;
  }

  const item: OfflineQueueItem = {
    queueId: raw.queueId,
    bookingId: raw.bookingId,
    payload,
    createdAt: raw.createdAt,
    retryCount: raw.retryCount,
  };

  if (raw.localPhotoUri !== undefined) {
    if (!isSafeString(raw.localPhotoUri)) {
      return null;
    }
    item.localPhotoUri = raw.localPhotoUri;
  }

  return item;
}

/**
 * Memvalidasi antrean lengkap dan menolak ID yang terduplikasi.
 * @param raw Nilai mentah hasil baca storage.
 * @returns Antrean bersih atau null bila ada item invalid/duplikat.
 */
function sanitizeQueue(raw: unknown): OfflineQueueItem[] | null {
  if (!Array.isArray(raw)) {
    return null;
  }

  const queue: OfflineQueueItem[] = [];
  const queueIds = new Set<string>();

  for (const rawItem of raw) {
    const item = sanitizeQueueItem(rawItem);
    if (!item || queueIds.has(item.queueId)) {
      return null;
    }
    queueIds.add(item.queueId);
    queue.push(item);
  }

  return queue;
}

/**
 * Menambahkan item secara idempoten berdasarkan queueId.
 * @param item Mutasi tugas yang akan disimpan untuk sinkronisasi.
 * @returns True bila item sudah ada atau berhasil disimpan, false bila validasi/storage gagal.
 */
export async function enqueue(item: OfflineQueueItem): Promise<boolean> {
  try {
    const sanitizedItem = sanitizeQueueItem(item);
    if (!sanitizedItem) {
      console.warn('[offlineQueue.enqueue]', 'Item antrean tidak valid atau mengandung data sensitif.');
      return false;
    }

    return await withQueueLock(async () => {
      const queue = await getStorageJson(STORAGE_KEYS.PENDING_TASK_UPDATES, sanitizeQueue, []);
      if (queue.some((queuedItem) => queuedItem.queueId === sanitizedItem.queueId)) {
        return true;
      }
      return setStorageJson(
        STORAGE_KEYS.PENDING_TASK_UPDATES,
        [...queue, sanitizedItem],
        sanitizeQueue
      );
    });
  } catch (error) {
    console.error(
      '[offlineQueue.enqueue]',
      error instanceof Error ? error.message : 'Gagal menambahkan item ke antrean lokal.'
    );
    return false;
  }
}

/**
 * Mengambil antrean tervalidasi dari storage lokal.
 * @returns Salinan antrean FIFO yang tidak mengandung field di luar kontrak DTO.
 */
export async function getQueue(): Promise<OfflineQueueItem[]> {
  try {
    return await withQueueLock(() =>
      getStorageJson(STORAGE_KEYS.PENDING_TASK_UPDATES, sanitizeQueue, [])
    );
  } catch (error) {
    console.error(
      '[offlineQueue.getQueue]',
      error instanceof Error ? error.message : 'Gagal membaca antrean lokal.'
    );
    return [];
  }
}

/**
 * Mengirim item secara FIFO dan menghapus tiap item segera setelah pengiriman berhasil.
 * @param sendItem Fungsi pengirim yang menjalankan mutasi jaringan untuk satu item.
 * @returns Jumlah item yang berhasil dikirim atau error ketika sinkronisasi berhenti.
 */
export async function flush(sendItem: QueueSender): Promise<ApiResponse<number>> {
  if (isFlushing) {
    return {
      ok: false,
      error: {
        code: 'FLUSH_IN_PROGRESS',
        message: 'Sinkronisasi antrean sedang berjalan.',
        retryable: true,
      },
    };
  }

  isFlushing = true;
  try {
    let flushedCount = 0;

    while (true) {
      const queue = await withQueueLock(() =>
        getStorageJson(STORAGE_KEYS.PENDING_TASK_UPDATES, sanitizeQueue, [])
      );
      const nextItem = queue[0];
      if (!nextItem) {
        return { ok: true, data: flushedCount };
      }

      const response = await sendItem(nextItem);
      if (!response.ok) {
        return {
          ok: false,
          error: {
            code: response.error.code,
            ...(response.error.status === undefined ? {} : { status: response.error.status }),
            message: 'Sinkronisasi berhenti karena item antrean gagal dikirim.',
            retryable: response.error.retryable,
          },
        };
      }

      const saved = await withQueueLock(async () => {
        const latestQueue = await getStorageJson(
          STORAGE_KEYS.PENDING_TASK_UPDATES,
          sanitizeQueue,
          []
        );
        if (latestQueue[0]?.queueId !== nextItem.queueId) {
          return false;
        }
        return setStorageJson(
          STORAGE_KEYS.PENDING_TASK_UPDATES,
          latestQueue.slice(1),
          sanitizeQueue
        );
      });

      if (!saved) {
        return {
          ok: false,
          error: {
            code: 'QUEUE_PERSISTENCE_FAILED',
            message: 'Item berhasil dikirim, tetapi perubahan antrean gagal disimpan.',
            retryable: true,
          },
        };
      }

      flushedCount += 1;
    }
  } catch (error) {
    console.error(
      '[offlineQueue.flush]',
      error instanceof Error ? error.message : 'Sinkronisasi antrean gagal.'
    );
    return {
      ok: false,
      error: {
        code: 'QUEUE_FLUSH_FAILED',
        message: 'Sinkronisasi antrean gagal. Item yang belum tersinkron tetap disimpan.',
        retryable: true,
      },
    };
  } finally {
    isFlushing = false;
  }
}
