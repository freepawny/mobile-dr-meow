/**
 * @file Hook pengelola pintasan kode booking terakhir untuk layar beranda pelanggan (SCR-01).
 * @layer Hooks
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { getLastBookingCode } from '@/services/bookingService';

/** Nilai kembalian hook useCustomerHome. */
export interface UseCustomerHomeResult {
  lastBookingCode: string | null;
}

/**
 * Memuat kode booking terakhir tamu dari AsyncStorage setiap kali layar beranda fokus.
 * @returns Kode booking terakhir yang valid atau null.
 */
export function useCustomerHome(): UseCustomerHomeResult {
  const [lastBookingCode, setLastBookingCode] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      void getLastBookingCode().then((code) => {
        if (isMounted) {
          setLastBookingCode(code);
        }
      });
      return () => {
        isMounted = false;
      };
    }, [])
  );

  return { lastBookingCode };
}
