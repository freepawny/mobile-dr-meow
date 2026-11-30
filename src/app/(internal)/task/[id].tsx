/**
 * @file Detail tugas internal dengan aksi role-adaptive, skrining, dan bukti foto.
 * @layer App
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { CLINICAL_TEMP_RANGE } from '@/constants/businessRules';
import { isTempNormal } from '@/utils/businessLogic';
import { fetchBranchTasks, updateTaskStatus, uploadTaskPhoto } from '@/services/taskService';
import { commonStyles } from '@/styles/commonStyles';
import type {
  BookingStatus,
  DispatchStatus,
  InternalRole,
  InternalTaskDTO,
  UpdateTaskRequestDTO,
} from '@/types';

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

/**
 * Memastikan status termasuk alur grooming.
 * @param status Status tugas yang akan diperiksa.
 * @returns True bila status adalah status grooming.
 */
function isGroomingStatus(status: BookingStatus | DispatchStatus): status is BookingStatus {
  return status === 'waiting' || status === 'bathing' || status === 'drying_finishing' || status === 'ready';
}

/**
 * Memastikan status termasuk alur pengantaran.
 * @param status Status tugas yang akan diperiksa.
 * @returns True bila status adalah status pengiriman.
 */
function isDispatchTaskStatus(status: BookingStatus | DispatchStatus): status is DispatchStatus {
  return (
    status === 'assigned' ||
    status === 'heading_to_location' ||
    status === 'picked_up' ||
    status === 'delivering_home' ||
    status === 'completed'
  );
}

/**
 * Membuka fallback capture sampai MOD-01 tersedia pada branch integrasi.
 * @returns URI lokal foto, atau null selama komponen kamera belum terhubung.
 */
async function capturePhotoFallback(): Promise<string | null> {
  try {
    // TODO: Ganti fallback ini dengan hasil CameraCaptureModal (MOD-01) saat tersedia.
    Alert.alert('Kamera belum tersedia', 'Integrasi CameraCaptureModal belum tergabung.');
    return null;
  } catch {
    console.error('[SCR-06.capturePhotoFallback]', 'Gagal membuka fallback kamera.');
    return null;
  }
}

/**
 * Menampilkan detail tugas dan aksi yang dibatasi berdasarkan role akun internal.
 * @returns Layar detail SCR-06.
 */
