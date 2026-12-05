/**
 * @file Mengelola pembacaan accelerometer untuk indikator kestabilan perangkat.
 * @layer Hooks
 */

import { Accelerometer } from 'expo-sensors';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { SENSOR_CONFIG } from '@/constants/config';

/** Status sensor dan indikator kestabilan perangkat saat pengambilan foto. */
export interface UseDeviceStabilityResult {
  isStable: boolean;
  isAvailable: boolean | null;
  magnitudeDeviation: number | null;
  errorMessage: string | null;
}

/**
 * Membaca perubahan magnitudo percepatan saat sensor diaktifkan dan aplikasi foreground.
 * @param enabled Menentukan apakah sensor diperlukan, misalnya saat modal kamera terbuka.
 * @returns Status kestabilan, ketersediaan sensor, deviasi magnitudo, dan pesan masalah.
 */
export function useDeviceStability(enabled: boolean = true): UseDeviceStabilityResult {
  const [isStable, setIsStable] = useState<boolean>(false);
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
  const [magnitudeDeviation, setMagnitudeDeviation] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let isMounted = true;
    let isForeground = AppState.currentState === 'active';
    let isStarting = false;
    let subscription: ReturnType<typeof Accelerometer.addListener> | null = null;

    const detachSensor = (updateUiState: boolean) => {
      subscription?.remove();
      subscription = null;
      if (updateUiState && isMounted) {
        setIsStable(false);
        setMagnitudeDeviation(null);
      }
    };

    const startSensor = async () => {
      if (!isForeground || subscription || isStarting) {
        return;
      }

      isStarting = true;
      try {
        const available = await Accelerometer.isAvailableAsync();
        if (!isMounted || !isForeground) {
          return;
        }
        setIsAvailable(available);
        if (!available) {
          setErrorMessage(
            'Sensor gerak tidak tersedia. Gunakan foto simulasi untuk melanjutkan pengujian.'
          );
          return;
        }

        setErrorMessage(null);
        Accelerometer.setUpdateInterval(SENSOR_CONFIG.UPDATE_INTERVAL_MS);
        subscription = Accelerometer.addListener(({ x, y, z }) => {
          const magnitude = Math.sqrt(x * x + y * y + z * z);
          const deviation = Math.abs(magnitude - 1);
          setMagnitudeDeviation(deviation);
          setIsStable(deviation <= SENSOR_CONFIG.STABILITY_TOLERANCE_G);
        });
      } catch (error) {
        if (isMounted) {
          setIsAvailable(false);
          setErrorMessage(
            'Sensor gerak tidak dapat digunakan. Gunakan foto simulasi untuk melanjutkan pengujian.'
          );
        }
        console.error(
          '[useDeviceStability.startSensor]',
          error instanceof Error ? error.message : 'Sensor gerak tidak dapat digunakan.'
        );
      } finally {
        isStarting = false;
      }
    };

    const appStateSubscription = AppState.addEventListener('change', (nextState) => {
      isForeground = nextState === 'active';
      if (isForeground) {
        void startSensor();
        return;
      }
      detachSensor(true);
    });

    void startSensor();

    return () => {
      isMounted = false;
      appStateSubscription.remove();
      detachSensor(false);
    };
  }, [enabled]);

  return {
    isStable: enabled ? isStable : false,
    isAvailable: enabled ? isAvailable : false,
    magnitudeDeviation: enabled ? magnitudeDeviation : null,
    errorMessage: enabled ? errorMessage : null,
  };
}
