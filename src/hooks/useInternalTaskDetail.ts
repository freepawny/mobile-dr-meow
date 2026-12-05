/**
 * @file Hook pengelolaan detail tugas internal, skrining suhu/temperamen, dan unggah foto tahan-offline (SCR-06).
 * @layer Hooks
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouteGuard } from '@/hooks/useRouteGuard';
import { fetchTaskDetailById, updateTaskStatus, uploadTaskPhoto } from '@/services/taskService';
import type {
  BookingStatus,
  CatTemperament,
  DispatchStatus,
  InternalRole,
  InternalTaskDTO,
  UpdateTaskRequestDTO,
} from '@/types';
import { isTempNormal } from '@/utils/businessLogic';
import { isBookingStatus, isDispatchStatus } from '@/utils/taskParsers';

const GROOMING_STEPS: Partial<Record<BookingStatus, BookingStatus>> = {
  waiting: 'bathing',
  bathing: 'drying_finishing',
  drying_finishing: 'ready',
};

const DISPATCH_STEPS: Partial<Record<DispatchStatus, DispatchStatus>> = {
  assigned: 'heading_to_location',
  heading_to_location: 'picked_up',
  picked_up: 'delivering_home',
  delivering_home: 'completed',
};

/** Kontrak state dan handler aksi untuk layar detail tugas SCR-06. */
export interface UseInternalTaskDetailResult {
  isChecking: boolean;
  isAuthorized: boolean;
  role: InternalRole | null;
  task: InternalTaskDTO | null;
  isLoading: boolean;
  errorMessage: string | null;
  successMessage: string | null;
  temperatureInput: string;
  setTemperatureInput: (value: string) => void;
  showTemperatureWarning: boolean;
  selectedTemperament: CatTemperament;
  setSelectedTemperament: (value: CatTemperament) => void;
  notesInput: string;
  setNotesInput: (value: string) => void;
  nextGroomingStatus?: BookingStatus;
  nextDispatchStatus?: DispatchStatus;
  driverTaskEligible: boolean;
  isSubmitting: boolean;
  isUploadingPhoto: boolean;
  isCameraVisible: boolean;
  openCamera: () => void;
  closeCamera: () => void;
  previewPhotoUri: string | null;
  reloadTask: () => void;
  handleUpdateStatus: (status: BookingStatus | DispatchStatus) => Promise<void>;
  handleCapturePhoto: (localUri: string) => Promise<void>;
}

/**
 * Mengelola pemuatan detail tugas dengan AbortController, skrining klinis, dan foto tahan-offline.
 * @param rawTaskId ID tugas dari parameter rute Expo Router.
 * @returns State dan callback lengkap untuk layar SCR-06.
 */
