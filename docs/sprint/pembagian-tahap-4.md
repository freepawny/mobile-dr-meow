# Pembagian Tugas Paralel (4 Anggota) — Sprint Tahap 4

Dokumen ini memecah [sprint-tahap-4.md](./sprint-tahap-4.md) menjadi **empat sub-sprint paralel** khusus untuk **Tahap 4 (Testing & Profiling)** agar:
1. **Nol konflik merge (*zero merge conflict*)** berkat kepemilikan file test dan dokumen laporan yang terpisah eksklusif.
2. **Kontribusi Git setiap anggota terlihat jelas** sesuai rubrik mata kuliah.
3. **Keempat anggota menguasai bukti pengujian dan analisis profiling** sebelum masuk ke Tahap 5 (Final Product & Release).

> [!IMPORTANT]
> **Aturan Pengujian pada UI Polosan (*Behavior-First / Non-Visual Testing*) & Perbaikan Bug di `src/`:**
> 1. **Desain UI/UX Visual Masih Ditunda (`docs/specs/02-lean-srs-and-security.md` §6):** Pengujian UI (`__tests__/ui/`) wajib berbasis **perilaku & kontrak aksesibilitas** (`getByRole`, `getByLabelText`, `accessibilityState`, alur interaksi). **DILARANG** memakai *snapshot test* (`toMatchSnapshot()`) atau assertion `style` visual agar test tidak rapuh saat UI final dibuat.
> 2. **Dilarang *Styling* atau Menganggap UI Polosan sebagai Bug:** Jangan menambah dekorasi UI dan jangan mencatat tampilan *barebones* sebagai bug pada `04-test-matrix-and-bug-log.md`.
> 3. **Cakupan Profiling & Aksesibilitas:** Laporan profiling (`03-profiling-and-leak-report.md`) berstatus **Baseline Fungsional (Non-Visual)** (fokus *memory leak* listener `Accelerometer`/`CameraView`/`AppState`, async/offline, & anti-ANR), sedangkan audit aksesibilitas (`02-unit-ui-a11y-test-report.md`) menguji semantik & ergonomi struktur RN (`accessibilityRole`/`Label`/`State`/`LiveRegion`, `allowFontScaling`, `minHeight >= 44/48 dp`, *non-color cues*, dan token kontras `theme.ts`).
> 4. **Isolasi Perbaikan Bug `src/`:** Setiap temuan bug **wajib dicatat** terlebih dahulu di laporan bug masing-masing (dikonsolidasikan di `04-test-matrix-and-bug-log.md`). Bila perlu mengubah kode `src/`, anggota hanya boleh menyentuh file kepemilikan eksklusifnya pada Tahap 3 ([pembagian-tahap-3.md](./pembagian-tahap-3.md)); bug lintas-kontrak ditangani pada Fase 3 integrasi di `dev`.

---

## Peta Kerja Paralel (3 Fase)

```text
Fase 0 (Fondasi Test Runner di dev — Sudah Disiapkan)
  jest.config.js, jest.setup.ts, skrip npm test, & __tests__/smoke.test.tsx
          │
          ├──────────────────┬──────────────────┬──────────────────┐
          ▼                  ▼                  ▼                  ▼
  Muhammad Budi K.    Shofa Khafidin     Rifadz Maulana     Farel Wahyu F.
  feat/tahap4-        feat/tahap4-       feat/tahap4-       feat/tahap4-
  api-auth-security   unit-ui-customer   hardware-          async-offline-
                                         lifecycle-         internal
                                         profiling
          │                  │                  │                  │
          └──────────────────┴──────────────────┴──────────────────┘
                                     ▼
Fase 3 (Merge --no-ff ke dev → Verifikasi Penuh tsc/lint/test → Rilis ke main)
```

---

## Fase 0 — Fondasi Bersama (Sebelum Pisah Branch Fitur)

