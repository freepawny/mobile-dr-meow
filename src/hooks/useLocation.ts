/**
 * @file Mengelola izin dan posisi foreground serta mode titik simulasi untuk kalkulasi ongkir LBS.
 * @layer Hooks
 */

import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import {
  BRANCHES,
  DEFAULT_FALLBACK_COORDS,
  LBS_SIMULATION_POINTS,
} from '@/constants/businessRules';
import type { BranchId, GeoLocation, LbsSimulationPointId } from '@/types';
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
 * Mengambil lokasi foreground atau titik simulasi Malang dengan fallback Pusat Kota Malang.
 * @param branchId Identitas cabang tujuan kalkulasi jarak dan ongkir.
 * @param simulationId Mode sumber koordinat ('gps' atau titik simulasi zona tarif).
 * @returns Lokasi, jarak, ongkir, status fallback, dan kontrol pemuatan ulang.
 */
export function useLocation(
  branchId: BranchId = 'sukun',
  simulationId: LbsSimulationPointId = 'gps'
): UseLocationResult {
  const [reloadTick, setReloadTick] = useState<number>(0);
  const [isForeground, setIsForeground] = useState<boolean>(
    AppState.currentState === 'active'
  );
  const [location, setLocation] = useState<GeoLocation>(DEFAULT_FALLBACK_COORDS);
  const [isFallback, setIsFallback] = useState<boolean>(true);
  const [isGpsLoading, setIsGpsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const refresh = useCallback(() => {
    setIsGpsLoading(true);
    setErrorMessage(null);
    setReloadTick((previous) => previous + 1);
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const foreground = nextState === 'active';
      setIsForeground(foreground);
      if (!foreground) {
        setIsGpsLoading(false);
      }
    });

    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!isForeground || simulationId !== 'gps') {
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
      setIsGpsLoading(false);
    };

    const loadLocation = async () => {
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
        setIsGpsLoading(false);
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
  }, [isForeground, reloadTick, simulationId]);

  const simulatedPoint = LBS_SIMULATION_POINTS[simulationId];
  const isSimulated = simulationId !== 'gps' && simulatedPoint.coordinates !== null;
  const effectiveLocation = isSimulated && simulatedPoint.coordinates
    ? simulatedPoint.coordinates
    : location;
  const distanceKm = calculateDistanceKm(effectiveLocation, BRANCHES[branchId].coordinates);

  return {
    location: effectiveLocation,
    coordinates: effectiveLocation,
    distanceKm,
    deliveryFee: calculateDeliveryFee(distanceKm),
    isFallback: isSimulated ? true : isFallback,
    isLoading: isSimulated || !isForeground ? false : isGpsLoading,
    errorMessage: isSimulated ? null : errorMessage,
    refresh,
  };
}
