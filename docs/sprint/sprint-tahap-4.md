# Sprint Tahap 4: Testing dan Profiling

- **Status:** Aktif (Siap Dikerjakan)
- **Sumber Peta General:** `../tugas-besar.md` (Tahap 4)
- **Prasyarat Wajib:** Baca `../../AGENTS.md`, `../ARCHITECTURE.md`, `../specs/02-lean-srs-and-security.md`, dan `../specs/03-api-and-hardware-contract.md` sebelum menulis test atau memperbaiki bug di `src/`.

---

## Aturan Pengujian pada UI Polosan (*Behavior-First / Non-Visual Testing*) — WAJIB DIPATUHI AGENT

> [!IMPORTANT]
> **Desain UI/UX visual masih ditunda (`docs/specs/02-lean-srs-and-security.md` §6) dan layar saat ini sengaja memakai UI polosan (*barebones*).** Oleh karena itu, seluruh pengujian, profiling, dan laporan di Tahap 4 **WAJIB** berfokus pada perilaku fungsional, aksesibilitas struktural, serta stabilitas teknis:
> 1. **Uji Perilaku & Semantik Aksesibilitas, Bukan Tampilan Visual:** Di `__tests__/ui/`, gunakan query berbasis peran & label (`getByRole`, `getByLabelText`, `getByText`, `accessibilityState`, `accessibilityLiveRegion`) serta verifikasi alur interaksi/state. **DILARANG** memakai *snapshot test* (`toMatchSnapshot()`) atau assertion `style`/hierarki layout dekoratif yang akan pecah saat UI/UX visual diterapkan nanti.
> 2. **Dilarang Mengubah/Menilai Estetika UI:** Jangan melakukan *UI styling/redesign* dan jangan mencatat tampilan polosan (*barebones*) sebagai bug pada `docs/testing/04-test-matrix-and-bug-log.md`.
> 3. **Scope Profiling & Aksesibilitas adalah Baseline Non-Visual:**
>    - **Profiling (`03-profiling-and-leak-report.md`):** Dicatat sebagai **Baseline Fungsional (Non-Visual)** dengan fokus utama pada *memory leak* listener (`Accelerometer`, `CameraView`, `AppState`), beban jaringan/async, unggah foto anti-ANR, dan baseline FPS/memori sebelum fase *UI polish*.
>    - **Aksesibilitas (`02-unit-ui-a11y-test-report.md`):** Menguji kontrak semantik & ergonomi struktur React Native (`accessibilityRole`, `accessibilityLabel`, `accessibilityState`, `accessibilityLiveRegion="polite"`, `allowFontScaling`, `minHeight >= 44/48 dp`, *non-color cues*, serta token kontras `theme.ts`).

---

## 1. Pemetaan Rubrik Tahap 4 ke Implementasi DR. MEOWW