- [x] Dependensi test terpasang via `npx expo install`: `jest-expo`, `jest`, `@types/jest`, `@testing-library/react-native`.
- [x] Konfigurasi `jest.config.js`, `jest.setup.ts` (mock `AsyncStorage` & `expo-secure-store`), serta skrip `test`, `test:watch`, dan `test:coverage` ditambahkan ke `package.json`.
- [x] Smoke test `__tests__/smoke.test.tsx` lulus bersama `npx tsc --noEmit` dan `npm run lint` (**0 error**).

> [!NOTE]
> Proyek memakai `@testing-library/react-native` v14 (`^14.1.1`) untuk React 19.3: fungsi `render(...)`, `renderHook(...)`, dan `fireEvent.*(...)` bersifat **asinkron**, sehingga test UI/hook wajib memakai `async` + `await`.

---

## Sub-Sprint 1: Muhammad Budi Kusuma — *API Client, Auth & Security Testing*

- **Branch Kerja:** `feat/tahap4-api-auth-security`
- **Fokus Rubrik Tahap 4:** Pembuktian ketahanan REST API (`timeout`, *bounded retry*, pemetaan HTTP `400`–`5xx`), autentikasi JWT + validasi *cold start*, dan validasi keamanan penyimpanan lokal + RLS.

### Kepemilikan File Eksklusif
- `__tests__/services/apiClient.test.ts`
- `__tests__/services/authService.test.ts`
- `__tests__/security/secureStorageAndRls.test.ts`
- `docs/testing/01-api-and-security-test-report.md`

### Checklist Langkah
- [ ] Uji `apiClient.ts` pada skenario `GET` sukses, timeout `AbortController` `10000 ms`, *bounded retry* maksimal `2x` hanya untuk `GET` (`408`/`429`/`5xx`/network error), larangan auto-retry untuk `POST`/`PATCH`, serta pembersihan sesi + pemanggilan `unauthorizedHandler` saat HTTP `401`.
- [ ] Uji `authService.ts` pada alur `signInInternal` (validasi `is_active === false`, `branch_id` tidak cocok, kredensial salah, `.env` belum terisi) serta `revalidateColdStartSession` (`keepLoggedIn === false` menghapus sesi, offline saat `revalidateActiveSession` mempertahankan sesi lokal).
- [ ] Uji keamanan `secureStorage.ts` & kontrak sensitif (memastikan `saveSession`/`getSession`/`clearSession` memakai `expo-secure-store` tanpa fallback ke `AsyncStorage`, dan payload error/log tidak membocorkan `accessToken`/`refreshToken`).
- [ ] Tulis laporan hasil uji API & Keamanan di `docs/testing/01-api-and-security-test-report.md` dan verifikasi `npx tsc --noEmit`, `npm run lint`, & `npm test` (**0 error**).

---

## Sub-Sprint 2: Shofa Khafidin — *Pure Unit Logic, Customer UI & Accessibility Testing*

- **Branch Kerja:** `feat/tahap4-unit-ui-customer`
- **Fokus Rubrik Tahap 4:** Unit test aturan bisnis murni DR. MEOWW serta pengujian UI & aksesibilitas native React Native (WCAG 2.1 AA, TalkBack/VoiceOver, *font scaling*) pada alur pelanggan (`SCR-01`–`SCR-03`).

### Kepemilikan File Eksklusif
- `__tests__/unit/businessLogic.test.ts`
- `__tests__/unit/customerBooking.test.ts`
- `__tests__/ui/customerFlowAccessibility.test.tsx`
- `docs/testing/02-unit-ui-a11y-test-report.md`

