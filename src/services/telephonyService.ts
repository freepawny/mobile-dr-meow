/**
 * @file Membuka dialer dan WhatsApp melalui deep link yang tersedia di perangkat.
 * @layer Services
 */

import * as Linking from 'expo-linking';
import { normalizePhoneTo62 } from '@/utils/businessLogic';
import type { ApiResponse } from '@/types';

const INDONESIAN_PHONE_PATTERN = /^62[1-9]\d{7,12}$/;

/**
 * Membuka aplikasi telepon untuk menghubungi nomor yang telah dinormalisasi.
 * @param phone Nomor telepon cabang atau pelanggan dalam format lokal/internasional.
 * @returns Hasil pembukaan dialer atau error yang aman ditampilkan oleh UI.
 */
export async function callPhone(phone: string): Promise<ApiResponse<void>> {
  const normalizedPhone = normalizePhoneTo62(phone);
  if (!INDONESIAN_PHONE_PATTERN.test(normalizedPhone)) {
    return {
      ok: false,
      error: {
        code: 'INVALID_PHONE',
        message: 'Nomor telepon tidak valid.',
        retryable: false,
      },
    };
  }

  try {
    const url = `tel:${normalizedPhone}`;
    if (!(await Linking.canOpenURL(url))) {
      return {
        ok: false,
        error: {
          code: 'DIALER_UNAVAILABLE',
          message: 'Aplikasi telepon tidak tersedia di perangkat ini.',
          retryable: false,
        },
      };
    }
    await Linking.openURL(url);
    return { ok: true, data: undefined };
  } catch (error) {
    console.error(
      '[telephonyService.callPhone]',
      error instanceof Error ? error.message : 'Dialer tidak dapat dibuka.'
    );
    return {
      ok: false,
      error: {
        code: 'DIALER_OPEN_FAILED',
        message: 'Aplikasi telepon tidak dapat dibuka. Silakan coba lagi.',
        retryable: false,
      },
    };
  }
}

/**
 * Membuka tautan WhatsApp dengan nomor dan teks yang sudah diamankan untuk URL.
 * @param phone Nomor telepon tujuan dalam format lokal/internasional.
 * @param text Pesan WhatsApp yang akan dikirim pengguna.
 * @returns Hasil pembukaan tautan WhatsApp atau error yang aman ditampilkan oleh UI.
 */
export async function openWhatsApp(
  phone: string,
  text: string
): Promise<ApiResponse<void>> {
  const normalizedPhone = normalizePhoneTo62(phone);
  if (!INDONESIAN_PHONE_PATTERN.test(normalizedPhone)) {
    return {
      ok: false,
      error: {
        code: 'INVALID_PHONE',
        message: 'Nomor WhatsApp tidak valid.',
        retryable: false,
      },
    };
  }

  try {
    const url = `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(text)}`;
    if (!(await Linking.canOpenURL(url))) {
      return {
        ok: false,
        error: {
          code: 'WHATSAPP_UNAVAILABLE',
          message: 'WhatsApp atau browser untuk membuka tautannya tidak tersedia.',
          retryable: false,
        },
      };
    }
    await Linking.openURL(url);
    return { ok: true, data: undefined };
  } catch (error) {
    console.error(
      '[telephonyService.openWhatsApp]',
      error instanceof Error ? error.message : 'Tautan WhatsApp tidak dapat dibuka.'
    );
    return {
      ok: false,
      error: {
        code: 'WHATSAPP_OPEN_FAILED',
        message: 'WhatsApp tidak dapat dibuka. Silakan coba lagi.',
        retryable: false,
      },
    };
  }
}
