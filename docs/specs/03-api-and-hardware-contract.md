# 03 — Kontrak REST API, Pola Async/Offline & Spesifikasi Hardware Native (`DR. MEOWW Mobile`)

> **Catatan Referensi:** Struktur folder `src/` dan aturan layer mengacu ke [ARCHITECTURE.md](../ARCHITECTURE.md), sedangkan design token, konstanta bisnis, dan kontrak DTO TypeScript merujuk langsung ke `src/constants/` dan `src/types/dto.ts`.

---

## 1. Kontrak REST API & Skema Supabase

### 1.1 Header Wajib & Endpoint MVP (6 Operasi Inti)
- **Header Wajib:** `apikey: EXPO_PUBLIC_SUPABASE_ANON_KEY`, `Content-Type: application/json`, dan `Authorization: Bearer <access_token>` untuk seluruh endpoint internal (`SCR-05`, `SCR-06`, Storage).

| Operasi | Method & Endpoint Supabase | Layar | Peran & Keterangan |
| :--- | :--- | :--- | :--- |
| **Login & Profil** | `POST /auth/v1/token?grant_type=password` + `GET /rest/v1/profiles?id=eq.<uid>` | `SCR-04` | Verifikasi kredensial, `is_active`, `role`, & `branch_id`. |
| **Buat Booking Guest** | `POST /rest/v1/rpc/create_guest_booking` | `SCR-02` | Simpan reservasi anonim & kembalikan `booking_code` unik. |
| **Lacak Booking Guest** | `GET /rest/v1/rpc/get_booking_by_code?p_code=<code>` | `SCR-03` | Ambil status 4 tahap, suhu vital, & *signed URL* foto bukti. |
| **Daftar Tugas Cabang** | `GET /rest/v1/bookings?branch_id=eq.<branchId>&order=booking_date.asc` | `SCR-05` | Dibatasi RLS server sesuai `branch_id` & `role` aktif. |
| **Update Tugas / Klinis** | `PATCH /rest/v1/bookings?id=eq.<id>` + `POST /rest/v1/task_updates` | `SCR-06` | Simpan suhu, temperamen, path foto, & status terbaru. |
| **Unggah & Sign Foto** | `POST /storage/v1/object/<bucket>/<path>` + `POST /storage/v1/object/sign/<bucket>/<path>` | `SCR-06` / `SCR-03` | Bucket privat: `handover-photos` & `intake-photos`. |

### 1.2 Skema Tabel Inti Supabase (Dengan RLS Aktif)
1. **`profiles`**: `id (uuid PK)`, `full_name`, `role ('driver' | 'staff')`, `branch_id ('sukun' | 'pakis')`, `is_active (boolean)`.
2. **`bookings`**: `id (uuid PK)`, `booking_code (text unique)`, `branch_id`, `service_method`, `package_id`, `cat_name`, `weight_category`, `temperament`, `customer_name`, `customer_phone`, `pickup_lat`, `pickup_lng`, `delivery_fee`, `total_price`, `booking_date`, `time_slot`, `grooming_status`, `dispatch_status`, `created_at`.
3. **`task_updates`**: `id (uuid PK)`, `booking_id (uuid FK)`, `updated_by (uuid FK)`, `actor_role`, `temperature_c (numeric)`, `is_temp_normal (boolean)`, `photo_path (text)`, `notes`, `created_at`.

---

## 2. Pola Async, Offline, Timeout, Retry & Error HTTP

### 2.1 API Client Wrapper (`src/services/apiClient.ts`)
- **Timeout Wajib:** Setiap panggilan `fetch` dibungkus `AbortController` dengan batas `API_CONFIG.TIMEOUT_MS` (`10000 ms`).
- **Bounded Retry:** Hanya dijalankan untuk method `GET` yang aman diulang (*idempotent*) maksimal `2x` (`API_CONFIG.MAX_GET_RETRIES`) dengan jeda `500 ms` lalu `1500 ms`, khusus untuk `NetworkError`, status `408`, `429`, dan `5xx`. Operasi mutasi (`POST`, `PATCH`) tidak di-retry otomatis tanpa kunci idempotensi untuk mencegah duplikasi data.
- **Anti-ANR:** Parsing JSON, kompresi gambar (`quality: 0.6`, max width `1080 px`), dan baca/tulis `expo-secure-store` dijalankan asinkron dengan indikator *loading* (`<= 300 ms`) serta pembatalan `AbortController` saat layar di-*unmount*.

### 2.2 Pemetaan Error HTTP
| Kondisi / Kode HTTP | `retryable` | Tindakan Sistem & Pesan Ramah Pengguna |
| :--- | :--- | :--- |
| **Offline / Network Error** | `true` | Tampilkan banner offline; untuk mutasi di `SCR-06`, masukkan ke `offlineQueue`. |
| **`400` Bad Request** | `false` | Tampilkan pesan validasi field terkait (*"Data tidak valid, periksa isian Anda."*). |
| **`401` Unauthorized** | `false` | Hapus sesi lokal (`clearSession`), reset context, arahkan ke `SCR-04`. |
| **`403` Forbidden** | `false` | Tolak akses (*"Akun tidak berwenang untuk cabang atau aksi ini."*). |
| **`404` Not Found** | `false` | Tampilkan *"Kode booking atau tugas tidak ditemukan."* |
| **`408` / Abort Timeout** | `true` | *"Koneksi lambat (timeout 10 detik). Silakan coba lagi."* |
| **`429` Too Many Requests** | `true` | Terapkan jeda sebelum percobaan ulang (*"Terlalu banyak permintaan, tunggu sebentar."*). |
| **`5xx` Server Error** | `true` | *"Layanan sedang mengalami gangguan sementara."* |

