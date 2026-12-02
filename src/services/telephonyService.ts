/**
 * @file Layanan telephony sementara (stub fungsional) untuk tombol telepon dan WhatsApp.
 * @layer Services
 *
 * TEMPORARY: File ini adalah stub kontrak agar branch customer dapat diuji mandiri.
 * Implementasi final (cek canOpenURL, penanganan emulator, dan pesan galat) akan
 * menggantikan isi file ini pada sub-sprint hardware native.
 */

import { Alert, Linking } from 'react-native';
import { normalizePhoneTo62 } from '@/utils/businessLogic';

/**
 * Membuka URL eksternal setelah memastikan perangkat mendukung skemanya.
 * @param url URL tujuan (tel: atau https://wa.me/).
 * @param unavailableMessage Pesan yang ditampilkan bila aplikasi tujuan tidak tersedia.
 * @returns True jika URL berhasil dibuka.
 */
async function openExternalUrl(url: string, unavailableMessage: string): Promise<boolean> {
  try {
    const supported = await Linking.canOpenURL(url);
    if (!supported) {
      Alert.alert('Tidak Tersedia', unavailableMessage);
      return false;
    }
    await Linking.openURL(url);
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal membuka tautan';
    console.error('[telephonyService.openExternalUrl]', message);
    Alert.alert('Gagal Membuka', unavailableMessage);
    return false;
  }
}

/**
 * Membuka aplikasi dialer untuk menghubungi nomor cabang.
 * @param phone Nomor telepon cabang (lokal atau format 62).
 * @returns True jika dialer berhasil dibuka.
 */
export async function callPhone(phone: string): Promise<boolean> {
  const normalized = normalizePhoneTo62(phone);
  if (normalized.length === 0) {
    Alert.alert('Nomor Tidak Valid', 'Nomor telepon cabang tidak tersedia.');
    return false;
  }
  return openExternalUrl(
    `tel:${normalized}`,
    'Aplikasi telepon tidak tersedia pada perangkat ini.'
  );
}

/**
 * Membuka percakapan WhatsApp dengan pesan yang sudah terisi.
 * @param phone Nomor telepon tujuan (lokal atau format 62).
 * @param text Pesan awal yang akan dikirim.
 * @returns True jika aplikasi WhatsApp berhasil dibuka.
 */
export async function openWhatsApp(phone: string, text: string): Promise<boolean> {
  const normalized = normalizePhoneTo62(phone);
  if (normalized.length === 0) {
    Alert.alert('Nomor Tidak Valid', 'Nomor WhatsApp cabang tidak tersedia.');
    return false;
  }
  const url = `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
  return openExternalUrl(url, 'WhatsApp tidak terpasang atau tidak dapat dibuka.');
}
