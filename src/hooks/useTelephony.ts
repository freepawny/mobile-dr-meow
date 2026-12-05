/**
 * @file Custom hook pembungkus layanan telepon dan WhatsApp dengan feedback Alert saat gagal.
 * @layer Hooks
 */

import { useCallback } from 'react';
import { Alert } from 'react-native';
import { callPhone, openWhatsApp } from '@/services/telephonyService';

/** Kontrak aksi komunikasi telepon dan WhatsApp untuk komponen UI. */
export interface UseTelephonyResult {
  dialPhone: (phone: string) => Promise<void>;
  sendWhatsApp: (phone: string, text: string) => Promise<void>;
}

/**
 * Menyediakan aksi telepon dan WhatsApp yang aman terhadap kegagalan aplikasi di emulator.
 * @returns Fungsi dialPhone dan sendWhatsApp dengan pesan Alert otomatis jika gagal.
 */
export function useTelephony(): UseTelephonyResult {
  const dialPhone = useCallback(async (phone: string): Promise<void> => {
    try {
      const result = await callPhone(phone);
      if (!result.ok) {
        Alert.alert('Aplikasi Telepon Tidak Tersedia', result.error.message);
      }
    } catch (error) {
      console.error(
        '[useTelephony.dialPhone]',
        error instanceof Error ? error.message : 'Gagal membuka aplikasi telepon.'
      );
      Alert.alert('Aplikasi Telepon Tidak Tersedia', 'Aplikasi telepon tidak dapat dibuka.');
    }
  }, []);

  const sendWhatsApp = useCallback(async (phone: string, text: string): Promise<void> => {
    try {
      const result = await openWhatsApp(phone, text);
      if (!result.ok) {
        Alert.alert('WhatsApp Tidak Tersedia', result.error.message);
      }
    } catch (error) {
      console.error(
        '[useTelephony.sendWhatsApp]',
        error instanceof Error ? error.message : 'Gagal membuka tautan WhatsApp.'
      );
      Alert.alert('WhatsApp Tidak Tersedia', 'WhatsApp tidak dapat dibuka pada perangkat ini.');
    }
  }, []);

  return { dialPhone, sendWhatsApp };
}