### 2.3 Antrean Offline (`src/services/offlineQueue.ts`)
- **Penyimpanan:** Disimpan lewat `storageService.ts` + `sanitize()` di `STORAGE_KEYS.PENDING_TASK_UPDATES` (**hanya** menyimpan `queueId`, `bookingId`, `payload: UpdateTaskRequestDTO`, `localPhotoUri`, `createdAt`, `retryCount` — dilarang menyimpan token atau kata sandi).
- **Sinkronisasi:** Di-*flush* berurutan saat jaringan kembali pulih, saat aplikasi masuk state `active` (`AppState`), atau ketika staf/driver menekan tombol **"Sinkronkan Antrean"** di `SCR-05`. Item yang sukses langsung dihapus dari antrean.

---

## 3. Spesifikasi Integrasi Hardware Native & Lifecycle

### 3.1 LBS & Kalkulator Jarak (`src/hooks/useLocation.ts` — `expo-location`)
- Meminta izin foreground (`requestForegroundPermissionsAsync`) lalu memanggil `getCurrentPositionAsync({ accuracy: Accuracy.Balanced })`.
- Menghitung jarak ke koordinat cabang Sukun/Pakis memakai `calculateDistanceKm` & `calculateDeliveryFee` di `src/utils/businessLogic.ts`.
- **Fallback Emulator / Izin Ditolak:** Otomatis mengembalikan `DEFAULT_FALLBACK_COORDS` (`-7.9784, 112.6318`) dengan flag `isFallback: true` dan opsi titik simulasi zona tarif di layar pengujian.

### 3.2 Kamera & Sensor Kestabilan (`MOD-01` & `src/hooks/useDeviceStability.ts`)
- Menggunakan `CameraView` (`expo-camera`) di dalam modal layar penuh `src/components/common/CameraCaptureModal.tsx` (`MOD-01`) dan `Accelerometer` (`expo-sensors`) dengan interval `200 ms`.
- Sensor menghitung perubahan magnitudo percepatan (`|sqrt(x^2 + y^2 + z^2) - 1|`) untuk menampilkan indikator **"Ponsel Stabil"** sebelum pengambilan foto klinis/serah-terima.
- **Cleanup Wajib:** Subscription sensor wajib dilepas saat `MOD-01` ditutup atau `AppState` berpindah ke `background`. Jika perangkat emulator tidak memiliki kamera/sensor, tampilkan *mock photo picker* agar alur tetap dapat diuji.

### 3.3 Telephony (`src/services/telephonyService.ts` — `Linking`)
- Normalisasi nomor telepon lokal melalui `normalizePhoneTo62` di `src/utils/businessLogic.ts`.
- `callPhone(phone)`: `Linking.openURL('tel:' + phone)`.
- `openWhatsApp(phone, text)`: `Linking.openURL('https://wa.me/' + normalized + '?text=' + encodeURIComponent(text))`.
- Selalu cek `Linking.canOpenURL` dan tampilkan `Alert` informatif bila aplikasi dialer atau WhatsApp tidak tersedia di perangkat/emulator.

### 3.4 Notifikasi (`src/services/notificationService.ts` — `expo-notifications`)
- Mendaftarkan izin notifikasi dan membuat *Android Notification Channel* menggunakan `NOTIFICATION_CONFIG.CHANNEL_ID` (`'booking-updates'`).
- Memicu `scheduleNotificationAsync` (lokal segera) saat booking terkonfirmasi di `SCR-02` (berisi `bookingCode`) dan saat status progres di `SCR-03` berubah (`waiting → bathing → drying_finishing → ready`).
- Jika izin notifikasi ditolak, layar `SCR-03` tetap menampilkan banner pembaruan status di dalam aplikasi.

### 3.5 App Lifecycle (`src/hooks/useAppLifecycle.ts` — `AppState`)
| Transisi `AppState` | Aksi Wajib Aplikasi | Tujuan |
| :--- | :--- | :--- |
| `active` → `background` / `inactive` | Hentikan subscription `Accelerometer` (`MOD-01`) dan batalkan request GPS yang masih tertunda. | Mencegah *memory leak* dan boros baterai saat driver buka Maps/WA. |
| `background` / `inactive` → `active` | (1) Jika di area internal, validasi ulang sesi & *flush* `offlineQueue` (`SCR-05`); (2) Jika di `SCR-03`, muat ulang status tracking terbaru. | Menjaga konsistensi keamanan sesi & kesegaran data setelah pindah aplikasi. |
