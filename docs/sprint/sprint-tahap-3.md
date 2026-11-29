# Sprint Tahap 3: Development — API, LBS, Sensor, dan Komunikasi

- **Status:** Aktif (Siap Dikerjakan)
- **Sumber Peta General:** `../tugas-besar.md` (Tahap 3)
- **Prasyarat Wajib:** Baca `../../AGENTS.md`, `../ARCHITECTURE.md`, `../blueprint/README.md`, dan `../specs/` sebelum menulis atau mengubah kode di `src/`.

---

## 1. Pemetaan Rubrik Tahap 3 ke Implementasi DR. MEOWW

| Checklist Tahap 3 (`tugas-besar.md`) | Pertanyaan Kunci yang Harus Terjawab | Implementasi Target di `mobile-dr-meow` |
| :--- | :--- | :--- |
| **Repository Git** | Apa kontribusi setiap anggota dan bagaimana source code dikelola? | Branch `main`, `dev`, `feat/tahap3-*`, *Conventional Commits*, histori *merge commit* per anggota di GitHub. |
| **API Client & JWT/OAuth** | Endpoint, DTO, parsing JSON, dan token authentication apa yang digunakan? | `src/types/dto.ts`, `src/services/apiClient.ts`, `supabaseClient.ts` + `authService.ts`, `secureStorage.ts` (`expo-secure-store`), `AuthContext.tsx`, `useRouteGuard.ts`, `SCR-04`. |
| **Async / Offline Handling** | Bagaimana menangani offline, timeout, retry, error HTTP, & cegah blocking/ANR? | `AbortController` timeout 10 dtk, bounded retry `2x` (`GET`), pemetaan HTTP `400`–`5xx`, `offlineQueue.ts` + `storageService.ts` (`sanitize`), `SCR-05` & `SCR-06`. |
| **LBS dan Sensor** | Bagaimana LBS dan sensor diintegrasikan? | `useLocation.ts` (`expo-location` + Haversine & `calculateDeliveryFee` + fallback Malang di `SCR-02`), `useDeviceStability.ts` (`expo-sensors`) + `CameraCaptureModal.tsx` (`expo-camera`, `MOD-01`) di `SCR-06`. |
| **Telephony / Notifikasi / Lifecycle** | Bagaimana telephony, push/local notification, dan state lifecycle diintegrasikan? | `telephonyService.ts` (`Linking` `tel:` & `wa.me` di `SCR-01`/`03`/`05`), `notificationService.ts` (`expo-notifications` di `SCR-02`/`03`), `useAppLifecycle.ts` (`AppState` pause listener & auto-flush/refresh). |

---

## 2. Peta Layer & File Target (`src/`)

Alur dependensi **satu arah** mengikuti `../ARCHITECTURE.md`:

```text
src/app/ (SCR-01 s.d. SCR-06 + Route Guards)
  ├──► src/components/common/ (AppButton, AppTextInput, MOD-01 CameraCaptureModal)
  ├──► src/hooks/ & src/contexts/ (useLocation, useDeviceStability, useAppLifecycle, useRouteGuard, Auth/Branch)
  │      └──► src/services/ (apiClient, supabaseClient, auth/booking/task/notification/telephony/offlineQueue/storage/secureStorage)
  └──► src/utils/businessLogic.ts + src/types/dto.ts + src/constants/ + src/styles/
```

### Daftar File Target per Layer
| Layer | File Target | Status / Peran |
| :--- | :--- | :--- |
| **`src/types/`** | `dto.ts`, `index.ts` | *(Sudah ada)* Kontrak tipe domain, DTO API, `AuthSession`, `OfflineQueueItem`, `ApiResponse<T>`. |
| **`src/constants/`** | `config.ts`, `theme.ts`, `businessRules.ts` | *(Sudah ada)* Kunci storage, timeout/retry, palet `#1E5E4E`, cabang Sukun/Pakis, tarif paket & suhu. |
| **`src/utils/`** | `businessLogic.ts` | *(Sudah ada)* Fungsi murni: `isFridayBlocked`, `isTempNormal`, `calculateDistanceKm`, `calculateDeliveryFee`, `normalizePhoneTo62`. |
| **`src/styles/`** | `commonStyles.ts` *(sudah ada)*, `customerStyles.ts`, `internalStyles.ts` | Style modular berbasis token `theme.ts` dengan touch target `>= 44 dp`. |
| **`src/services/`** | `storageService.ts` & `secureStorage.ts` *(sudah ada)*, `supabaseClient.ts`, `apiClient.ts`, `authService.ts`, `bookingService.ts`, `taskService.ts`, `offlineQueue.ts`, `notificationService.ts`, `telephonyService.ts` | Seluruh I/O jaringan, Supabase Auth/REST/Storage, penyimpanan lokal, notifikasi, & deep-link telepon/WA. |
| **`src/contexts/`** | `AuthContext.tsx`, `BranchContext.tsx` | *(Kerangka sudah ada)* Finalisasi sinkronisasi `onAuthStateChange` & revalidasi *cold start*. |
| **`src/hooks/`** | `useRouteGuard.ts`, `useLocation.ts`, `useDeviceStability.ts`, `useAppLifecycle.ts` | Guard akses rute internal, pembacaan GPS + fallback, sensor kestabilan kamera, & `AppState` cleanup/sync. |
| **`src/components/`** | `common/AppButton.tsx`, `common/AppTextInput.tsx`, `common/CameraCaptureModal.tsx` (`MOD-01`) | Komponen aksesibel RN (`accessibilityLabel`/`Role`/`State`) & modal kamera + sensor full-screen. |
| **`src/app/`** | `_layout.tsx`, `index.tsx`, `(customer)/_layout.tsx`, `(customer)/index.tsx` (`SCR-01`), `(customer)/booking.tsx` (`SCR-02`), `(customer)/tracking.tsx` (`SCR-03`), `(internal)/_layout.tsx`, `(internal)/login.tsx` (`SCR-04`), `(internal)/index.tsx` (`SCR-05`), `(internal)/task/[id].tsx` (`SCR-06`) | Komposisi 6 layar MVP dan guard navigasi. |

