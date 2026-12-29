/**
 * @file Layanan notifikasi lokal Expo untuk pembaruan status booking dan konfirmasi.
 * @layer Services
 */

import { Platform } from 'react-native';
import Constants from 'expo-constants';
import {
  AndroidImportance,
  IosAuthorizationStatus,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { NOTIFICATION_CONFIG } from '@/constants/config';
import { GROOMING_STATUS_LABELS } from '@/constants/customerOptions';
import type { BookingResponseDTO, BookingStatus } from '@/types';

/**
 * Menetapkan handler foreground agar notifikasi lokal tetap tampil saat app aktif.
 */
export function configureNotificationHandler(): void {
  setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

/**
 * Memastikan kanal notifikasi Android tersedia untuk pembaruan booking.
 * @returns Promise yang selesai setelah kanal dikonfigurasi.
 */
export async function ensureBookingNotificationChannel(): Promise<void> {
  // Hindari memanggil native channel manager di Expo Go Android (terkena bug NPE SDK 58 #53907)
  if (Platform.OS !== 'android' || Constants.appOwnership === 'expo') {
    return;
  }
  try {
    await setNotificationChannelAsync(NOTIFICATION_CONFIG.CHANNEL_ID, {
      name: NOTIFICATION_CONFIG.CHANNEL_NAME,
      importance: AndroidImportance.HIGH,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal membuat kanal notifikasi';
    console.error('[notificationService.ensureBookingNotificationChannel]', message);
  }
}

/**
 * Meminta izin notifikasi lokal kepada pengguna.
 * @returns True jika izin diberikan atau sudah granted.
 */
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const settings = await getPermissionsAsync();
    if (settings.granted || settings.ios?.status === IosAuthorizationStatus.PROVISIONAL) {
      await ensureBookingNotificationChannel();
      return true;
    }
    const requested = await requestPermissionsAsync();
    const granted =
      requested.granted || requested.ios?.status === IosAuthorizationStatus.PROVISIONAL;
    if (granted) {
      await ensureBookingNotificationChannel();
    }
    return granted;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal meminta izin notifikasi';
    console.error('[notificationService.requestNotificationPermission]', message);
    return false;
  }
}

/**
 * Menjadwalkan notifikasi lokal segera (trigger null).
 * @param title Judul notifikasi.
 * @param body Isi notifikasi.
 * @param data Data tambahan untuk deep-link/handling.
 */
async function scheduleImmediate(title: string, body: string, data: Record<string, string>): Promise<void> {
  try {
    const permitted = await requestNotificationPermission();
    if (!permitted) {
      console.warn('[notificationService.scheduleImmediate]', 'Izin notifikasi tidak diberikan');
      return;
    }
    await scheduleNotificationAsync({
      content: { title, body, data },
      trigger:
        Platform.OS === 'android'
          ? { channelId: NOTIFICATION_CONFIG.CHANNEL_ID }
          : null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal menjadwalkan notifikasi';
    console.error('[notificationService.scheduleImmediate]', message);
  }
}

/**
 * Mengirim notifikasi lokal konfirmasi booking berhasil dibuat.
 * @param booking Respons booking yang baru dibuat.
 */
export async function notifyBookingCreated(booking: BookingResponseDTO): Promise<void> {
  await scheduleImmediate(
    'Booking Berhasil Dibuat',
    `Kode booking ${booking.bookingCode} untuk ${booking.catName} telah terdaftar.`,
    { bookingCode: booking.bookingCode, screen: 'tracking' }
  );
}

/**
 * Mengirim notifikasi lokal saat status grooming booking berubah.
 * @param booking Respons booking dengan status terbaru.
 * @param previousStatus Status sebelumnya untuk menghindari notifikasi duplikat.
 */
export async function notifyBookingStatusChanged(
  booking: BookingResponseDTO,
  previousStatus?: BookingStatus
): Promise<void> {
  if (previousStatus && previousStatus === booking.groomingStatus) {
    return;
  }
  const statusLabel = GROOMING_STATUS_LABELS[booking.groomingStatus];
  await scheduleImmediate(
    'Status Grooming Diperbarui',
    `${booking.catName} (${booking.bookingCode}): ${statusLabel}.`,
    { bookingCode: booking.bookingCode, screen: 'tracking', status: booking.groomingStatus }
  );
}