export default function InternalTaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, isLoading: isAuthLoading } = useAuth();
  const [task, setTask] = useState<InternalTaskDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [temperatureInput, setTemperatureInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoSignedUrl, setPhotoSignedUrl] = useState<string | null>(null);
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  const isMountedRef = useRef(false);
  const role: InternalRole | null = session?.role ?? null;

  const loadTask = useCallback(async (): Promise<void> => {
    try {
      setIsLoading(true);
      setErrorMessage(null);
      if (typeof id !== 'string' || id.trim().length === 0) {
        setTask(null);
        setErrorMessage('ID tugas tidak valid.');
        return;
      }

      const result = await fetchBranchTasks();
      if (!isMountedRef.current) {
        return;
      }
      if (!result.ok) {
        setTask(null);
        setErrorMessage(result.error.message);
        return;
      }

      const matchedTask = result.data.find((item) => item.id === id);
      setTask(matchedTask ?? null);
      if (!matchedTask) {
        setErrorMessage('Tugas tidak ditemukan atau tidak dapat diakses.');
        return;
      }
      setPhotoSignedUrl(matchedTask.photoSignedUrl ?? null);
      setPhotoPath(null);
      setTemperatureInput(
        matchedTask.temperatureC === undefined ? '' : String(matchedTask.temperatureC)
      );
    } catch {
      console.error('[SCR-06.loadTask]', 'Gagal memuat detail tugas.');
      if (isMountedRef.current) {
        setTask(null);
        setErrorMessage('Detail tugas gagal dimuat. Silakan coba lagi.');
      }
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [id]);

  useEffect(() => {
    isMountedRef.current = true;
    if (!isAuthLoading && !session) {
      router.replace('/(internal)/login');
    } else if (!isAuthLoading && session) {
      void loadTask();
    }
    return () => {
      isMountedRef.current = false;
    };
  }, [isAuthLoading, loadTask, session]);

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

  const handleUpdateStatus = useCallback(
    async (status: BookingStatus | DispatchStatus): Promise<void> => {
      if (!task || !role || isSubmitting) {
        return;
      }
      if (role === 'staff' && temperatureC === null) {
        setErrorMessage('Masukkan suhu valid sebelum memperbarui status perawatan.');
        return;
      }

      let payload: UpdateTaskRequestDTO;
      let updatedGroomingStatus: BookingStatus | null = null;
      let updatedDispatchStatus: DispatchStatus | null = null;
      let updatedTemperatureC: number | null = null;
      if (role === 'staff') {
        if (!isGroomingStatus(status) || temperatureC === null) {
          setErrorMessage('Status perawatan atau suhu skrining tidak valid.');
          return;
        }
        updatedGroomingStatus = status;
        updatedTemperatureC = temperatureC;
        payload = {
          bookingId: task.id,
          groomingStatus: status,
          temperatureC,
          temperament: task.temperament,
          ...(photoPath ? { photoPath } : {}),
        };
      } else {
        if (!isDispatchTaskStatus(status)) {
          setErrorMessage('Status pengantaran tidak valid.');
          return;
        }
        updatedDispatchStatus = status;
        payload = {
          bookingId: task.id,
          dispatchStatus: status,
          ...(photoPath ? { photoPath } : {}),
        };
      }

      setIsSubmitting(true);
      setErrorMessage(null);
      try {
        const result = await updateTaskStatus(payload);
        if (!isMountedRef.current) {
          return;
        }
        if (!result.ok) {
          setErrorMessage(result.error.message);
          return;
        }

        if (role === 'staff') {
          setTask((current) =>
            current
              ? {
                  ...current,
                  groomingStatus: updatedGroomingStatus ?? current.groomingStatus,
                  temperatureC: updatedTemperatureC ?? current.temperatureC,
                }
              : current
          );
        } else {
          setTask((current) =>
            current
              ? { ...current, dispatchStatus: updatedDispatchStatus ?? current.dispatchStatus }
              : current
          );
        }

        setErrorMessage(
          result.data.status === 'pending'
            ? 'Aksi disimpan dan akan disinkronkan saat koneksi tersedia.'
            : 'Status tugas berhasil diperbarui.'
        );
      } catch {
        console.error('[SCR-06.handleUpdateStatus]', 'Gagal memperbarui status tugas.');
        if (isMountedRef.current) {
          setErrorMessage('Status tugas gagal diperbarui. Silakan coba lagi.');
        }
      } finally {
        if (isMountedRef.current) {
          setIsSubmitting(false);
        }
      }
    },
    [isSubmitting, photoPath, role, task, temperatureC]
  );

  const handleCaptureAndUpload = useCallback(async (): Promise<void> => {
    if (!task || isUploadingPhoto) {
      return;
    }
    setIsUploadingPhoto(true);
    setErrorMessage(null);
    try {
      const localUri = await capturePhotoFallback();
      if (!localUri) {
        return;
      }
      const result = await uploadTaskPhoto(task.id, localUri);
      if (!isMountedRef.current) {
        return;
      }
      if (!result.ok) {
        setErrorMessage(result.error.message);
        return;
      }
      setPhotoPath(result.data.path);
      setPhotoSignedUrl(result.data.signedUrl);
      setErrorMessage('Foto bukti berhasil diunggah.');
    } catch {
      console.error('[SCR-06.handleCaptureAndUpload]', 'Gagal mengunggah foto tugas.');
      if (isMountedRef.current) {
        setErrorMessage('Foto gagal diunggah. Silakan coba lagi.');
      }
    } finally {
      if (isMountedRef.current) {
        setIsUploadingPhoto(false);
      }
    }
  }, [isUploadingPhoto, task]);

  const handleCallCustomer = useCallback((): void => {
    // TODO: Sambungkan ke telephonyService.callPhone saat service anggota lain tersedia.
    Alert.alert('Telepon customer', 'Integrasi telephonyService.callPhone belum tergabung.');
  }, []);

  if (isAuthLoading || isLoading) {
    return (
      <SafeAreaView style={commonStyles.screen} edges={['bottom']}>
        <View style={commonStyles.card} accessibilityLabel="Memuat detail tugas">
          <ActivityIndicator accessibilityLabel="Sedang memuat" />
          <Text style={commonStyles.secondaryText}>Memuat detail tugas...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!session) {
    return (
      <SafeAreaView style={commonStyles.screen} edges={['bottom']}>
        <View style={commonStyles.card} accessibilityLiveRegion="polite">
          <Text style={commonStyles.bodyText}>Mengarahkan ke halaman login...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!task) {
    return (
      <SafeAreaView style={commonStyles.screen} edges={['bottom']}>
        <View style={commonStyles.scrollContent}>
          <View style={commonStyles.card} accessibilityLiveRegion="polite">
            <Text style={commonStyles.title} accessibilityRole="header">
              {errorMessage?.includes('tidak ditemukan') ? 'Tugas Tidak Ditemukan' : 'Gagal Memuat Tugas'}
            </Text>
            <Text style={commonStyles.bodyText}>{errorMessage ?? 'Data tugas tidak tersedia.'}</Text>
            <Pressable
              style={commonStyles.outlineButton}
              accessibilityRole="button"
              accessibilityLabel="Coba muat ulang detail tugas"
              accessibilityState={{ disabled: isLoading, busy: isLoading }}
              disabled={isLoading}
              onPress={() => void loadTask()}>
              <Text style={commonStyles.outlineButtonText}>Coba Lagi</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={commonStyles.screen} edges={['bottom']}>
      <KeyboardAvoidingView
        style={commonStyles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={commonStyles.scrollContent}
          keyboardShouldPersistTaps="handled">
          <Text style={commonStyles.title} accessibilityRole="header">
            Detail Tugas {task.bookingCode}
          </Text>
          {errorMessage ? (
            <Text style={commonStyles.secondaryText} accessibilityLiveRegion="polite">
              {errorMessage}
            </Text>
          ) : null}
          <View style={commonStyles.card}>
            <Text style={commonStyles.sectionTitle}>{task.catName}</Text>
            <Text style={commonStyles.secondaryText}>
              Jadwal: {task.bookingDate}, {task.timeSlot}
            </Text>
          </View>

          {role === 'driver' ? (
            <View style={commonStyles.card}>
              <Text style={commonStyles.sectionTitle}>Pengantaran / Penjemputan</Text>
              <Text style={commonStyles.bodyText}>Pelanggan: {task.customerName}</Text>
              <Text style={commonStyles.bodyText}>Telepon: {task.customerPhone}</Text>
              {task.pickupCoordinates ? (
                <Text style={commonStyles.secondaryText}>
                  Lokasi: {task.pickupCoordinates.latitude}, {task.pickupCoordinates.longitude}
                </Text>
              ) : null}
              <Text style={commonStyles.bodyText}>Status: {task.dispatchStatus ?? 'assigned'}</Text>
              <Pressable
                style={commonStyles.outlineButton}
                accessibilityRole="button"
                accessibilityLabel={`Telepon pelanggan ${task.customerName}`}
                accessibilityState={{ disabled: false, busy: false }}
                onPress={handleCallCustomer}>
                <Text style={commonStyles.outlineButtonText}>Telepon customer</Text>
              </Pressable>
              {driverTaskEligible && nextDispatchStatus ? (
                <Pressable
                  style={commonStyles.primaryButton}
                  accessibilityRole="button"
                  accessibilityLabel={`Ubah status pengiriman ke ${nextDispatchStatus}`}
                  accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}
                  disabled={isSubmitting}
                  onPress={() => void handleUpdateStatus(nextDispatchStatus)}>
                  <Text style={commonStyles.primaryButtonText}>
                    {isSubmitting ? 'Menyimpan...' : `Lanjutkan: ${nextDispatchStatus}`}
                  </Text>
                </Pressable>
              ) : (
                <Text style={commonStyles.secondaryText}>
                  Tugas ini tidak memiliki aksi pengantaran untuk driver.
                </Text>
              )}
            </View>
          ) : role === 'staff' ? (
            <View style={commonStyles.card}>
              <Text style={commonStyles.sectionTitle}>Perawatan & Skrining Klinis</Text>
              <Text style={commonStyles.bodyText}>Status grooming: {task.groomingStatus}</Text>
              <Text style={commonStyles.secondaryText}>Temperamen: {task.temperament}</Text>
              <TextInput
                style={commonStyles.outlineButton}
                accessibilityRole="text"
                accessibilityLabel="Suhu tubuh kucing dalam derajat Celsius"
                accessibilityState={{ disabled: isSubmitting }}
                editable={!isSubmitting}
                keyboardType="decimal-pad"
                value={temperatureInput}
                onChangeText={setTemperatureInput}
                placeholder={`Suhu (${CLINICAL_TEMP_RANGE.MIN}–${CLINICAL_TEMP_RANGE.MAX}°C normal)`}
              />
              {showTemperatureWarning ? (
                <Text style={commonStyles.secondaryText} accessibilityLiveRegion="polite">
                  Peringatan klinis: suhu di luar rentang normal {CLINICAL_TEMP_RANGE.MIN}–
                  {CLINICAL_TEMP_RANGE.MAX}°C. Catat dan tindak lanjuti sesuai prosedur.
                </Text>
              ) : null}
              {nextGroomingStatus ? (
                <Pressable
                  style={commonStyles.primaryButton}
                  accessibilityRole="button"
                  accessibilityLabel={`Ubah status perawatan ke ${nextGroomingStatus}`}
                  accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}
                  disabled={isSubmitting}
                  onPress={() => void handleUpdateStatus(nextGroomingStatus)}>
                  <Text style={commonStyles.primaryButtonText}>
                    {isSubmitting ? 'Menyimpan...' : `Lanjutkan: ${nextGroomingStatus}`}
                  </Text>
                </Pressable>
              ) : (
                <Text style={commonStyles.secondaryText}>Tahap perawatan telah selesai.</Text>
              )}
            </View>
          ) : null}

          {role === 'driver' || role === 'staff' ? (
            <View style={commonStyles.card}>
              <Text style={commonStyles.sectionTitle}>
                {role === 'driver' ? 'Foto Serah-Terima' : 'Foto Kondisi Awal'}
              </Text>
              <Pressable
                style={commonStyles.outlineButton}
                accessibilityRole="button"
                accessibilityLabel="Buka kamera untuk mengambil foto bukti"
                accessibilityState={{ disabled: isUploadingPhoto, busy: isUploadingPhoto }}
                disabled={isUploadingPhoto}
                onPress={() => void handleCaptureAndUpload()}>
                <Text style={commonStyles.outlineButtonText}>
                  {isUploadingPhoto ? 'Mengunggah foto...' : 'Ambil Foto Bukti'}
                </Text>
              </Pressable>
              {photoSignedUrl ? (
                <Image
                  source={{ uri: photoSignedUrl }}
                  accessibilityLabel="Pratinjau foto bukti tugas"
                  style={{ width: '100%', height: 220 }}
                  resizeMode="contain"
                />
              ) : null}
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