| Checklist Tahap 4 (`tugas-besar.md`) | Pertanyaan Kunci yang Harus Terjawab | Implementasi Target & Bukti di `mobile-dr-meow` |
| :--- | :--- | :--- |
| **Test case dan hasil uji** | Test case apa yang digunakan pada berbagai perangkat dan kondisi jaringan? | Suite `__tests__/` (`unit`, `services`, `hooks`, `ui`, `security`) + matriks uji perangkat fisik/emulator & kondisi jaringan (*online*, *timeout 10 dtk*, *airplane mode*) di `docs/testing/04-test-matrix-and-bug-log.md`. |
| **API/UI/async testing** | Bagaimana hasil API, UI, asynchronous, dan accessibility testing dibuktikan? | `__tests__/services/apiClient.test.ts`, `authService.test.ts`, `offlineQueue.test.ts`, `taskService.test.ts`, `__tests__/ui/*`, serta laporan bukti eksekusi di `docs/testing/01-api-and-security-test-report.md` & `02-unit-ui-a11y-test-report.md`. |
| **Validasi keamanan dan aksesibilitas** | Bagaimana validasi keamanan & aksesibilitas RN (TalkBack/VoiceOver, WCAG 2.1 AA) dibuktikan? | `__tests__/security/secureStorageAndRls.test.ts` (`SecureStore` tanpa fallback `AsyncStorage`, nol JWT di `offlineQueue`, verifikasi `branch_id` & `is_active`) + uji aksesibilitas struktural non-visual (`accessibilityRole`/`Label`/`State`/`LiveRegion`, `allowFontScaling`, `minHeight >= 44/48 dp`, *non-color cues*) di `__tests__/ui/*`. |
| **Profiling report** | Bagaimana hasil profiling CPU, memori, baterai, dan frame rate (FPS) dianalisis? Apa penyebab jank, memory leak, atau ANR? | Pengukuran **Baseline Fungsional (Non-Visual)** di React Native DevTools / Android Studio Profiler (CPU, Heap/Memori, FPS, baterai) pada transisi `AppState`, buka-tutup `MOD-01` (`Accelerometer` & `CameraView`), dan unggah foto `expo-file-system` di `docs/testing/03-profiling-and-leak-report.md`. |
| **Bug/perbaikan tercatat** | Bug, jank, freezing, memory leak, atau ANR apa yang ditemukan dan perbaikan apa yang dilakukan? | Log temuan bug terstruktur (ID, gejala, *root cause*, lokasi file, perbaikan terverifikasi, status regresi) di `docs/testing/04-test-matrix-and-bug-log.md`. |

---

## 2. Peta Folder Pengujian (`__tests__/`) & Laporan (`docs/testing/`)

Struktur pengujian otomatis dan laporan bukti Tahap 4 diatur agar setiap anggota memiliki kepemilikan file eksklusif (*zero merge conflict*):

```text
mobile-dr-meow/
├── jest.config.js                      # Preset jest-expo + alias @/*
├── jest.setup.ts                       # Mock baseline AsyncStorage & SecureStore
├── __tests__/
│   ├── smoke.test.tsx                  # Smoke test Fase 0 (unit + RNTL)
│   ├── unit/
│   │   ├── businessLogic.test.ts       # isFridayBlocked (UTC), suhu, Haversine, tarif LBS, 62...
│   │   ├── customerBooking.test.ts     # Validasi tanggal & normalisasi nomor telepon
│   │   └── taskParsers.test.ts         # Parser DTO tugas, task_updates, & decodeBase64DataUri
│   ├── services/
│   │   ├── apiClient.test.ts           # Timeout AbortController, retry 2x GET, HTTP 400-5xx, 401
│   │   ├── authService.test.ts         # Login JWT, guard cabang/is_active, cold start
│   │   ├── offlineQueue.test.ts        # Mutex FIFO, idempotensi queueId, blokir JWT
│   │   ├── taskService.test.ts         # RLS branch filter, expo-file-system, auto-queue offline
│   │   └── telephonyService.test.ts    # canOpenURL & fallback error tel:/wa.me
│   ├── hooks/
│   │   ├── useLocation.test.ts         # Izin GPS, fallback Malang, & titik simulasi zona
│   │   ├── useDeviceStability.test.ts  # Interval 200 ms & cleanup listener saat unmount/background
│   │   └── useAppLifecycle.test.ts     # Transisi AppState active -> auto-flush & revalidate
│   ├── ui/
│   │   ├── customerFlowAccessibility.test.tsx  # SCR-01..03, props aksesibilitas, font scaling
│   │   ├── cameraCaptureModal.test.tsx         # MOD-01 stability gate, mock PNG, background pause
│   │   └── internalRoleAdaptive.test.tsx       # SCR-05..06 driver vs staff, warning suhu, offline
│   └── security/
│       └── secureStorageAndRls.test.ts # Validasi SecureStore tanpa fallback & isolasi token
└── docs/testing/
    ├── 01-api-and-security-test-report.md
    ├── 02-unit-ui-a11y-test-report.md
    ├── 03-profiling-and-leak-report.md
    └── 04-test-matrix-and-bug-log.md
```

---

## 3. High-Level Milestones (Langkah Eksekusi Tahap 4)

