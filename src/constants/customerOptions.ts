/**
 * @file Opsi pilihan dan label tampilan khusus alur Customer (Guest).
 * @layer Constants
 */

import { BRANCHES, LBS_SIMULATION_POINTS, TIME_SLOTS } from '@/constants/businessRules';
import type {
  BookingStatus,
  BranchId,
  CatTemperament,
  DispatchStatus,
  GroomingPackageId,
  LbsSimulationPointId,
  ServiceMethod,
  WeightCategory,
} from '@/types';

/** Satu opsi pilihan tunggal yang ditampilkan sebagai tombol chip aksesibel. */
export interface ChoiceOption<T extends string> {
  value: T;
  label: string;
}

/** Aturan validasi form customer agar tidak ada magic number di layer layar. */
export const CUSTOMER_FORM_RULES = {
  PHONE_MIN_DIGITS: 10,
} as const;

/** Urutan resmi progres grooming empat tahap pada layar tracking. */
export const GROOMING_STATUS_ORDER: BookingStatus[] = [
  'waiting',
  'bathing',
  'drying_finishing',
  'ready',
];

/** Label ramah pengguna untuk setiap status grooming. */
export const GROOMING_STATUS_LABELS: Record<BookingStatus, string> = {
  waiting: 'Menunggu Antrian',
  bathing: 'Sedang Dimandikan',
  drying_finishing: 'Blower / Finishing',
  ready: 'Siap Diambil / Diantar',
};

/** Label ramah pengguna untuk setiap metode pemenuhan layanan. */
export const SERVICE_METHOD_LABELS: Record<ServiceMethod, string> = {
  drop_off: 'Antar Sendiri (Drop Off)',
  on_site: 'On Site (Datang ke Cabang)',
  pick_up_delivery: 'Antar-Jemput Kurir',
  house_call: 'House Call',
};

/** Label ramah pengguna untuk setiap status logistik kurir. */
export const DISPATCH_STATUS_LABELS: Record<DispatchStatus, string> = {
  assigned: 'Kurir Ditugaskan',
  heading_to_location: 'Menuju Lokasi',
  picked_up: 'Kucing Diambil',
  delivering_home: 'Sedang Diantar Pulang',
  completed: 'Selesai',
};

/** Label tampilan untuk tiga paket grooming inti. */
export const PACKAGE_LABELS: Record<GroomingPackageId, string> = {
  komplit: 'Grooming Komplit',
  hair_skin: 'Hair & Skin',
  sensitive_skin: 'Sensitive Skin',
};

/** Label tampilan untuk kategori bobot kucing. */
export const WEIGHT_LABELS: Record<WeightCategory, string> = {
  XS: 'XS < 1,5 kg',
  S: 'S < 2 kg',
  M_L: 'M/L 2 - 5 kg',
  XL: 'XL > 5 kg',
};

/** Opsi metode layanan pada langkah pertama form booking. */
export const SERVICE_METHOD_OPTIONS: ChoiceOption<ServiceMethod>[] = (
  Object.keys(SERVICE_METHOD_LABELS) as ServiceMethod[]
).map((value) => ({ value, label: SERVICE_METHOD_LABELS[value] }));

/** Opsi temperamen kucing pada langkah kedua form booking. */
export const TEMPERAMENT_OPTIONS: ChoiceOption<CatTemperament>[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'anxious', label: 'Cemas' },
  { value: 'aggressive', label: 'Agresif' },
];

/** Opsi cabang operasional yang tersedia untuk reservasi tamu. */
export const BRANCH_OPTIONS: ChoiceOption<BranchId>[] = (Object.keys(BRANCHES) as BranchId[]).map(
  (id) => ({ value: id, label: BRANCHES[id].name })
);

/** Opsi slot waktu operasional grooming. */
export const TIME_SLOT_OPTIONS: ChoiceOption<string>[] = TIME_SLOTS.map((slot) => ({
  value: slot,
  label: slot,
}));

/** Opsi kategori bobot kucing beserta label deskriptifnya. */
export const WEIGHT_OPTIONS: ChoiceOption<WeightCategory>[] = (
  Object.keys(WEIGHT_LABELS) as WeightCategory[]
).map((value) => ({ value, label: WEIGHT_LABELS[value] }));

/** Opsi sumber lokasi dan titik simulasi zona tarif LBS pada langkah kedua form booking. */
export const LBS_SIMULATION_OPTIONS: ChoiceOption<LbsSimulationPointId>[] = (
  Object.keys(LBS_SIMULATION_POINTS) as LbsSimulationPointId[]
).map((id) => ({ value: id, label: LBS_SIMULATION_POINTS[id].label }));
