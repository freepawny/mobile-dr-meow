/**
 * @file Kumpulan fungsi murni untuk validasi aturan bisnis dan kalkulasi LBS DR. MEOWW.
 * @layer Utils
 */

import { CLINICAL_TEMP_RANGE, DELIVERY_FEE_RULES } from '@/constants/businessRules';
import type { GeoLocation, UpcomingDateOption, WeightCategory } from '@/types';

const EARTH_RADIUS_KM = 6371;
const SHORT_DAY_LABELS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const;

/**
 * Mengonversi sudut derajat ke radian.
 * @param deg Nilai sudut dalam derajat.
 * @returns Nilai sudut dalam radian.
 */
function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Memeriksa apakah tanggal bertepatan dengan hari Jumat (hari libur grooming & kurir).
 * @param dateIso String tanggal format YYYY-MM-DD atau ISO.
 * @returns True jika tanggal jatuh pada hari Jumat.
 */
export function isFridayBlocked(dateIso: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso.trim());
  if (match) {
    const utcDate = new Date(
      Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    );
    return (
      !Number.isNaN(utcDate.getTime()) &&
      utcDate.getUTCDay() === DELIVERY_FEE_RULES.FRIDAY_DAY_INDEX
    );
  }
  const parsed = new Date(dateIso);
  if (Number.isNaN(parsed.getTime())) {
    return false;
  }
  return parsed.getDay() === DELIVERY_FEE_RULES.FRIDAY_DAY_INDEX;
}

/**
 * Memvalidasi apakah suhu tubuh kucing berada dalam rentang normal (37.8 - 39.2 C).
 * @param temperatureCelsius Suhu tubuh terukur dalam derajat Celsius.
 * @returns True jika suhu normal, false jika di luar batas klinis.
 */
export function isTempNormal(temperatureCelsius: number): boolean {
  return (
    temperatureCelsius >= CLINICAL_TEMP_RANGE.MIN &&
    temperatureCelsius <= CLINICAL_TEMP_RANGE.MAX
  );
}

/**
 * Menghitung jarak garis lurus antar dua koordinat bumi menggunakan rumus Haversine.
 * @param origin Titik koordinat awal.
 * @param destination Titik koordinat tujuan.
 * @returns Jarak tempuh dalam kilometer (dibulatkan 2 desimal).
 */
export function calculateDistanceKm(origin: GeoLocation, destination: GeoLocation): number {
  const dLat = toRadians(destination.latitude - origin.latitude);
  const dLng = toRadians(destination.longitude - origin.longitude);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(origin.latitude)) *
      Math.cos(toRadians(destination.latitude)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
}

/**
 * Menghitung tarif ongkos kirim antar-jemput berdasarkan radius kilometer dari cabang.
 * @param distanceKm Jarak dalam kilometer.
 * @returns Nominal ongkos kirim dalam Rupiah.
 */
export function calculateDeliveryFee(distanceKm: number): number {
  if (distanceKm <= 0) {
    return 0;
  }
  if (distanceKm <= DELIVERY_FEE_RULES.ZONE_1_MAX_KM) {
    return DELIVERY_FEE_RULES.ZONE_1_FEE;
  }
  if (Math.ceil(distanceKm) === DELIVERY_FEE_RULES.ZONE_2_KM) {
    return DELIVERY_FEE_RULES.ZONE_2_FEE;
  }
  if (distanceKm <= DELIVERY_FEE_RULES.ZONE_3_MAX_KM) {
    return DELIVERY_FEE_RULES.ZONE_3_FEE;
  }
  const extraKm = Math.ceil(distanceKm - DELIVERY_FEE_RULES.ZONE_3_MAX_KM);
  return DELIVERY_FEE_RULES.ZONE_3_FEE + extraKm * DELIVERY_FEE_RULES.EXTRA_PER_KM;
}

/**
 * Menormalkan nomor telepon Indonesia ke format internasional diawali 62.
 * @param rawPhone Nomor telepon mentah dari input pengguna atau cabang.
 * @returns String digit telepon dengan prefiks 62.
 */
export function normalizePhoneTo62(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.startsWith('62')) {
    return digits;
  }
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  return `62${digits}`;
}

/**
 * Memetakan berat badan kucing (kg) ke kategori tarif grooming resmi.
 * @param weightKg Berat badan kucing dalam kilogram.
 * @returns Kategori bobot (`XS`, `S`, `M_L`, atau `XL`).
 */
export function weightKgToCategory(weightKg: number): WeightCategory {
  if (weightKg < 1.5) {
    return 'XS';
  }
  if (weightKg < 2.0) {
    return 'S';
  }
  if (weightKg <= 5.0) {
    return 'M_L';
  }
  return 'XL';
}

/**
 * Mengembalikan nilai berat tengah representatif (kg) dari kategori bobot.
 * @param category Kategori bobot kucing.
 * @returns Nilai berat dalam kilogram untuk inisialisasi dial.
 */
export function categoryToDefaultWeightKg(category: WeightCategory): number {
  switch (category) {
    case 'XS':
      return 1.2;
    case 'S':
      return 1.8;
    case 'M_L':
      return 3.4;
    case 'XL':
      return 5.8;
  }
}

/**
 * Membentuk daftar tanggal mendatang beserta label hari Indonesia dan penanda hari Jumat libur.
 * @param startDate Tanggal awal referensi (default: hari ini).
 * @param count Jumlah hari berturut-turut yang dihasilkan (default: 7).
 * @returns Daftar opsi tanggal terformat ISO `YYYY-MM-DD`.
 */
export function buildUpcomingBookingDates(
  startDate: Date = new Date(),
  count = 7
): UpcomingDateOption[] {
  const results: UpcomingDateOption[] = [];
  const base = new Date(
    Date.UTC(startDate.getFullYear(), startDate.getMonth(), startDate.getDate())
  );

  for (let offset = 0; offset < count; offset += 1) {
    const current = new Date(base);
    current.setUTCDate(base.getUTCDate() + offset);
    const year = current.getUTCFullYear();
    const month = String(current.getUTCMonth() + 1).padStart(2, '0');
    const day = String(current.getUTCDate()).padStart(2, '0');
    const iso = `${year}-${month}-${day}`;
    results.push({
      iso,
      dayLabel: SHORT_DAY_LABELS[current.getUTCDay()],
      dayNumber: day,
      isFriday: isFridayBlocked(iso),
    });
  }

  return results;
}
