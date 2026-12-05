/**
 * @file Kumpulan fungsi murni untuk validasi aturan bisnis dan kalkulasi LBS DR. MEOWW.
 * @layer Utils
 */

import { CLINICAL_TEMP_RANGE, DELIVERY_FEE_RULES } from '@/constants/businessRules';
import type { GeoLocation } from '@/types';

const EARTH_RADIUS_KM = 6371;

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
