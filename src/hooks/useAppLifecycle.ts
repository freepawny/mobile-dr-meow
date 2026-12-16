/**
 * @file Menghubungkan transisi AppState dengan sinkronisasi antrean dan revalidasi sesi.
 * @layer Hooks
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { flush, getQueue } from '@/services/offlineQueue';
import type { ApiResponse, OfflineQueueItem } from '@/types';

/** Callback yang dipakai untuk mengirim satu item antrean dan memvalidasi sesi/profil. */
export interface UseAppLifecycleOptions {
  sendQueuedUpdate: (item: OfflineQueueItem) => Promise<ApiResponse<unknown>>;
  onRevalidate: () => Promise<void>;
}

/** State lifecycle yang dikonsumsi layar operasional internal. */
export interface UseAppLifecycleResult {
  queuedCount: number;
  isSyncing: boolean;
  syncError: string | null;
  syncNow: () => Promise<ApiResponse<number>>;
}

/**
 * Menormalkan status AppState mentah dari React Native menjadi AppStateStatus yang ketat.
 * @param value Nilai status mentah AppState.currentState.
 * @returns Status AppStateStatus yang terjamin valid.
 */
function normalizeAppState(value: string | null | undefined): AppStateStatus {
  if (
    value === 'active' ||
    value === 'background' ||
    value === 'inactive' ||
    value === 'extension'
  ) {
    return value;
  }
  return 'unknown';
}

/**
 * Memantau perubahan lifecycle, auto-flush pada transisi kembali ke active,
 * dan menyediakan sinkronisasi manual beserta jumlah antrean untuk SCR-05.
 * @param options Callback sender antrean dan revalidasi yang disediakan hook/layar pemanggil.
 * @returns Jumlah antrean, status sinkronisasi, error terakhir, dan aksi syncNow.
 */
export function useAppLifecycle({
  sendQueuedUpdate,
  onRevalidate,
}: UseAppLifecycleOptions): UseAppLifecycleResult {
  const [queuedCount, setQueuedCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const isMountedRef = useRef<boolean>(false);
  const isSyncingRef = useRef<boolean>(false);
  const currentAppStateRef = useRef<AppStateStatus>(normalizeAppState(AppState.currentState));
  const senderRef = useRef(sendQueuedUpdate);
  const revalidateRef = useRef(onRevalidate);

  useEffect(() => {
    senderRef.current = sendQueuedUpdate;
    revalidateRef.current = onRevalidate;
  }, [onRevalidate, sendQueuedUpdate]);

  const refreshQueueCount = useCallback(async (): Promise<void> => {
    try {
      const queue = await getQueue();
      if (isMountedRef.current) {
        setQueuedCount(queue.length);
      }
    } catch (error) {
      console.error(
        '[useAppLifecycle.refreshQueueCount]',
        error instanceof Error ? error.message : 'Gagal membaca jumlah antrean.'
      );
    }
  }, []);

  const sendActiveQueueItem = useCallback(
    async (item: OfflineQueueItem): Promise<ApiResponse<unknown>> => {
      try {
        if (!isMountedRef.current || currentAppStateRef.current !== 'active') {
          return {
            ok: false,
            error: {
              code: 'APP_NOT_ACTIVE',
              message: 'Sinkronisasi dijeda karena aplikasi tidak aktif.',
              retryable: true,
            },
          };
        }
        return await senderRef.current(item);
      } catch (error) {
        console.error(
          '[useAppLifecycle.sendActiveQueueItem]',
          error instanceof Error ? error.message : 'Gagal mengirim item antrean.'
        );
        return {
          ok: false,
          error: {
            code: 'QUEUE_SEND_FAILED',
            message: 'Item antrean gagal dikirim.',
            retryable: true,
          },
        };
      }
    },
    []
  );

  const syncNow = useCallback(async (): Promise<ApiResponse<number>> => {
    if (isSyncingRef.current) {
      return {
        ok: false,
        error: {
          code: 'FLUSH_IN_PROGRESS',
          message: 'Sinkronisasi antrean sedang berjalan.',
          retryable: true,
        },
      };
    }

    isSyncingRef.current = true;
    if (isMountedRef.current) {
      setIsSyncing(true);
      setSyncError(null);
    }

    try {
      const result = await flush(sendActiveQueueItem);
      if (isMountedRef.current) {
        setSyncError(result.ok ? null : result.error.message);
      }
      return result;
    } catch (error) {
      console.error(
        '[useAppLifecycle.syncNow]',
        error instanceof Error ? error.message : 'Sinkronisasi antrean gagal.'
      );
      const result: ApiResponse<number> = {
        ok: false,
        error: {
          code: 'QUEUE_FLUSH_FAILED',
          message: 'Sinkronisasi antrean gagal.',
          retryable: true,
        },
      };
      if (isMountedRef.current) {
        setSyncError(result.error.message);
      }
      return result;
    } finally {
      isSyncingRef.current = false;
      if (isMountedRef.current) {
        setIsSyncing(false);
      }
      await refreshQueueCount();
    }
  }, [refreshQueueCount, sendActiveQueueItem]);

  const revalidate = useCallback(async (): Promise<void> => {
    try {
      await revalidateRef.current();
    } catch (error) {
      console.error(
        '[useAppLifecycle.revalidate]',
        error instanceof Error ? error.message : 'Revalidasi sesi/profil gagal.'
      );
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    let cancelled = false;

    void getQueue()
      .then((queue) => {
        if (!cancelled && isMountedRef.current) {
          setQueuedCount(queue.length);
        }
      })
      .catch((error) => {
        console.error(
          '[useAppLifecycle.initQueue]',
          error instanceof Error ? error.message : 'Gagal membaca jumlah antrean awal.'
        );
      });

    let previousState: AppStateStatus = normalizeAppState(AppState.currentState);
    currentAppStateRef.current = previousState;

    const subscription = AppState.addEventListener('change', (nextState) => {
      if (!isMountedRef.current) {
        return;
      }

      const cameFromInactive =
        previousState === 'background' || previousState === 'inactive';
      previousState = nextState;
      currentAppStateRef.current = nextState;

      if (nextState !== 'active' || !cameFromInactive) {
        return;
      }

      void (async () => {
        try {
          await Promise.all([syncNow(), revalidate()]);
        } catch (error) {
          console.error(
            '[useAppLifecycle.onActive]',
            error instanceof Error ? error.message : 'Pemulihan aplikasi gagal.'
          );
        }
      })();
    });

    return () => {
      cancelled = true;
      isMountedRef.current = false;
      subscription.remove();
    };
  }, [revalidate, syncNow]);

  return { queuedCount, isSyncing, syncError, syncNow };
}