export function useInternalTaskDetail(
  rawTaskId: string | string[] | undefined
): UseInternalTaskDetailResult {
  const taskId = typeof rawTaskId === 'string' ? rawTaskId.trim() : '';
  const { isChecking, isAuthorized, session } = useRouteGuard();
  const sessionId = session?.userId ?? null;
  const role: InternalRole | null = session?.role ?? null;

  const [task, setTask] = useState<InternalTaskDTO | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(taskId));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [temperatureInput, setTemperatureInput] = useState<string>('');
  const [selectedTemperament, setSelectedTemperament] = useState<CatTemperament>('normal');
  const [notesInput, setNotesInput] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState<boolean>(false);
  const [isCameraVisible, setIsCameraVisible] = useState<boolean>(false);
  const [localPhotoUri, setLocalPhotoUri] = useState<string | null>(null);
  const [photoSignedUrl, setPhotoSignedUrl] = useState<string | null>(null);
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);

  const isMountedRef = useRef<boolean>(false);

  const reloadTask = useCallback(() => {
    if (!taskId) {
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    setReloadTick((previous) => previous + 1);
  }, [taskId]);

  useEffect(() => {
    isMountedRef.current = true;
    if (isChecking || !sessionId || !taskId) {
      return () => {
        isMountedRef.current = false;
      };
    }

    const controller = new AbortController();

    const loadDetailAsync = async () => {
      try {
        const result = await fetchTaskDetailById(taskId, controller.signal);
        if (!isMountedRef.current || controller.signal.aborted) {
          return;
        }
        if (!result.ok) {
          setTask(null);
          setErrorMessage(result.error.message);
          setIsLoading(false);
          return;
        }

        const loaded = result.data;
        setTask(loaded);
        setSelectedTemperament(loaded.temperament);
        setNotesInput(loaded.notes ?? '');
        setPhotoSignedUrl(loaded.photoSignedUrl ?? null);
        setPhotoPath(loaded.photoPath ?? null);
        setLocalPhotoUri(null);
        setTemperatureInput(loaded.temperatureC === undefined ? '' : String(loaded.temperatureC));
        setErrorMessage(null);
        setIsLoading(false);
      } catch (error) {
        console.error(
          '[useInternalTaskDetail.loadDetailAsync]',
          error instanceof Error ? error.message : 'Gagal memuat detail tugas.'
        );
        if (isMountedRef.current && !controller.signal.aborted) {
          setTask(null);
          setErrorMessage('Detail tugas gagal dimuat. Silakan coba lagi.');
          setIsLoading(false);
        }
      }
    };

    void loadDetailAsync();

    return () => {
      isMountedRef.current = false;
      controller.abort();
    };
  }, [isChecking, reloadTick, sessionId, taskId]);

  const temperatureC = useMemo(() => {
    if (!temperatureInput.trim()) {
      return null;
    }
    const parsed = Number(temperatureInput.replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : null;
  }, [temperatureInput]);

  const showTemperatureWarning =
    role === 'staff' && temperatureC !== null && !isTempNormal(temperatureC);
  const nextGroomingStatus = task ? GROOMING_STEPS[task.groomingStatus] : undefined;
  const currentDispatchStatus = task?.dispatchStatus ?? 'assigned';
  const nextDispatchStatus = DISPATCH_STEPS[currentDispatchStatus];
  const driverTaskEligible =
    task?.serviceMethod === 'pick_up_delivery' || task?.serviceMethod === 'house_call';

  const openCamera = useCallback(() => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsCameraVisible(true);
  }, []);

  const closeCamera = useCallback(() => {
    setIsCameraVisible(false);
  }, []);

  const handleCapturePhoto = useCallback(
    async (uri: string): Promise<void> => {
      if (!task || isUploadingPhoto) {
        return;
      }
      setLocalPhotoUri(uri);
      setIsUploadingPhoto(true);
      setErrorMessage(null);
      setSuccessMessage(null);

      try {
        const result = await uploadTaskPhoto(task.id, uri);
        if (!isMountedRef.current) {
          return;
        }
        if (result.ok) {
          setPhotoPath(result.data.path);
          setPhotoSignedUrl(result.data.signedUrl);
          setLocalPhotoUri(null);
          setSuccessMessage('Foto bukti berhasil diunggah.');
          return;
        }
        if (result.error.retryable) {
          setPhotoPath(null);
          setPhotoSignedUrl(null);
          setSuccessMessage(
            'Koneksi sedang offline: foto disimpan lokal dan akan diunggah saat sinkronisasi.'
          );
          return;
        }
        setLocalPhotoUri(null);
        setErrorMessage(result.error.message);
      } catch (error) {
        console.error(
          '[useInternalTaskDetail.handleCapturePhoto]',
          error instanceof Error ? error.message : 'Gagal memproses foto tugas.'
        );
        if (isMountedRef.current) {
          setSuccessMessage(
            'Koneksi sedang offline: foto disimpan lokal dan akan diunggah saat sinkronisasi.'
          );
        }
      } finally {
        if (isMountedRef.current) {
          setIsUploadingPhoto(false);
        }
      }
    },
    [isUploadingPhoto, task]
  );

  const handleUpdateStatus = useCallback(
    async (status: BookingStatus | DispatchStatus): Promise<void> => {
      if (!task || !role || isSubmitting) {
        return;
      }

      const trimmedNotes = notesInput.trim();
      let payload: UpdateTaskRequestDTO;
      let updatedGroomingStatus: BookingStatus | null = null;
      let updatedDispatchStatus: DispatchStatus | null = null;
      let updatedTemperatureC: number | null = null;

      if (role === 'staff') {
        if (temperatureC === null || !isBookingStatus(status)) {
          setSuccessMessage(null);
          setErrorMessage('Masukkan suhu valid sebelum memperbarui status perawatan.');
          return;
        }
        updatedGroomingStatus = status;
        updatedTemperatureC = temperatureC;
        payload = {
          bookingId: task.id,
          groomingStatus: status,
          temperatureC,
          temperament: selectedTemperament,
          ...(photoPath ? { photoPath } : {}),
          ...(trimmedNotes ? { notes: trimmedNotes } : {}),
        };
      } else {
        if (!isDispatchStatus(status)) {
          setSuccessMessage(null);
          setErrorMessage('Status pengantaran tidak valid.');
          return;
        }
        updatedDispatchStatus = status;
        payload = {
          bookingId: task.id,
          dispatchStatus: status,
          ...(photoPath ? { photoPath } : {}),
          ...(trimmedNotes ? { notes: trimmedNotes } : {}),
        };
      }

      setIsSubmitting(true);
      setErrorMessage(null);
      setSuccessMessage(null);
      try {
        const result = await updateTaskStatus(payload, {
          localPhotoUri: localPhotoUri ?? undefined,
          photoSignedUrl: photoSignedUrl ?? undefined,
        });
        if (!isMountedRef.current) {
          return;
        }
        if (!result.ok) {
          setErrorMessage(result.error.message);
          return;
        }

        if (result.data.status === 'synced') {
          setLocalPhotoUri(null);
        }
        setTask((current) => {
          if (!current) {
            return current;
          }
          return role === 'staff'
            ? {
                ...current,
                groomingStatus: updatedGroomingStatus ?? current.groomingStatus,
                temperatureC: updatedTemperatureC ?? current.temperatureC,
                temperament: selectedTemperament,
                ...(trimmedNotes ? { notes: trimmedNotes } : {}),
              }
            : {
                ...current,
                dispatchStatus: updatedDispatchStatus ?? current.dispatchStatus,
                ...(trimmedNotes ? { notes: trimmedNotes } : {}),
              };
        });

        setSuccessMessage(
          result.data.status === 'pending'
            ? 'Aksi disimpan di antrean lokal dan akan disinkronkan saat koneksi tersedia.'
            : 'Status tugas berhasil diperbarui.'
        );
      } catch (error) {
        console.error(
          '[useInternalTaskDetail.handleUpdateStatus]',
          error instanceof Error ? error.message : 'Gagal memperbarui status tugas.'
        );
        if (isMountedRef.current) {
          setErrorMessage('Status tugas gagal diperbarui. Silakan coba lagi.');
        }
      } finally {
        if (isMountedRef.current) {
          setIsSubmitting(false);
        }
      }
    },
    [
      isSubmitting,
      localPhotoUri,
      notesInput,
      photoPath,
      photoSignedUrl,
      role,
      selectedTemperament,
      task,
      temperatureC,
    ]
  );

  return {
    isChecking,
    isAuthorized,
    role,
    task,
    isLoading: Boolean(taskId) && isLoading,
    errorMessage: !taskId ? 'ID tugas tidak valid.' : errorMessage,
    successMessage,
    temperatureInput,
    setTemperatureInput,
    showTemperatureWarning,
    selectedTemperament,
    setSelectedTemperament,
    notesInput,
    setNotesInput,
    nextGroomingStatus,
    nextDispatchStatus,
    driverTaskEligible,
    isSubmitting,
    isUploadingPhoto,
    isCameraVisible,
    openCamera,
    closeCamera,
    previewPhotoUri: photoSignedUrl ?? localPhotoUri,
    reloadTask,
    handleUpdateStatus,
    handleCapturePhoto,
  };
}
