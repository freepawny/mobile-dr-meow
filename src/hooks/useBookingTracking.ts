/**
 * @file Hook pelacakan status booking pelanggan, pembatalan request, dan auto-refresh AppState.
 * @layer Hooks
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { getBookingByCode } from '@/services/bookingService';
import { notifyBookingStatusChanged } from '@/services/notificationService';
import type { BookingResponseDTO, BookingStatus } from '@/types';

/** Nilai kontrak yang dikonsumsi oleh layar tracking status (SCR-03). */
export interface UseBookingTrackingResult {
  codeInput: string;
  setCodeInput: (value: string) => void;
  booking: BookingResponseDTO | null;
  isLoading: boolean;
  errorMessage: string | null;
  searchBooking: () => void;
  refreshBooking: () => void;
}

/**
 * Mengelola pencarian, pemuatan ulang otomatis saat focus/active, dan notifikasi perubahan status.
 * @param initialCode Kode booking awal dari parameter rute jika tersedia.
 * @returns State input kode, data booking, status loading/error, dan handler pencarian.
 */
export function useBookingTracking(initialCode: string): UseBookingTrackingResult {
  const normalizedInitial = initialCode.trim().toUpperCase();
  const [codeInput, setCodeInput] = useState<string>(normalizedInitial);
  const [booking, setBooking] = useState<BookingResponseDTO | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(normalizedInitial));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const lastStatusRef = useRef<BookingStatus | undefined>(undefined);
  const activeCodeRef = useRef<string>(normalizedInitial);
  const isMountedRef = useRef<boolean>(true);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  const fetchBookingAsync = useCallback(async (normalizedCode: string): Promise<void> => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const result = await getBookingByCode(normalizedCode, controller.signal);
    if (!isMountedRef.current || controller.signal.aborted) {
      return;
    }
    setIsLoading(false);

    if (!result.ok) {
      setBooking(null);
      setErrorMessage(result.error.message);
      return;
    }

    const isSameBooking = activeCodeRef.current === result.data.bookingCode;
    if (
      isSameBooking &&
      lastStatusRef.current &&
      lastStatusRef.current !== result.data.groomingStatus
    ) {
      await notifyBookingStatusChanged(result.data, lastStatusRef.current);
    }
    if (!isMountedRef.current) {
      return;
    }
    lastStatusRef.current = result.data.groomingStatus;
    activeCodeRef.current = result.data.bookingCode;
    setErrorMessage(null);
    setBooking(result.data);
  }, []);

  const searchBooking = useCallback(() => {
    const normalized = codeInput.trim().toUpperCase();
    if (!normalized) {
      setErrorMessage('Masukkan kode booking terlebih dahulu.');
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    void fetchBookingAsync(normalized);
  }, [codeInput, fetchBookingAsync]);

  const refreshBooking = useCallback(() => {
    const targetCode = booking?.bookingCode ?? activeCodeRef.current;
    if (!targetCode) {
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    void fetchBookingAsync(targetCode);
  }, [booking?.bookingCode, fetchBookingAsync]);

  useFocusEffect(
    useCallback(() => {
      if (activeCodeRef.current) {
        void fetchBookingAsync(activeCodeRef.current);
      }
    }, [fetchBookingAsync])
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && activeCodeRef.current) {
        void fetchBookingAsync(activeCodeRef.current);
      }
    });
    return () => subscription.remove();
  }, [fetchBookingAsync]);

  return {
    codeInput,
    setCodeInput,
    booking,
    isLoading,
    errorMessage,
    searchBooking,
    refreshBooking,
  };
}