### Checklist Langkah
- [ ] Uji `businessLogic.ts`: `isFridayBlocked` (termasuk tanggal Jumat vs non-Jumat pada string `YYYY-MM-DD` agar tahan pergeseran UTC), `isTempNormal` (batas `37.8` dan `39.2` inklusif vs `37.7`/`39.3`), `calculateDistanceKm` (Haversine cabang Sukun/Pakis), `calculateDeliveryFee` (Zona 1–4 + jarak `0`/`<= 0`), dan `normalizePhoneTo62` (`08...`, `628...`, karakter non-digit).
- [ ] Uji `customerBooking.ts`: `isValidBookingDate` (tolak `2026-02-30` / format salah), `normalizeCustomerPhone`, dan `isCustomerPhoneValid`.
- [ ] Uji UI & Aksesibilitas berbasis perilaku (tanpa *snapshot test* / assertion *style* visual) pada alur Customer (`SCR-01`–`SCR-03` & komponen `ChoiceGroup`, `BookingStep*`, `Tracking*`): verifikasi penolakan tanggal Jumat di UI, perubahan ongkir dari pilihan simulasi zona LBS, status `disabled`/`busy` anti-double-submit, serta keberadaan prop `accessibilityRole`, `accessibilityLabel`, `accessibilityState`, `accessibilityLiveRegion="polite"`, dan `allowFontScaling`.
- [ ] Tulis laporan bukti unit & aksesibilitas struktural non-visual (termasuk uji TalkBack/font `200%` dan verifikasi target sentuh `>= 44/48 dp` pada UI polosan) di `docs/testing/02-unit-ui-a11y-test-report.md` dan verifikasi `npx tsc --noEmit`, `npm run lint`, & `npm test` (**0 error**).

---

## Sub-Sprint 3: Rifadz Maulana Herianto Putra — *Hardware Hooks, Camera Modal & Profiling Report*

- **Branch Kerja:** `feat/tahap4-hardware-lifecycle-profiling`
- **Fokus Rubrik Tahap 4:** Pengujian integrasi hardware/sensor (`useLocation`, `useDeviceStability`, `telephonyService`, `CameraCaptureModal`) dan penyusunan **Profiling Report** (CPU, memori, baterai, FPS, *memory leak*, & anti-ANR).

### Kepemilikan File Eksklusif
- `__tests__/hooks/useLocation.test.ts`
- `__tests__/hooks/useDeviceStability.test.ts`
- `__tests__/services/telephonyService.test.ts`
- `__tests__/ui/cameraCaptureModal.test.tsx`
- `docs/testing/03-profiling-and-leak-report.md`

### Checklist Langkah
- [ ] Uji `useLocation.ts`: izin GPS ditolak → fallback `DEFAULT_FALLBACK_COORDS` (`isFallback: true`), koordinat GPS valid → `isFallback: false`, dan perubahan mode `simulationId` (`zona_1` s.d. `zona_4`) menghitung jarak & ongkir yang sesuai.
- [ ] Uji `useDeviceStability.ts`: interval `Accelerometer` `200 ms`, perubahan indikator stabil (`<= 0.1 G`), fallback saat sensor tidak tersedia, dan **verifikasi `.remove()` dipanggil** pada subscription sensor serta `AppState` saat unmount atau pindah ke `background`.
- [ ] Uji `telephonyService.ts` & `CameraCaptureModal.tsx` (`MOD-01`): cek `canOpenURL`, fallback error saat dialer/WA tidak tersedia, kunci tombol ambil foto saat tidak stabil, serta tombol `"Pilih Foto Simulasi"` mengirim `CAMERA_CONFIG.MOCK_PHOTO_DATA_URI`.
- [ ] Lakukan **profiling langsung di perangkat fisik & Android Emulator** (React Native DevTools / Android Studio Profiler) sebagai **Baseline Fungsional (Non-Visual)**: ukur CPU, penggunaan memori (*heap* sebelum/sesudah buka-tutup `MOD-01` 10x), baseline FPS saat scroll, dampak baterai, dan cek tidak adanya ANR saat kompresi/unggah foto, lalu tulis analisis lengkapnya di `docs/testing/03-profiling-and-leak-report.md`.
- [ ] Verifikasi `npx tsc --noEmit`, `npm run lint`, & `npm test` (**0 error**).

---

