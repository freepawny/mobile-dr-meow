/**
 * @file Hook inisialisasi handler foreground dan kanal notifikasi lokal untuk area pelanggan.
 * @layer Hooks
 */

import { useEffect } from 'react';
import {
  configureNotificationHandler,
  ensureBookingNotificationChannel,
} from '@/services/notificationService';

/**
 * Menyiapkan konfigurasi tampilan notifikasi dan kanal Android saat layout pelanggan dimuat.
 */
export function useNotificationSetup(): void {
  useEffect(() => {
    configureNotificationHandler();
    void ensureBookingNotificationChannel();
  }, []);
}
