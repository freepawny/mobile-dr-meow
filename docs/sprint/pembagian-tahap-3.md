# Pembagian Tugas Paralel (4 Anggota) — Sprint Tahap 3

Dokumen ini memecah [sprint-tahap-3.md](./sprint-tahap-3.md) menjadi **empat sub-sprint paralel** khusus untuk **Tahap 3** agar:
1. **Nol konflik merge (*zero merge conflict*)** berkat kepemilikan file yang terpisah eksklusif di `src/`.
2. **Kontribusi Git setiap anggota terlihat jelas** sesuai pertanyaan ke-5 rubrik Tahap 3.
3. **Keempat anggota menguasai alur menyeluruh** sebelum masuk Tahap 4 (Testing & Profiling).

*(Catatan: Pembagian ini khusus Tahap 3 dan dapat diatur ulang pada `pembagian-tahap-4.md` serta `pembagian-tahap-5.md`).*

---

## Aturan UI Polosan (*Functional-First / Barebones UI*) — WAJIB DIPATUHI AGENT

> [!IMPORTANT]
> **Desain UI visual BELUM dibuat/difinalisasi pada tahap ini.** Oleh karena itu, saat mengimplementasikan layar (`src/app/`) dan komponen (`src/components/`), seluruh anggota dan AI agent **WAJIB membuat tampilan sepolos dan sesederhana mungkin** (*barebones functional UI*):
> 1. **Fokus Penuh pada Struktur & Fungsi:** Bangun struktur JSX, alur navigasi, integrasi `services/`/`hooks/`, serta state *loading*, *error*, dan *empty* secara utuh. **DILARANG** membuang waktu atau baris kode untuk dekorasi visual, animasi, shadow, ikon/ilustrasi rumit, atau *custom styling* kompleks.
> 2. **Gunakan Style Minimalis Bawaan (`commonStyles.ts`):** Cukup pakai `SafeAreaView` + `ScrollView` / `KeyboardAvoidingView` dengan `padding`/`gap` dasar, border sederhana pada input teks agar terlihat, dan tinggi minimal sentuh (`minHeight: 44/48` via `commonStyles`) agar layar tetap dapat diuji di perangkat/emulator. File `src/styles/customerStyles.ts` dan `src/styles/internalStyles.ts` cukup berisi placeholder minimal hingga fase *UI polish* dimulai.
> 3. **Tetap Jaga Aksesibilitas Native:** Prop `accessibilityRole`, `accessibilityLabel`, dan `accessibilityState` tetap wajib dipasang sejak awal karena melekat pada struktur JSX, bukan dekorasi visual.

---

## Peta Kerja Paralel (3 Fase)

```text
Fase 0 (Kontrak Bersama & Setup — Sudah Ada + Supabase SQL)
  src/types/dto.ts, src/constants/*, src/utils/businessLogic.ts,
  storageService.ts, secureStorage.ts, stub Auth/BranchContext, & skema Supabase
          │
          ├──────────────────┬──────────────────┬──────────────────┐
          ▼                  ▼                  ▼                  ▼
  Muhammad Budi K.    Shofa Khafidin     Rifadz Maulana     Farel Wahyu F.
  feat/tahap3-        feat/tahap3-       feat/tahap3-       feat/tahap3-
  core-auth           customer-notif     hardware-native    internal-offline
          │                  │                  │                  │
          └──────────────────┴──────────────────┴──────────────────┘
                                     ▼
Fase 3 (Integrasi ke dev → Uji 5 Skenario Tahap 3 → Rilis ke main)
```

---

## Fase 0 — Fondasi Bersama (Sebelum Pisah Branch Fitur)

- [x] Dependensi Expo SDK 54 terpasang (`@supabase/supabase-js`, `expo-secure-store`, `AsyncStorage`, `expo-location`, `expo-camera`, `expo-sensors`, `expo-notifications`, `safe-area-context`).
- [x] Kontrak bersama dibuat: `src/types/dto.ts`, `src/constants/config.ts`, `theme.ts`, `businessRules.ts`, `src/utils/businessLogic.ts`, `src/services/storageService.ts`, `src/services/secureStorage.ts`, dan stub `AuthContext` + `BranchContext`.
- [ ] Buat `.env` lokal dari `.env.example` dan eksekusi skema SQL (`profiles`, `bookings`, `task_updates`, RPC, RLS, & buckets) di proyek Supabase tim.

