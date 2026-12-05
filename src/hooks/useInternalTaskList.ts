/**
 * @file Hook pengelolaan daftar tugas cabang, status offline, sinkronisasi, dan logout bersih (SCR-05).
 * @layer Hooks
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useAppLifecycle } from '@/hooks/useAppLifecycle';
import { fetchBranchTasks, sendQueuedTaskUpdate } from '@/services/taskService';
import type { InternalTaskDTO } from '@/types';

/** Kontrak state dan aksi yang dikonsumsi oleh layar SCR-05. */
export interface UseInternalTaskListResult {
  tasks: InternalTaskDTO[];
  isLoading: boolean;
  isOffline: boolean;
  errorMessage: string | null;
  queuedCount: number;
  isSyncing: boolean;
  syncError: string | null;
  isLoggingOut: boolean;
  reloadTasks: () => void;
  handleSync: () => Promise<void>;
  handleLogout: () => Promise<void>;
}

/**
 * Mengelola pemuatan daftar tugas cabang dengan AbortController, auto-flush AppState, dan logout.
 * @returns State daftar tugas, indikator antrean/jaringan, dan aksi kontrol SCR-05.
 */
export function useInternalTaskList(): UseInternalTaskListResult {
  const { signOutLocal, revalidateSession } = useAuth();
  const [tasks, setTasks] = useState<InternalTaskDTO[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);
  const [reloadTick, setReloadTick] = useState<number>(0);
  const isMountedRef = useRef<boolean>(false);

  const reloadTasks = useCallback(() => {
    setIsLoading(true);
    setErrorMessage(null);
    setReloadTick((previous) => previous + 1);
  }, []);

  const handleRevalidateAndRefresh = useCallback(async (): Promise<void> => {
    await revalidateSession();
    if (isMountedRef.current) {
      setReloadTick((previous) => previous + 1);
    }
  }, [revalidateSession]);

  const lifecycle = useAppLifecycle({
    sendQueuedUpdate: sendQueuedTaskUpdate,
    onRevalidate: handleRevalidateAndRefresh,
  });

  useEffect(() => {
    isMountedRef.current = true;
    const controller = new AbortController();

    const loadTasksAsync = async () => {
      try {
        const result = await fetchBranchTasks(controller.signal);
        if (!isMountedRef.current || controller.signal.aborted) {
          return;
        }
        if (!result.ok) {
          setErrorMessage(result.error.message);
          setIsOffline(
            result.error.retryable ||
              ['OFFLINE', 'NETWORK_ERROR', 'TIMEOUT', 'HTTP_408'].includes(result.error.code)
          );
          setIsLoading(false);
          return;
        }
        setTasks(result.data);
        setIsOffline(false);
        setErrorMessage(null);
        setIsLoading(false);
      } catch (error) {
        console.error(
          '[useInternalTaskList.loadTasksAsync]',
          error instanceof Error ? error.message : 'Gagal memuat daftar tugas.'
        );
        if (isMountedRef.current && !controller.signal.aborted) {
          setErrorMessage('Daftar tugas gagal dimuat. Silakan coba lagi.');
          setIsOffline(true);
          setIsLoading(false);
        }
      }
    };

    void loadTasksAsync();

    return () => {
      isMountedRef.current = false;
      controller.abort();
    };
  }, [reloadTick]);

  const handleSync = useCallback(async (): Promise<void> => {
    try {
      const result = await lifecycle.syncNow();
      if (!isMountedRef.current) {
        return;
      }
      if (!result.ok) {
        setErrorMessage(result.error.message);
        return;
      }
      setErrorMessage(null);
      setReloadTick((previous) => previous + 1);
    } catch (error) {
      console.error(
        '[useInternalTaskList.handleSync]',
        error instanceof Error ? error.message : 'Sinkronisasi antrean gagal.'
      );
      if (isMountedRef.current) {
        setErrorMessage('Sinkronisasi gagal. Antrean lokal tetap tersedia.');
      }
    }
  }, [lifecycle]);

  const handleLogout = useCallback(async (): Promise<void> => {
    setIsLoggingOut(true);
    try {
      await signOutLocal();
    } catch (error) {
      console.error(
        '[useInternalTaskList.handleLogout]',
        error instanceof Error ? error.message : 'Gagal keluar dari sesi lokal.'
      );
      Alert.alert('Logout gagal', 'Sesi belum dapat dihapus. Silakan coba lagi.');
    } finally {
      if (isMountedRef.current) {
        setIsLoggingOut(false);
      }
    }
  }, [signOutLocal]);

  return {
    tasks,
    isLoading,
    isOffline,
    errorMessage,
    queuedCount: lifecycle.queuedCount,
    isSyncing: lifecycle.isSyncing,
    syncError: lifecycle.syncError,
    isLoggingOut,
    reloadTasks,
    handleSync,
    handleLogout,
  };
}
