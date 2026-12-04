/**
 * @file Mengelola izin dan posisi foreground untuk kalkulasi ongkir LBS.
 * @layer Hooks
 */

import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import * as Location from 'expo-location';
import { BRANCHES, DEFAULT_FALLBACK_COORDS } from '@/constants/businessRules';
import type { BranchId, GeoLocation } from '@/types';
import { calculateDeliveryFee, calculateDistanceKm } from '@/utils/businessLogic';

/** Hasil pembacaan lokasi dan estimasi ongkir untuk cabang yang dipilih. */
export interface UseLocationResult {
  location: GeoLocation;
  coordinates: GeoLocation;
  distanceKm: number;
  deliveryFee: number;
  isFallback: boolean;
  isLoading: boolean;
  errorMessage: string | null;
  refresh: () => void;
}

/**
 * Mengambil lokasi foreground dan memakai titik pusat Malang jika izin atau GPS tidak tersedia.
 * @param branchId Identitas cabang tujuan kalkulasi jarak dan ongkir.
 * @returns Lokasi, jarak, ongkir, status fallback, dan kontrol pemuatan ulang.
 */
export function useLocation(branchId: BranchId = 'sukun'): UseLocationResult {
  const [reloadTick, setReloadTick] = useState<number>(0);
  const [isForeground, setIsForeground] = useState<boolean>(
    AppState.currentState === 'active'
  );
  const [location, setLocation] = useState<GeoLocation>(DEFAULT_FALLBACK_COORDS);
  const [isFallback, setIsFallback] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const refresh = useCallback(() => {
    setReloadTick((previous) => previous + 1);
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const foreground = nextState === 'active';
      setIsForeground(foreground);
      if (!foreground) {
        setIsLoading(false);
      }
    });

    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!isForeground) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;

    const applyFallbackLocation = (message: string | null) => {
      if (!isMounted) {
        return;
      }
      setLocation(DEFAULT_FALLBACK_COORDS);
      setIsFallback(true);
      setErrorMessage(message);
      setIsLoading(false);
    };

    const loadLocation = async () => {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (!isMounted) {
          return;
        }
        if (!permission.granted) {
          applyFallbackLocation(
            'Izin lokasi tidak tersedia. Ongkir memakai titik simulasi Pusat Kota Malang.'
          );
          return;
        }

        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (!isMounted) {
          return;
        }

        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setIsFallback(false);
        setErrorMessage(null);
        setIsLoading(false);
      } catch (error) {
        console.warn(
          '[useLocation.loadLocation]',
          error instanceof Error ? error.message : 'Lokasi perangkat tidak tersedia.'
        );
        applyFallbackLocation(
          'Lokasi perangkat tidak tersedia. Ongkir memakai titik simulasi Pusat Kota Malang.'
        );
      }
    };

    void loadLocation();

    return () => {
      isMounted = false;
    };
  }, [isForeground, reloadTick]);

  const distanceKm = calculateDistanceKm(location, BRANCHES[branchId].coordinates);

  return {
    location,
    coordinates: location,
    distanceKm,
    deliveryFee: calculateDeliveryFee(distanceKm),
    isFallback,
    isLoading,
    errorMessage,
    refresh,
  };
}
