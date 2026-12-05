/**
 * @file Konstanta aturan bisnis DR. MEOWW (cabang Malang, tarif paket, suhu klinis, dan jadwal).
 * @layer Constants
 */

import type {
  BranchId,
  GeoLocation,
  GroomingPackageId,
  LbsSimulationPointId,
  WeightCategory,
} from '@/types';

/** Informasi operasional dua cabang DR. MEOWW di Kota Malang. */
export const BRANCHES: Record<
  BranchId,
  {
    id: BranchId;
    name: string;
    address: string;
    phone: string;
    coordinates: GeoLocation;
  }
> = {
  sukun: {
    id: 'sukun',
    name: 'Cabang Sukun',
    address: 'Perumahan La Vella No. 29, Bakalankrajan, Sukun, Malang',
    phone: '6287877373987',
    coordinates: { latitude: -7.9942, longitude: 112.6186 },
  },
  pakis: {
    id: 'pakis',
    name: 'Cabang Pakis',
    address: 'Perumahan Kota Mandala No. A10, Kedungrejo, Pakis, Malang',
    phone: '6285117551514',
    coordinates: { latitude: -7.9545, longitude: 112.6841 },
  },
};

/** Titik koordinat fallback Pusat Kota Malang saat izin GPS ditolak atau di emulator. */
export const DEFAULT_FALLBACK_COORDS: GeoLocation = {
  latitude: -7.9784,
  longitude: 112.6318,
};

/** Ambang batas suhu tubuh normal kucing dalam derajat Celsius. */
export const CLINICAL_TEMP_RANGE = {
  MIN: 37.8,
  MAX: 39.2,
} as const;

/** Daftar slot waktu operasional grooming (08.00 - 17.00 WIB). */
export const TIME_SLOTS = [
  '08:00 - 09:00',
  '09:00 - 10:00',
  '10:00 - 11:00',
  '11:00 - 12:00',
  '13:00 - 14:00',
  '14:00 - 15:00',
  '15:00 - 16:00',
] as const;

/** Skema harga dasar 3 paket grooming berdasarkan kategori bobot kucing (Rupiah). */
export const PACKAGE_PRICES: Record<GroomingPackageId, Record<WeightCategory, number>> = {
  komplit: { XS: 50000, S: 55000, M_L: 60000, XL: 65000 },
  hair_skin: { XS: 50000, S: 55000, M_L: 60000, XL: 65000 },
  sensitive_skin: { XS: 60000, S: 60000, M_L: 65000, XL: 70000 },
};

/** Konstanta tarif ongkos kirim berbasis radius kilometer (LBS). */
export const DELIVERY_FEE_RULES = {
  ZONE_1_MAX_KM: 4,
  ZONE_1_FEE: 5000,
  ZONE_2_KM: 5,
  ZONE_2_FEE: 10000,
  ZONE_3_MAX_KM: 7,
  ZONE_3_FEE: 15000,
  EXTRA_PER_KM: 2500,
  FRIDAY_DAY_INDEX: 5,
} as const;

/** Titik koordinat simulasi di Kota Malang untuk menguji seluruh zona tarif ongkir di emulator. */
export const LBS_SIMULATION_POINTS: Record<
  LbsSimulationPointId,
  { id: LbsSimulationPointId; label: string; coordinates: GeoLocation | null }
> = {
  gps: { id: 'gps', label: 'GPS Perangkat', coordinates: null },
  pusat_malang: {
    id: 'pusat_malang',
    label: 'Simulasi Alun-Alun Malang',
    coordinates: DEFAULT_FALLBACK_COORDS,
  },
  zona_1: {
    id: 'zona_1',
    label: 'Simulasi Zona 1 (<=4 km Sukun)',
    coordinates: { latitude: -7.982, longitude: 112.621 },
  },
  zona_2: {
    id: 'zona_2',
    label: 'Simulasi Zona 2 (~4.6 km Sukun)',
    coordinates: { latitude: -7.955, longitude: 112.63 },
  },
  zona_3: {
    id: 'zona_3',
    label: 'Simulasi Zona 3 (~6.2 km Sukun)',
    coordinates: { latitude: -7.94, longitude: 112.632 },
  },
  zona_4: {
    id: 'zona_4',
    label: 'Simulasi Zona 4 (>7 km / ~9.5 km)',
    coordinates: { latitude: -7.91, longitude: 112.64 },
  },
};
