/**
 * @file Mengelola pembacaan accelerometer untuk indikator kestabilan perangkat.
 * @layer Hooks
 */

import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { Accelerometer } from 'expo-sensors';

const SENSOR_UPDATE_INTERVAL_MS = 200;
const STABILITY_TOLERANCE_G = 0.1;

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
    let isMounted = true;
    let isForeground = AppState.currentState === 'active';
    let isStarting = false;
    let subscription: ReturnType<typeof Accelerometer.addListener> | null = null;

    const stopSensor = () => {
      subscription?.remove();
      subscription = null;
      if (isMounted) {
        setIsStable(false);
        setMagnitudeDeviation(null);
      }
    };

    const startSensor = async () => {
      if (!enabled || !isForeground || subscription || isStarting) {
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
          setErrorMessage('Sensor gerak tidak tersedia. Gunakan foto simulasi untuk melanjutkan pengujian.');
          return;
        }

        setErrorMessage(null);
        Accelerometer.setUpdateInterval(SENSOR_UPDATE_INTERVAL_MS);
        subscription = Accelerometer.addListener(({ x, y, z }) => {
          const magnitude = Math.sqrt(x * x + y * y + z * z);
          const deviation = Math.abs(magnitude - 1);
          setMagnitudeDeviation(deviation);
          setIsStable(deviation <= STABILITY_TOLERANCE_G);
        });
      } catch (error) {
        if (isMounted) {
          setIsAvailable(false);
          setErrorMessage('Sensor gerak tidak dapat digunakan. Gunakan foto simulasi untuk melanjutkan pengujian.');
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
      stopSensor();
    });

    setIsStable(false);
    setMagnitudeDeviation(null);
    setErrorMessage(null);
    if (enabled) {
      setIsAvailable(null);
      void startSensor();
    } else {
      setIsAvailable(false);
    }

    return () => {
      isMounted = false;
      appStateSubscription.remove();
      stopSensor();
    };
  }, [enabled]);

  return { isStable, isAvailable, magnitudeDeviation, errorMessage };
}