## Sub-Sprint 4: Farel Wahyu Firdaus — *Async/Offline Queue, Internal UI & Master Bug/Test Matrix*

- **Branch Kerja:** `feat/tahap4-async-offline-internal`
- **Fokus Rubrik Tahap 4:** Pengujian `offlineQueue`, `taskService` (`expo-file-system` & `AbortSignal`), `useAppLifecycle`, UI *role-adaptive* `SCR-05`/`SCR-06`, serta konsolidasi **Test Case Matrix & Bug/Fix Log**.

### Kepemilikan File Eksklusif
- `__tests__/unit/taskParsers.test.ts`
- `__tests__/services/offlineQueue.test.ts`
- `__tests__/services/taskService.test.ts`
- `__tests__/hooks/useAppLifecycle.test.ts`
- `__tests__/ui/internalRoleAdaptive.test.tsx`
- `docs/testing/04-test-matrix-and-bug-log.md`

### Checklist Langkah
- [ ] Uji `taskParsers.ts`: `parseTaskList`, `parseLatestTaskUpdateList`, `validateUpdatePayload` (wajib suhu untuk update `groomingStatus`), dan `decodeBase64DataUri` (valid PNG/JPEG vs input korup).
- [ ] Uji `offlineQueue.ts`: urutan FIFO, *queue lock* untuk `enqueue` paralel tanpa saling menimpa, idempotensi `queueId`, penolakan payload yang mengandung pola JWT, dan penghapusan item hanya setelah `sendItem` sukses.
- [ ] Uji `taskService.ts` & `useAppLifecycle.ts`: filter `branch_id` + penerusan `AbortSignal`, tunda-antre otomatis saat `updateTaskStatus` offline dengan `localPhotoUri`, `sendQueuedTaskUpdate` mengunggah foto lalu mengirim mutasi, dan transisi `AppState` `background → active` memicu `syncNow()` + `revalidate()` sekaligus melepas listener saat unmount.
- [ ] Uji `SCR-05` & `SCR-06` (`internalRoleAdaptive.test.tsx`): banner offline & jumlah antrean di `SCR-05`, isolasi tampilan `driver` vs `staff` di `SCR-06`, serta munculnya kotak peringatan klinis (`accessibilityRole="alert"`) untuk suhu di luar `37.8–39.2°C`.
- [ ] Susun **Matriks Test Case Lintas Perangkat/Jaringan & Log Bug/Perbaikan** (termasuk bug yang ditemukan & diperbaiki dari Tahap 3 ke Tahap 4 seperti `expo-file-system` dan SQL `GRANT`/`photo_signed_url`) di `docs/testing/04-test-matrix-and-bug-log.md`, lalu verifikasi `npx tsc --noEmit`, `npm run lint`, & `npm test` (**0 error**).

---

## Fase 3 — Integrasi, Uji Lengkap & Cross-Explain (Siap Jawab 5 Pertanyaan Rubrik Tahap 4)

1. **Merge & Cek Statis + Test:** Gabungkan keempat branch `feat/tahap4-*` ke `dev` menggunakan *merge commit* (`--no-ff`), lalu pastikan `npx tsc --noEmit`, `npm run lint`, dan `npm test` seluruhnya lulus **0 error**.
2. **Audit Laporan:** Pastikan keempat dokumen di `docs/testing/` sudah lengkap dan konsisten dengan hasil eksekusi test.
3. **Cross-Explain (Siap Jawab 5 Pertanyaan Tahap 4):** Pastikan **keempat anggota** mampu menjelaskan:
   - Daftar test case di berbagai perangkat dan kondisi jaringan (*online*, *timeout*, *airplane mode*).
   - Pembuktian hasil API, UI, *asynchronous*, *security*, dan *accessibility testing*.
   - Analisis hasil profiling CPU, memori, baterai, FPS, serta pencegahan *memory leak* & ANR.
   - Daftar bug yang ditemukan selama pengujian beserta perbaikan terverifikasi yang telah diterapkan.
