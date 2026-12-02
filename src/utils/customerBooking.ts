/**
 * @file Fungsi murni validasi form booking customer (tanggal dan nomor telepon).
 * @layer Utils
 */

import { CUSTOMER_FORM_RULES } from '@/constants/customerOptions';

/**
 * Memvalidasi tanggal format YYYY-MM-DD secara ketat, termasuk menolak tanggal mustahil.
 * @param dateIso String tanggal dari input pengguna.
 * @returns True jika tanggal valid dan benar-benar ada di kalender.
 */
export function isValidBookingDate(dateIso: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso.trim());
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

/**
 * Mengambil hanya digit dari nomor telepon customer.
 * @param rawPhone Nomor telepon mentah dari input.
 * @returns String berisi digit saja.
 */
export function normalizeCustomerPhone(rawPhone: string): string {
  return rawPhone.replace(/\D/g, '');
}

/**
 * Memeriksa apakah nomor telepon customer memenuhi panjang minimum.
 * @param rawPhone Nomor telepon mentah dari input.
 * @returns True jika jumlah digit mencukupi.
 */
export function isCustomerPhoneValid(rawPhone: string): boolean {
  return normalizeCustomerPhone(rawPhone).length >= CUSTOMER_FORM_RULES.PHONE_MIN_DIGITS;
}
