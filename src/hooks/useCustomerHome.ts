/**
 * @file Hook pengelola pintasan booking terakhir dan pratinjau status untuk Beranda Hub (SCR-01).
 * @layer Hooks
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { getBookingByCode, getLastBookingCode } from '@/services/bookingService';
import type { BookingResponseDTO } from '@/types';
import { isFridayBlocked } from '@/utils/businessLogic';

/** Nilai kembalian hook useCustomerHome. */
export interface UseCustomerHomeResult {
  lastBookingCode: string | null;
  lastBooking: BookingResponseDTO | null;
  isTodayFriday: boolean;
}

/**
 * Memuat kode booking terakhir tamu beserta ringkasan status terbarunya setiap layar fokus.
 * @returns Kode booking terakhir, ringkasan status bila tersedia, dan status libur Jumat hari ini.
 */
export function useCustomerHome(): UseCustomerHomeResult {
  const [lastBookingCode, setLastBookingCode] = useState<string | null>(null);
  const [lastBooking, setLastBooking] = useState<BookingResponseDTO | null>(null);
  const isTodayFriday = isFridayBlocked(new Date().toISOString());

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      const controller = new AbortController();

      void (async () => {
        const code = await getLastBookingCode();
        if (!isMounted) {
          return;
        }
        setLastBookingCode(code);
        if (!code) {
          setLastBooking(null);
          return;
        }
        const res = await getBookingByCode(code, controller.signal);
        if (!isMounted || controller.signal.aborted) {
          return;
        }
        if (res.ok) {
          setLastBooking(res.data);
        }
      })();

      return () => {
        isMounted = false;
        controller.abort();
      };
    }, [])
  );

  return { lastBookingCode, lastBooking, isTodayFriday };
}
