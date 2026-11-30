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
 * Memantau perubahan lifecycle, auto-flush hanya pada transisi kembali ke active,
 * dan menyediakan sinkronisasi manual beserta jumlah antrean untuk SCR-05.
 * @param options Callback sender antrean dan revalidasi yang disediakan layar pemanggil.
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
  const currentAppStateRef = useRef<AppStateStatus | null>(AppState.currentState);
  const senderRef = useRef(sendQueuedUpdate);
  const revalidateRef = useRef(onRevalidate);

  senderRef.current = sendQueuedUpdate;
  revalidateRef.current = onRevalidate;

  const refreshQueueCount = useCallback(async (): Promise<void> => {
    try {
      const queue = await getQueue();
      if (isMountedRef.current) {
        setQueuedCount(queue.length);
      }
    } catch {
      console.error('[useAppLifecycle.refreshQueueCount]', 'Gagal membaca jumlah antrean.');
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
      } catch {
        console.error('[useAppLifecycle.sendQueuedUpdate]', 'Gagal mengirim item antrean.');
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
    } catch {
      console.error('[useAppLifecycle.syncNow]', 'Sinkronisasi antrean gagal.');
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
      // TODO: Hubungkan ke revalidasi profil remote dari authService saat tersedia.
      await revalidateRef.current();
    } catch {
      console.error('[useAppLifecycle.revalidate]', 'Revalidasi sesi/profil gagal.');
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    void refreshQueueCount();

    let previousState = AppState.currentState;
    currentAppStateRef.current = previousState;
    const subscription = AppState.addEventListener('change', (nextState) => {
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
        } catch {
          console.error('[useAppLifecycle.onActive]', 'Pemulihan aplikasi gagal.');
        }
      })();
    });

    return () => {
      isMountedRef.current = false;
      subscription.remove();
    };
  }, [refreshQueueCount, revalidate, syncNow]);

  return { queuedCount, isSyncing, syncError, syncNow };
}