---

## 3. High-Level Milestones (Langkah Eksekusi Tahap 3)

### Langkah 1 — Setup Database Supabase & `.env` Lokal
- [ ] Siapkan proyek Supabase beserta tabel `profiles`, `bookings`, `task_updates`, RPC `create_guest_booking` & `get_booking_by_code`, *private storage buckets* (`handover-photos`, `intake-photos`), serta kebijakan RLS per `branch_id` & `role`.
- [ ] Isi `.env` lokal dari `.env.example` (pastikan `.env` tidak ter-commit).

### Langkah 2 — Core API Client, Supabase Auth, & Route Guard
- [ ] Implementasikan `src/services/supabaseClient.ts` (memakai `ExpoSecureStoreAdapter`), `src/services/apiClient.ts` (timeout 10 dtk + bounded retry `GET`), `src/services/authService.ts`, dan finalisasi `AuthContext.tsx`.
- [ ] Bangun `useRouteGuard.ts`, komponen aksesibel `AppButton.tsx` & `AppTextInput.tsx`, serta layar login `SCR-04` (`src/app/(internal)/login.tsx`).

### Langkah 3 — Alur Customer (`SCR-01`–`SCR-03`) & Notifikasi
- [ ] Implementasikan `bookingService.ts` dan `notificationService.ts` (`expo-notifications` channel & trigger lokal).
- [ ] Bangun `SCR-01` (katalog, cabang, pintasan `LAST_BOOKING_CODE` via `storageService`), `SCR-02` (3-Step booking, blokir hari Jumat, integrasi ongkir LBS), dan `SCR-03` (konfirmasi `booking_code`, tracking 4 tahap, foto bukti signed URL).

### Langkah 4 — Hardware Native (LBS, Kamera/Sensor, & Telephony)
- [ ] Implementasikan `useLocation.ts` (`expo-location` + fallback Pusat Kota Malang) dan `telephonyService.ts` (`tel:` & WhatsApp via `Linking`).
- [ ] Implementasikan `useDeviceStability.ts` (`expo-sensors` interval 200 ms + cleanup) dan `CameraCaptureModal.tsx` (`MOD-01` dengan `expo-camera` + fallback *mock photo picker* di emulator).

### Langkah 5 — Operasional Internal (`SCR-05`–`SCR-06`), Offline Queue, & Lifecycle
- [ ] Implementasikan `taskService.ts`, `offlineQueue.ts` (via `storageService.ts`), dan `useAppLifecycle.ts` (`AppState` pause listener saat `background` & *auto-flush* saat `active`).
- [ ] Bangun `SCR-05` (daftar tugas terfilter cabang, banner offline, tombol sinkronisasi, logout bersih) dan `SCR-06` (*role-adaptive* `driver` vs `staff`, skrining suhu `37,8–39,2°C`, panggil `MOD-01`).

### Langkah 6 — Quality Gate & Verifikasi End-to-End
- [ ] Jalankan `npx tsc --noEmit` dan `npm run lint` hingga **0 error**.
- [ ] Uji 5 skenario rubrik: (1) Guest booking + LBS + notifikasi + validasi Jumat, (2) Cold start & login internal + branch guard RLS, (3) Skrining suhu + kamera/sensor + telephony, (4) Simulasi *airplane mode* → `offlineQueue` → pulih online *auto-flush*, (5) Perpindahan `AppState` tanpa *memory leak* / ANR.

---

## 4. Checklist Sebelum Commit Tahap 3

- [ ] `npx tsc --noEmit` dan `npm run lint` lulus dengan 0 error.
- [ ] Seluruh prinsip di `../ARCHITECTURE.md` terpenuhi (strict layering, cleanup listener, no-empty-catch, JSDoc, no hardcoded config, no token log).
- [ ] File `.env` tidak ikut ter-commit dan riwayat commit tiap anggota tercatat rapi di Git.
