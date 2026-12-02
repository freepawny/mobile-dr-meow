/**
 * @file Layanan notifikasi lokal Expo untuk pembaruan status booking dan konfirmasi.
 * @layer Services
 */

import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { NOTIFICATION_CONFIG } from '@/constants/config';
import type { BookingResponseDTO, BookingStatus } from '@/types';

const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  waiting: 'Menunggu Antrian',
  bathing: 'Sedang Dimandikan',
  drying_finishing: 'Blower / Finishing',
  ready: 'Siap Diambil / Diantar',
};

/**
 * Menetapkan handler foreground agar notifikasi lokal tetap tampil saat app aktif.
 */
export function configureNotificationHandler(): void {
  Notifications.setNotificationHandler({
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
  if (Platform.OS !== 'android') {
    return;
  }
  try {
    await Notifications.setNotificationChannelAsync(NOTIFICATION_CONFIG.CHANNEL_ID, {
      name: NOTIFICATION_CONFIG.CHANNEL_NAME,
      importance: Notifications.AndroidImportance.HIGH,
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
    const settings = await Notifications.getPermissionsAsync();
    if (settings.granted || settings.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) {
      await ensureBookingNotificationChannel();
      return true;
    }
    const requested = await Notifications.requestPermissionsAsync();
    const granted =
      requested.granted || requested.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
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
    await Notifications.scheduleNotificationAsync({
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
  const statusLabel = BOOKING_STATUS_LABELS[booking.groomingStatus];
  await scheduleImmediate(
    'Status Grooming Diperbarui',
    `${booking.catName} (${booking.bookingCode}): ${statusLabel}.`,
    { bookingCode: booking.bookingCode, screen: 'tracking', status: booking.groomingStatus }
  );
}
