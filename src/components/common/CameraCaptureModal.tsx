/**
 * @file Modal kamera layar penuh bertema dark viewfinder dengan indikator kestabilan perangkat.
 * @layer Components
 */

import { CameraView, useCameraPermissions } from 'expo-camera';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { API_CONFIG, CAMERA_CONFIG } from '@/constants/config';
import { COLORS } from '@/constants/theme';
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
  const [isForeground, setIsForeground] = useState<boolean>(AppState.currentState === 'active');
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

  const resetModalState = () => {
    setCameraError(null);
    setErrorMessage(null);
    setIsCameraReady(false);
    setIsCapturing(false);
  };

  const handleClose = () => {
    resetModalState();
    onClose();
  };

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
      handleClose();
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
      await onCapture(CAMERA_CONFIG.MOCK_PHOTO_DATA_URI);
      handleClose();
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
      onRequestClose={handleClose}>
      <SafeAreaView style={commonStyles.cameraModalContainer} edges={['top', 'bottom']}>
        <View style={commonStyles.cameraModalHeader}>
          <Text style={commonStyles.cameraHeaderTitle} accessibilityRole="header" allowFontScaling>
            Ambil Foto Bukti
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tutup kamera"
            accessibilityState={{ disabled: isCapturing }}
            disabled={isCapturing}
            onPress={handleClose}
            style={commonStyles.cameraCloseBtn}>
            <Text style={commonStyles.cameraCloseText} allowFontScaling>
              Tutup
            </Text>
          </Pressable>
        </View>

        <View style={commonStyles.cameraPreviewBox}>
          {canShowCamera ? (
            <CameraView
              ref={cameraRef}
              style={commonStyles.cameraView}
              facing="back"
              onCameraReady={() => setIsCameraReady(true)}
              onMountError={handleCameraMountError}
            />
          ) : permission === null ? (
            <View style={commonStyles.cameraMessageBox}>
              <ActivityIndicator accessibilityLabel="Memuat izin kamera" color={COLORS.primaryLight} />
            </View>
          ) : !permission.granted && cameraError === null ? (
            <View style={commonStyles.cameraMessageBox}>
              <Text style={commonStyles.cameraMessageText} allowFontScaling>
                Izin kamera diperlukan untuk mengambil foto langsung.
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Izinkan akses kamera"
                accessibilityState={{ disabled: isCapturing, busy: isCapturing }}
                disabled={isCapturing}
                onPress={() => void requestCameraAccess()}
                style={commonStyles.primaryButton}>
                <Text style={commonStyles.primaryButtonText} allowFontScaling>
                  Izinkan Kamera
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={commonStyles.cameraMessageBox}>
              <Text style={commonStyles.cameraMessageText} allowFontScaling>
                {isForeground
                  ? 'Kamera siap digunakan saat tersedia.'
                  : 'Kamera dijeda saat aplikasi di latar belakang.'}
              </Text>
            </View>
          )}

          <View
            style={[
              commonStyles.cameraStabilityPill,
              !stability.isStable ? commonStyles.cameraStabilityPillUnstable : null,
            ]}
            accessibilityLiveRegion="polite">
            <Text style={commonStyles.cameraStabilityText} allowFontScaling>
              {stability.isStable ? 'Ponsel stabil' : 'Tahan ponsel agar tetap stabil'}
            </Text>
          </View>
        </View>

        <View style={commonStyles.cameraControls}>
          {stability.errorMessage ? (
            <Text accessibilityLiveRegion="polite" style={commonStyles.cameraMessageText} allowFontScaling>
              {stability.errorMessage}
            </Text>
          ) : null}
          {errorMessage ? (
            <Text accessibilityLiveRegion="polite" style={commonStyles.errorAlertText} allowFontScaling>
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
              isCaptureDisabled ? commonStyles.disabledControl : null,
            ]}>
            {isCapturing ? (
              <ActivityIndicator accessibilityLabel="Sedang mengambil foto" color={COLORS.textInverse} />
            ) : (
              <Text style={commonStyles.primaryButtonText} allowFontScaling>
                Ambil Foto
              </Text>
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Pilih foto simulasi"
            accessibilityHint="Meneruskan foto simulasi PNG untuk pengujian di emulator."
            accessibilityState={{ disabled: isCapturing, busy: isCapturing }}
            disabled={isCapturing}
            onPress={() => void selectMockPhoto()}
            style={commonStyles.cameraMockBtn}>
            <Text style={commonStyles.cameraMockText} allowFontScaling>
              Pilih Foto Simulasi
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
