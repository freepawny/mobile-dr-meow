/**
 * @file Modal kamera layar penuh untuk foto bukti dengan indikator kestabilan perangkat.
 * @layer Components
 */

import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { API_CONFIG } from '@/constants/config';
import { COLORS, SPACING } from '@/constants/theme';
import { useDeviceStability } from '@/hooks/useDeviceStability';
import { commonStyles } from '@/styles/commonStyles';

/** Properti untuk mengendalikan modal kamera dan menerima URI hasil pengambilan foto. */
export interface CameraCaptureModalProps {
  visible: boolean;
  onClose: () => void;
  onCapture: (photoUri: string) => void | Promise<void>;
}

/**
 * Menampilkan kamera yang berhenti saat modal ditutup atau aplikasi masuk background.
 * @param props Status modal, handler penutupan, dan callback URI foto.
 * @returns Modal kamera aksesibel dengan kontrol foto langsung dan foto simulasi.
 */
export function CameraCaptureModal({
  visible,
  onClose,
  onCapture,
}: CameraCaptureModalProps) {
  const cameraRef = useRef<CameraView | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [isForeground, setIsForeground] = useState<boolean>(
    AppState.currentState === 'active'
  );
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isCameraReady, setIsCameraReady] = useState<boolean>(false);
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const stability = useDeviceStability(
    visible && isForeground && Boolean(permission?.granted) && cameraError === null
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      setIsForeground(nextState === 'active');
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (visible) {
      setCameraError(null);
      setErrorMessage(null);
      setIsCameraReady(false);
      setIsCapturing(false);
    }
  }, [visible]);

  const capturePhoto = async () => {
    if (!cameraRef.current || !isCameraReady || !stability.isStable || isCapturing) {
      return;
    }

    setIsCapturing(true);
    setErrorMessage(null);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: API_CONFIG.IMAGE_UPLOAD_QUALITY,
      });
      if (!visible || !isForeground) {
        return;
      }
      if (!photo?.uri) {
        throw new Error('Kamera tidak menghasilkan URI foto.');
      }
      await onCapture(photo.uri);
      onClose();
    } catch (error) {
      console.error(
        '[CameraCaptureModal.capturePhoto]',
        error instanceof Error ? error.message : 'Foto tidak dapat diambil.'
      );
      setErrorMessage('Foto tidak dapat diambil. Silakan coba lagi.');
    } finally {
      setIsCapturing(false);
    }
  };

  const requestCameraAccess = async () => {
    setErrorMessage(null);
    try {
      await requestPermission();
    } catch (error) {
      console.error(
        '[CameraCaptureModal.requestCameraAccess]',
        error instanceof Error ? error.message : 'Izin kamera tidak dapat diminta.'
      );
      setErrorMessage('Izin kamera tidak dapat diminta. Anda dapat memilih foto simulasi.');
    }
  };

  const selectMockPhoto = async () => {
    setIsCapturing(true);
    setErrorMessage(null);
    try {
      await onCapture(`mock://dr-meoww/capture-${Date.now()}.jpg`);
      onClose();
    } catch (error) {
      console.error(
        '[CameraCaptureModal.selectMockPhoto]',
        error instanceof Error ? error.message : 'Foto simulasi tidak dapat dipilih.'
      );
      setErrorMessage('Foto simulasi tidak dapat dipilih. Silakan coba lagi.');
    } finally {
      setIsCapturing(false);
    }
  };

  const handleCameraMountError = (event: { message: string }) => {
    console.warn('[CameraCaptureModal.cameraMount]', event.message);
    setCameraError(event.message);
    setIsCameraReady(false);
    setErrorMessage('Kamera tidak tersedia. Gunakan foto simulasi untuk melanjutkan pengujian.');
  };

  const canShowCamera =
    visible && isForeground && Boolean(permission?.granted) && cameraError === null;
  const isCaptureDisabled =
    !canShowCamera || !isCameraReady || !stability.isStable || isCapturing;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={commonStyles.sectionTitle}>Ambil Foto Bukti</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tutup kamera"
            accessibilityState={{ disabled: isCapturing }}
            disabled={isCapturing}
            onPress={onClose}
            style={commonStyles.outlineButton}>
            <Text style={commonStyles.outlineButtonText}>Tutup</Text>
          </Pressable>
        </View>

        <View style={styles.preview}>
          {canShowCamera ? (
            <CameraView
              ref={cameraRef}
              style={styles.camera}
              facing="back"
              onCameraReady={() => setIsCameraReady(true)}
              onMountError={handleCameraMountError}
            />
          ) : permission === null ? (
            <View style={styles.messageBox}>
              <ActivityIndicator accessibilityLabel="Memuat izin kamera" />
            </View>
          ) : !permission.granted && cameraError === null ? (
            <View style={styles.messageBox}>
              <Text style={commonStyles.bodyText}>
                Izin kamera diperlukan untuk mengambil foto langsung.
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Izinkan akses kamera"
                accessibilityState={{ disabled: isCapturing, busy: isCapturing }}
                disabled={isCapturing}
                onPress={() => void requestCameraAccess()}
                style={commonStyles.primaryButton}>
                <Text style={commonStyles.primaryButtonText}>Izinkan Kamera</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.messageBox}>
              <Text style={commonStyles.bodyText}>
                {isForeground
                  ? 'Kamera siap digunakan saat tersedia.'
                  : 'Kamera dijeda saat aplikasi di latar belakang.'}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.controls}>
          <Text
            accessibilityLiveRegion="polite"
            style={commonStyles.bodyText}>
            {stability.isStable ? 'Ponsel stabil' : 'Tahan ponsel agar tetap stabil'}
          </Text>
          {stability.errorMessage ? (
            <Text accessibilityLiveRegion="polite" style={commonStyles.secondaryText}>
              {stability.errorMessage}
            </Text>
          ) : null}
          {errorMessage ? (
            <Text accessibilityLiveRegion="polite" style={commonStyles.secondaryText}>
              {errorMessage}
            </Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ambil foto"
            accessibilityHint="Mengambil foto bukti jika ponsel sudah stabil."
            accessibilityState={{ disabled: isCaptureDisabled, busy: isCapturing }}
            disabled={isCaptureDisabled}
            onPress={() => void capturePhoto()}
            style={[
              commonStyles.primaryButton,
              isCaptureDisabled ? styles.disabledButton : null,
            ]}>
            {isCapturing ? (
              <ActivityIndicator accessibilityLabel="Sedang mengambil foto" color="#FFFFFF" />
            ) : (
              <Text style={commonStyles.primaryButtonText}>Ambil Foto</Text>
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Pilih foto simulasi"
            accessibilityHint="Meneruskan URI foto simulasi untuk pengujian kamera."
            accessibilityState={{ disabled: isCapturing, busy: isCapturing }}
            disabled={isCapturing}
            onPress={() => void selectMockPhoto()}
            style={commonStyles.outlineButton}>
            <Text style={commonStyles.outlineButtonText}>Pilih Foto Simulasi</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: SPACING.base,
    gap: SPACING.md,
    backgroundColor: COLORS.background,
  },
  header: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  preview: {
    flex: 1,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  camera: {
    flex: 1,
  },
  messageBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.base,
    gap: SPACING.md,
  },
  controls: {
    gap: SPACING.sm,
  },
  disabledButton: {
    opacity: 0.5,
  },
});