### Langkah 1 — Fondasi Test Runner (`Fase 0` di `dev`)
- [ ] Instal `jest-expo`, `jest`, `@types/jest`, dan `@testing-library/react-native` menggunakan `npx expo install ... --dev`.
- [ ] Siapkan `jest.config.js`, `jest.setup.ts`, skrip `npm test` di `package.json`, serta verifikasi `__tests__/smoke.test.tsx`, `npx tsc --noEmit`, dan `npm run lint` lulus **0 error**.

### Langkah 2 — Unit, API, Async/Offline, & Security Automated Testing
- [ ] Tulis unit test fungsi murni di `__tests__/unit/` (`businessLogic`, `customerBooking`, `taskParsers`) termasuk kasus batas (*edge cases*) hari Jumat lintas zona waktu, radius zona ongkir, dan suhu klinis `37.8–39.2°C`.
- [ ] Tulis test integrasi service & async di `__tests__/services/` dan `__tests__/security/` untuk memverifikasi timeout `AbortController`, retry idempoten khusus `GET`, mutex `offlineQueue`, penghapusan sesi pada `401`, dan larangan fallback `AsyncStorage` di `secureStorage.ts`.

### Langkah 3 — Hardware Hooks, UI Role-Adaptive, & Accessibility Testing
- [ ] Tulis test hooks di `__tests__/hooks/` (`useLocation`, `useDeviceStability`, `useAppLifecycle`) untuk memastikan seluruh *subscription* dilepas saat unmount maupun `AppState` pindah ke `background`.
- [ ] Tulis test UI & aksesibilitas berbasis perilaku (tanpa *snapshot test* / assertion *style* visual) di `__tests__/ui/` untuk memverifikasi alur Customer (`SCR-01`–`SCR-03`), modal kamera (`MOD-01`), dan alur internal *role-adaptive* `driver` vs `staff` (`SCR-05`–`SCR-06`), termasuk `accessibilityRole`, `accessibilityLabel`, `accessibilityState`, `accessibilityLiveRegion`, dan `allowFontScaling`.

### Langkah 4 — Device & Network Profiling *Baseline Non-Visual* (CPU, Memori, Baterai, FPS, Leak, ANR)
- [ ] Jalankan profiling di perangkat fisik & emulator pada 4 skenario beban: (1) Scroll katalog & daftar tugas (`SCR-01`/`SCR-05`), (2) Buka-tutup `MOD-01` berulang `10x` untuk cek *memory leak* `Accelerometer`/`CameraView`, (3) Perpindahan `AppState` ke Maps/WA dan kembali ke `SCR-05`, serta (4) Unggah foto kamera + *flush* antrean offline.
- [ ] Dokumentasikan metrik terukur sebagai **Baseline Fungsional (Non-Visual)** (CPU, memori heap, FPS, estimasi dampak baterai, dan waktu respons main thread/anti-ANR) pada `docs/testing/03-profiling-and-leak-report.md`.

### Langkah 5 — Pencatatan Bug, Perbaikan Terverifikasi, & Quality Gate
- [ ] Catat seluruh temuan bug atau anomali performa beserta langkah perbaikannya di `docs/testing/04-test-matrix-and-bug-log.md`.
- [ ] Gabungkan keempat branch `feat/tahap4-*` ke `dev` menggunakan `--no-ff`, lalu verifikasi `npx tsc --noEmit`, `npm run lint`, dan `npm test` seluruhnya lulus **0 error**.

---

## 4. Checklist Sebelum Commit Tahap 4

- [ ] `npx tsc --noEmit` lulus (**0 error**).
- [ ] `npm run lint` (`expo lint`) lulus (**0 error**).
- [ ] `npm test` seluruh test suite lulus (**0 failed**, tanpa test yang di-skip untuk mengakali kegagalan).
- [ ] Seluruh laporan pengujian & profiling di `docs/testing/` terisi dengan data dan log hasil uji nyata.
- [ ] File `.env` tidak ikut ter-commit dan histori *merge commit* keempat anggota tercatat rapi di Git.