---

## Sub-Sprint 1: Muhammad Budi Kusuma — *Core API, Auth, Route Guard & Shared UI*

- **Branch Kerja:** `feat/tahap3-core-auth`
- **Fokus Rubrik Tahap 3:** API Client (`timeout`/`retry`/HTTP error), Supabase Auth JWT, `expo-secure-store` validation, & Route Guard.

### Kepemilikan File Eksklusif
- `src/services/supabaseClient.ts`
- `src/services/apiClient.ts`
- `src/services/authService.ts`
- `src/hooks/useRouteGuard.ts`
- `src/contexts/AuthContext.tsx` & `src/contexts/BranchContext.tsx` *(finalisasi dari stub)*
- `src/components/common/AppButton.tsx` & `src/components/common/AppTextInput.tsx`
- `src/app/index.tsx`, `src/app/(internal)/_layout.tsx`, & `src/app/(internal)/login.tsx` (`SCR-04`)

### Checklist Langkah
- [ ] Buat `supabaseClient.ts` memakai `ExpoSecureStoreAdapter` dan `apiClient.ts` (`AbortController` 10 dtk, bounded retry `2x` khusus `GET`, pemetaan HTTP `400`–`5xx`).
- [ ] Buat `authService.ts` (`signIn`, `signOut`, verifikasi `profiles.is_active`, `role`, `branch_id`) dan sambungkan ke `AuthContext.tsx` dengan validasi *cold start*.
- [ ] Bangun `useRouteGuard.ts`, `AppButton.tsx`, `AppTextInput.tsx` (target sentuh `>= 44/48 dp`, `accessibilityRole`/`State`/`LiveRegion`), dan layar `SCR-04`.
- [ ] Verifikasi `npx tsc --noEmit` & `npm run lint` (0 error).

---

## Sub-Sprint 2: Shofa Khafidin — *Alur Customer (Guest) & Notifikasi*

- **Branch Kerja:** `feat/tahap3-customer-notif`
- **Fokus Rubrik Tahap 3:** Guest booking REST/RPC, integrasi kalkulator LBS di UI, validasi Jumat, & `expo-notifications`.

### Kepemilikan File Eksklusif
- `src/services/bookingService.ts`
- `src/services/notificationService.ts`
- `src/styles/customerStyles.ts`
- `src/app/(customer)/_layout.tsx`
- `src/app/(customer)/index.tsx` (`SCR-01`)
- `src/app/(customer)/booking.tsx` (`SCR-02`)
- `src/app/(customer)/tracking.tsx` (`SCR-03`)

### Checklist Langkah
- [ ] Buat `bookingService.ts` (`createGuestBooking`, `getBookingByCode`, simpan/baca `LAST_BOOKING_CODE` lewat `storageService.ts` + `sanitize`).
- [ ] Buat `notificationService.ts` (izin notifikasi, channel `booking-updates`, notifikasi lokal konfirmasi booking & update status).
- [ ] Lengkapi `SCR-01` (katalog 3 paket, info cabang, pintasan booking terakhir, panggil `telephonyService`), `SCR-02` (3-Step stepper, `isFridayBlocked`, integrasi `useLocation` + `calculateDeliveryFee`), dan `SCR-03` (tracking 4 tahap + foto *signed URL*).
- [ ] Verifikasi `npx tsc --noEmit` & `npm run lint` (0 error).

---

## Sub-Sprint 3: Rifadz Maulana Herianto Putra — *Hardware Native (LBS, Kamera/Sensor & Telephony)*

- **Branch Kerja:** `feat/tahap3-hardware-native`
- **Fokus Rubrik Tahap 3:** `expo-location` (LBS), `expo-camera` + `expo-sensors` (kamera & sensor stabilitas), & `Linking` (Telephony).

