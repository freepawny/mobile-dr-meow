/**
 * @file Definisi kontrak tipe data domain dan DTO API aplikasi DR. MEOWW Mobile.
 * @layer Types
 */

/** Identitas lokasi cabang operasional DR. MEOWW di Kota Malang. */
export type BranchId = 'sukun' | 'pakis';

/** Identitas titik lokasi uji untuk mode simulasi kalkulator ongkir LBS di emulator. */
export type LbsSimulationPointId =
  | 'gps'
  | 'pusat_malang'
  | 'zona_1'
  | 'zona_2'
  | 'zona_3'
  | 'zona_4';

/** Peran akun internal operasional yang diizinkan mengakses portal staf/kurir. */
export type InternalRole = 'driver' | 'staff';

/** Metode pemenuhan layanan grooming dan antar-jemput. */
export type ServiceMethod = 'drop_off' | 'on_site' | 'pick_up_delivery' | 'house_call';

/** Kategori bobot kucing yang menentukan tarif dasar paket. */
export type WeightCategory = 'XS' | 'S' | 'M_L' | 'XL';

/** Klasifikasi temperamen kucing untuk penanganan khusus. */
export type CatTemperament = 'normal' | 'anxious' | 'aggressive';

/** Identitas paket layanan grooming inti. */
export type GroomingPackageId = 'komplit' | 'hair_skin' | 'sensitive_skin';

/** Status progres pengerjaan grooming 4 tahap. */
export type BookingStatus = 'waiting' | 'bathing' | 'drying_finishing' | 'ready';

/** Status progres logistik kurir antar-jemput. */
export type DispatchStatus =
  | 'assigned'
  | 'heading_to_location'
  | 'picked_up'
  | 'delivering_home'
  | 'completed';

/** Koordinat geografis untuk kalkulasi jarak LBS. */
export interface GeoLocation {
  latitude: number;
  longitude: number;
}

/** Payload permintaan pembuatan reservasi tamu (guest booking). */
export interface CreateBookingRequestDTO {
  branchId: BranchId;
  serviceMethod: ServiceMethod;
  packageId: GroomingPackageId;
  weightCategory: WeightCategory;
  catName: string;
  temperament: CatTemperament;
  bookingDate: string;
  timeSlot: string;
  customerName: string;
  customerPhone: string;
  pickupCoordinates?: GeoLocation;
  deliveryFee: number;
  totalPrice: number;
}

/** Respons ringkasan reservasi dan pelacakan status layanan untuk pelanggan. */
export interface BookingResponseDTO {
  id: string;
  bookingCode: string;
  branchId: BranchId;
  catName: string;
  serviceMethod: ServiceMethod;
  groomingStatus: BookingStatus;
  dispatchStatus?: DispatchStatus;
  temperatureC?: number;
  isTempNormal?: boolean;
  photoSignedUrl?: string;
  bookingDate: string;
  timeSlot: string;
}

/** Item tugas dan antrean cabang untuk aktor internal (Driver atau Staf Klinik). */
export interface InternalTaskDTO extends BookingResponseDTO {
  customerName: string;
  customerPhone: string;
  weightCategory: WeightCategory;
  temperament: CatTemperament;
  pickupCoordinates?: GeoLocation;
  photoPath?: string;
  notes?: string;
}

/** Payload pembaruan status tugas, skrining klinis, dan foto bukti. */
export interface UpdateTaskRequestDTO {
  bookingId: string;
  groomingStatus?: BookingStatus;
  dispatchStatus?: DispatchStatus;
  temperatureC?: number;
  temperament?: CatTemperament;
  photoPath?: string;
  notes?: string;
}

/** Konteks sesi pengguna internal terautentikasi yang disimpan di SecureStore. */
export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  userId: string;
  role: InternalRole;
  branchId: BranchId;
  keepLoggedIn: boolean;
}

/** Item mutasi status lapangan yang disimpan sementara saat perangkat offline. */
export interface OfflineQueueItem {
  queueId: string;
  bookingId: string;
  payload: UpdateTaskRequestDTO;
  localPhotoUri?: string;
  createdAt: string;
  retryCount: number;
}

/** Representasi error terstruktur hasil panggilan API. */
export interface ApiError {
  code: string;
  status?: number;
  message: string;
  retryable: boolean;
}

/** Pembungkus standar hasil layanan API untuk seluruh layer service. */
export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: ApiError };

/** Satu item pilihan tanggal mendatang pada pemilih jadwal horizontal. */
export interface UpcomingDateOption {
  iso: string;
  dayLabel: string;
  dayNumber: string;
  isFriday: boolean;
}
