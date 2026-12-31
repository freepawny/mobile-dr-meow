/**
 * @file Opsi pilihan, metadata paket, konfigurasi dial, dan label tampilan Customer/Internal.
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

/** Satu opsi pilihan tunggal yang ditampilkan sebagai tombol chip atau segmented control. */
export interface ChoiceOption<T extends string> {
  value: T;
  label: string;
}

/** Rincian deskriptif satu paket grooming untuk layar katalog dan ringkasan. */
export interface PackageDetailMeta {
  id: GroomingPackageId;
  label: string;
  shortLabel: string;
  duration: string;
  description: string;
  features: readonly string[];
}

/** Aturan validasi form customer agar tidak ada magic number di layer layar. */
export const CUSTOMER_FORM_RULES = {
  PHONE_MIN_DIGITS: 10,
} as const;

/** Jumlah hari ke depan yang ditampilkan pada pemilih tanggal horizontal. */
export const UPCOMING_DATE_COUNT = 7;

/** Konfigurasi rentang dial penggaris untuk bobot kucing (kg). */
export const WEIGHT_DIAL_CONFIG = {
  MIN_KG: 0.5,
  MAX_KG: 9.0,
  STEP_KG: 0.1,
  DEFAULT_KG: 1.8,
  PX_PER_UNIT: 32,
} as const;

/** Konfigurasi rentang dial penggaris untuk skrining suhu klinis (°C). */
export const TEMP_DIAL_CONFIG = {
  MIN_C: 36.0,
  MAX_C: 41.5,
  STEP_C: 0.1,
  DEFAULT_C: 38.4,
  PX_PER_UNIT: 44,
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

/** Label singkat untuk timeline 4 orb dan badge kartu. */
export const GROOMING_SHORT_LABELS: Record<BookingStatus, string> = {
  waiting: 'Menunggu',
  bathing: 'Mandi',
  drying_finishing: 'Blower',
  ready: 'Siap',
};

/** Urutan resmi progres logistik kurir lima tahap. */
export const DISPATCH_STATUS_ORDER: DispatchStatus[] = [
  'assigned',
  'heading_to_location',
  'picked_up',
  'delivering_home',
  'completed',
];

/** Label ramah pengguna untuk setiap metode pemenuhan layanan. */
export const SERVICE_METHOD_LABELS: Record<ServiceMethod, string> = {
  drop_off: 'Drop Off',
  on_site: 'On Site',
  pick_up_delivery: 'Antar-Jemput',
  house_call: 'House Call',
};

/** Deskripsi singkat metode layanan untuk kartu grid 2x2. */
export const SERVICE_METHOD_SUBTITLES: Record<ServiceMethod, string> = {
  drop_off: 'Antar sendiri ke cabang',
  on_site: 'Datang & tunggu di klinik',
  pick_up_delivery: 'Dijemput kurir DR. MEOWW',
  house_call: 'Groomer datang ke rumah',
};

/** Label ramah pengguna untuk setiap status logistik kurir. */
export const DISPATCH_STATUS_LABELS: Record<DispatchStatus, string> = {
  assigned: 'Kurir Ditugaskan',
  heading_to_location: 'Menuju Lokasi',
  picked_up: 'Kucing Diambil',
  delivering_home: 'Diantar Pulang',
  completed: 'Selesai',
};

/** Label singkat untuk trek 5 titik pengiriman kurir. */
export const DISPATCH_SHORT_LABELS: Record<DispatchStatus, string> = {
  assigned: 'Tugas',
  heading_to_location: 'Menuju',
  picked_up: 'Diambil',
  delivering_home: 'Diantar',
  completed: 'Selesai',
};

/** Label tampilan untuk tiga paket grooming inti. */
export const PACKAGE_LABELS: Record<GroomingPackageId, string> = {
  komplit: 'Grooming Komplit',
  hair_skin: 'Hair & Skin',
  sensitive_skin: 'Sensitive Skin',
};

/** Metadata lengkap paket grooming untuk katalog SCR-01B. */
export const PACKAGE_DETAILS: Record<GroomingPackageId, PackageDetailMeta> = {
  komplit: {
    id: 'komplit',
    label: 'Grooming Komplit',
    shortLabel: 'Komplit',
    duration: '60 mnt',
    description: 'Perawatan menyeluruh agar bulu bersih, wangi, dan rapi.',
    features: [
      'Cek suhu vital & skrining telinga',
      'Mandi sampo premium + degreaser',
      'Potong kuku & bersihkan area mata',
      'Blower rendah bising & sisir finishing',
    ],
  },
  hair_skin: {
    id: 'hair_skin',
    label: 'Hair & Skin',
    shortLabel: 'Hair & Skin',
    duration: '65 mnt',
    description: 'Fokus nutrisi kulit & kilau bulu untuk kucing rontok.',
    features: [
      'Cek suhu vital & kondisi kulit',
      'Sampo anti-rontok & vitamin bulu',
      'Conditioner pelembap kulit lembut',
      'Deshedding ringan & blower finishing',
    ],
  },
  sensitive_skin: {
    id: 'sensitive_skin',
    label: 'Sensitive Skin',
    shortLabel: 'Sensitive',
    duration: '70 mnt',
    description: 'Formula hypoallergenic lembut untuk kulit sensitif/jamur.',
    features: [
      'Skrining klinis kulit menyeluruh',
      'Sampo medis hypoallergenic bebas parfum',
      'Bilas air hangat suhu stabil',
      'Pengeringan lembut & catatan klinis',
    ],
  },
};

/** Label tampilan untuk kategori bobot kucing. */
export const WEIGHT_LABELS: Record<WeightCategory, string> = {
  XS: 'XS (< 1,5 kg)',
  S: 'S (< 2 kg)',
  M_L: 'M/L (2 – 5 kg)',
  XL: 'XL (> 5 kg)',
};

/** Opsi metode layanan pada langkah pertama form booking. */
export const SERVICE_METHOD_OPTIONS: ChoiceOption<ServiceMethod>[] = (
  Object.keys(SERVICE_METHOD_LABELS) as ServiceMethod[]
).map((value) => ({ value, label: SERVICE_METHOD_LABELS[value] }));

/** Opsi temperamen kucing pada langkah kedua form booking dan skrining internal. */
export const TEMPERAMENT_OPTIONS: ChoiceOption<CatTemperament>[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'anxious', label: 'Cemas' },
  { value: 'aggressive', label: 'Agresif' },
];

/** Opsi cabang operasional yang tersedia untuk reservasi tamu dan portal internal. */
export const BRANCH_OPTIONS: ChoiceOption<BranchId>[] = (Object.keys(BRANCHES) as BranchId[]).map(
  (id) => ({ value: id, label: BRANCHES[id].name })
);

/** Opsi paket grooming untuk segmented control. */
export const PACKAGE_OPTIONS: ChoiceOption<GroomingPackageId>[] = (
  Object.keys(PACKAGE_DETAILS) as GroomingPackageId[]
).map((id) => ({ value: id, label: PACKAGE_DETAILS[id].shortLabel }));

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