### Kepemilikan File Eksklusif
- `src/hooks/useLocation.ts`
- `src/hooks/useDeviceStability.ts`
- `src/components/common/CameraCaptureModal.tsx` (`MOD-01`)
- `src/services/telephonyService.ts`

### Checklist Langkah
- [ ] Bangun `useLocation.ts` (`expo-location` foreground, `Accuracy.Balanced`, kalkulasi jarak via `calculateDistanceKm`, fallback `DEFAULT_FALLBACK_COORDS` + mode simulasi emulator).
- [ ] Bangun `useDeviceStability.ts` (`Accelerometer` interval 200 ms untuk indikator perangkat stabil, wajib cleanup listener saat modal tutup / `background`).
- [ ] Bangun `CameraCaptureModal.tsx` (`MOD-01`, `CameraView` full-screen + fallback *mock photo picker* di emulator, aksesibel TalkBack/VoiceOver).
- [ ] Bangun `telephonyService.ts` (`callPhone` via `tel:` & `openWhatsApp` via `https://wa.me/` memakai `normalizePhoneTo62` dan cek `canOpenURL`).
- [ ] Verifikasi `npx tsc --noEmit` & `npm run lint` (0 error).

---

## Sub-Sprint 4: Farel Wahyu Firdaus — *Operasional Internal, Offline Queue & App Lifecycle*

- **Branch Kerja:** `feat/tahap3-internal-offline`
- **Fokus Rubrik Tahap 3:** Daftar tugas cabang terproteksi RLS, mutasi status + skrining klinis, `offlineQueue`, & `AppState` lifecycle.

### Kepemilikan File Eksklusif
- `src/services/taskService.ts`
- `src/services/offlineQueue.ts`
- `src/hooks/useAppLifecycle.ts`
- `src/styles/internalStyles.ts`
- `src/app/(internal)/index.tsx` (`SCR-05`)
- `src/app/(internal)/task/[id].tsx` (`SCR-06`)

### Checklist Langkah
- [ ] Bangun `offlineQueue.ts` berbasis `storageService.ts` + `sanitize` (enqueue, getQueue, flush berurutan tanpa duplikasi, nol token di antrean).
- [ ] Bangun `taskService.ts` (fetch tugas cabang, update booking + `task_updates`, upload foto ke *private bucket* + request *signed URL*).
- [ ] Bangun `useAppLifecycle.ts` (`AppState` untuk *auto-flush* `offlineQueue` dan revalidasi saat `active`, serta cleanup saat `background`).
- [ ] Bangun `SCR-05` (daftar tugas cabang, banner offline/antrean, tombol sinkronisasi, panggil `telephonyService`, logout bersih) dan `SCR-06` (*role-adaptive* `driver` vs `staff`, peringatan suhu di luar `37,8–39,2°C`, integrasi `MOD-01`).
- [ ] Verifikasi `npx tsc --noEmit` & `npm run lint` (0 error).

---

## Fase 3 — Integrasi, Uji 5 Skenario & Kesiapan Jawab Rubrik

1. **Merge & Cek Statis:** Gabungkan keempat branch `feat/tahap3-*` ke `dev` menggunakan *merge commit* (setelah `git pull origin dev` + `npx tsc --noEmit`), lalu pastikan `npx tsc --noEmit` dan `npm run lint` tetap **0 error**.
2. **Uji End-to-End Bersama:** Jalankan seluruh 5 skenario uji pada Langkah 6 di `sprint-tahap-3.md` pada perangkat fisik dan emulator.
3. **Cross-Explain (Siap Jawab 5 Pertanyaan Tahap 3):** Pastikan **keempat anggota** mampu menjelaskan:
   - Endpoint, DTO, parsing JSON, dan penyimpanan JWT di `expo-secure-store`.
   - Bagaimana `apiClient.ts` & `offlineQueue.ts` menangani offline, timeout, retry, dan error HTTP.
   - Mengapa pemrosesan asinkron dan *cleanup listener* mencegah blocking, *memory leak*, dan ANR.
   - Bagaimana alur integrasi LBS, kamera/sensor, telephony, notifikasi, dan `AppState` lifecycle.
   - Pembagian file dan alur Git masing-masing anggota pada repository.
