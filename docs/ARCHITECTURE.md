# Arsitektur Proyek — DR. MEOWW Mobile

Dokumen ini mendefinisikan **struktur arsitektur, batas layer, dan standar kode atomik** agar basis kode tetap **konsisten**, **scalable**, **mudah dipahami**, dan **mudah dilacak saat ada bug**.

> **Pemisahan Tanggung Jawab Dokumen (SoC):**
> - Daftar layar, *user flow*, kebutuhan fungsional, dan aturan aksesibilitas/keamanan dikelola tunggal di `docs/specs/02-lean-srs-and-security.md`.
> - Kontrak endpoint API, DTO, dan integrasi hardware dikelola di `docs/specs/03-api-and-hardware-contract.md` dan `src/types/dto.ts`.
> - Template kode *contextless* per folder `src/` dikelola di `docs/blueprint/README.md`.
> - Pembagian tugas tim per tahapan dikelola di `docs/sprint/README.md`.

---

## 1. Enam Prinsip Inti

1. **Separation of Concerns (SoC) & Dependency Inversion Boundary — *Satu Folder, Satu Peran***
   Setiap lapisan punya tugas spesifik dan alur dependensi **satu arah** dari atas ke bawah:

   ```text
   src/app/ (Screens & Expo Router Guards)
       │
       ├──► src/components/ (UI Components & Reusable Modals)
       │
       ├──► src/hooks/ & src/contexts/ (State, Hardware, Lifecycle & Flow)
       │        │
       │        └──► src/services/ (REST API, Supabase, SecureStore, AsyncStorage, Notifications, Telephony)
       │
       └──► src/utils/ + src/types/ + src/constants/ + src/styles/
   ```

   **Aturan Keras:**
   - File di `src/app/` dan `src/components/` **dilarang** memanggil `fetch()`, `AsyncStorage`, `expo-secure-store`, `expo-location`, `expo-camera`, `expo-sensors`, `expo-notifications`, atau `supabase` secara langsung. Seluruh SDK eksternal diisolasi di belakang wrapper/adapter pada `src/services/` dan `src/hooks/` agar mudah di-*mock* saat unit testing maupun fallback emulator.
   - File di `src/utils/` adalah **fungsi murni** (tanpa React hook, tanpa I/O, tanpa side effect).
   - File di `src/services/` **tidak** bergantung pada UI atau React Context.

2. **Single Responsibility Principle (SRP) — *1 File = 1 Tugas Jelas***
   - Jika halaman di `src/app/` mulai panjang karena logika kalkulasi, formatting, atau section UI yang gemuk, pecah:
     - Logika murni → `src/utils/`
     - State/side-effect/hardware → `src/hooks/`
     - Potongan UI → `src/components/<fitur>/`

3. **Explicit Contracts via `src/types/` — *Kontrak Data Terpusat***
   - Seluruh model data domain & DTO didefinisikan di `src/types/` dan diekspor ulang dari `src/types/index.ts`.
   - Dilarang memakai `any`; biarkan TypeScript strict menangkap ketidakcocokan data sejak *compile time*.

4. **Fail Fast & Security-Safe Error Logging — *Jangan Telan Error, Jangan Bocorkan Rahasia***
   - Dilarang menulis `catch {}` atau `.catch(() => undefined)` kosong pada operasi I/O (API, storage, secure store, GPS, kamera, notifikasi).
   - Setiap `catch` wajib mencatat sumber modulnya dengan format konsisten:
     ```ts
     console.error("[namaModul.namaFungsi]", errorMessage);
     // atau console.warn("[namaModul.namaFungsi]", message) untuk error non-fatal
     ```
   - **Keamanan Log:** Dilarang mencetak `access_token`, `refresh_token`, kata sandi, PIN, atau header `Authorization` ke `console.*` maupun pesan error UI.

5. **KISS & Principle of Least Astonishment (POLA)**
   - Pilih solusi paling sederhana, gunakan *early return* daripada `if/else` bersarang dalam.
   - Penamaan file harus jujur dan konsisten:
     - `use...ts` → wajib di `src/hooks/`
     - `...Service.ts` (atau `apiClient.ts`, `secureStorage.ts`, `offlineQueue.ts`) → wajib di `src/services/`
     - `...Context.tsx` → wajib di `src/contexts/`
     - Pure helper → wajib di `src/utils/`
     - Tipe data domain & DTO → wajib di `src/types/`

6. **Resource Hygiene & Non-Blocking Async — *Anti Memory Leak & Anti ANR***
   - Seluruh *subscription* dan *listener* (`AppState`, sensor perangkat, GPS, notifikasi, dan `onAuthStateChange`) **wajib** dibersihkan pada fungsi *cleanup* `useEffect` serta dijeda/dihentikan ketika aplikasi masuk ke `background`.
   - Seluruh request jaringan wajib memakai `AbortController` (`API_CONFIG.TIMEOUT_MS`) dan dibatalkan jika komponen di-*unmount*; operasi I/O serta kompresi foto wajib berjalan asinkron di luar render loop agar bebas *jank* dan ANR.

---

## 2. Peta Folder `src/`

| Folder | Tanggung Jawab | Contoh Isi |
| :--- | :--- | :--- |
| `src/app/` | File-based routing (Expo Router), komposisi layar, & navigation guard. | `_layout.tsx`, `index.tsx`, `(customer)/`, `(internal)/` |
| `src/components/` | Komponen UI presentasional & modal reusable (`common/`, `customer/`, `internal/`). | `AppButton.tsx`, `AppTextInput.tsx`, `CameraCaptureModal.tsx` |
| `src/hooks/` | Custom hooks untuk hardware, lifecycle, guard, dan state/effects. | `useLocation.ts`, `useDeviceStability.ts`, `useAppLifecycle.ts`, `useRouteGuard.ts` |
| `src/contexts/` | Global state aplikasi (sesi auth terverifikasi & cabang aktif). | `AuthContext.tsx`, `BranchContext.tsx` |
| `src/services/` | Komunikasi eksternal: REST API, Auth, `SecureStore`, `AsyncStorage`, `offlineQueue`, notifikasi, & telephony. | `apiClient.ts`, `authService.ts`, `secureStorage.ts`, `storageService.ts`, `offlineQueue.ts` |
| `src/utils/` | Fungsi pembantu murni yang mudah diuji unit test. | `businessLogic.ts` |
| `src/types/` | Definisi interface & DTO TypeScript bersama. | `dto.ts`, `index.ts` |
| `src/constants/` | Design token tunggal, aturan bisnis, & konfigurasi kunci/API. | `theme.ts`, `businessRules.ts`, `config.ts` |
| `src/styles/` | StyleSheet modular per area fitur berbasis token `src/constants/theme.ts`. | `commonStyles.ts`, `customerStyles.ts`, `internalStyles.ts` |

*(Daftar layar aktif dan pemetaan rute dikelola tunggal di `docs/specs/02-lean-srs-and-security.md` dan `docs/sprint/`.)*

---

## 3. Panduan Cepat Tim

### "Mau Nambah / Ubah Sesuatu → Buka Mana?"
| Kebutuhan | Lokasi Target |
| :--- | :--- |
| Tambah layar atau ubah rute navigasi | `src/app/` |
| Tambah/ubah tombol, input, kartu, atau modal kamera | `src/components/` |
| Ubah warna, tipografi, ukuran sentuh, atau jarak | `src/constants/theme.ts` dan `src/styles/` |
| Ubah tarif, koordinat cabang, batas suhu, atau URL/timeout API | `src/constants/businessRules.ts` dan `src/constants/config.ts` |
| Tambah field DTO booking/task atau tipe error | `src/types/dto.ts` (ekspor lewat `src/types/index.ts`) |
| Ubah logika kalkulasi murni atau validasi bisnis | `src/utils/businessLogic.ts` |
| Integrasi endpoint API, `SecureStore`, `offlineQueue`, notifikasi, atau `Linking` | `src/services/` (bungkus lewat `src/hooks/` atau `src/contexts/` bila dipakai UI) |

### "Ada Bug → Lacak di Mana?"
| Gejala Bug | Lapisan yang Dicek Pertama |
| :--- | :--- |
| Tampilan berantakan, target sentuh kurang besar, label screen reader hilang | `src/components/` → `src/styles/` → `src/app/` |
| Login gagal, sesi hilang saat *cold start*, atau cabang tertukar | `src/services/secureStorage.ts` → `src/services/authService.ts` → `src/contexts/` |
| Request API hang/ANR, timeout tidak jalan, atau error HTTP tidak terbaca | `src/services/apiClient.ts` → `src/services/*Service.ts` |
| Mutasi offline hilang atau tidak ter-flush saat online | `src/services/offlineQueue.ts` → `src/services/storageService.ts` → `src/hooks/useAppLifecycle.ts` |
| Kalkulasi jarak/ongkir, jadwal libur, atau validasi suhu klinis keliru | `src/utils/businessLogic.ts` → `src/hooks/useLocation.ts` → `src/constants/businessRules.ts` |
| Kamera/sensor masih aktif di background (*memory leak* / boros baterai) | `src/hooks/useDeviceStability.ts` → `src/hooks/useAppLifecycle.ts` → `src/components/common/CameraCaptureModal.tsx` |
| Error TypeScript / prop tidak cocok saat compile | `src/types/dto.ts` |

---

## 4. Standar Kode Level Atomik

1. **Larangan *Hardcoded Config & Magic Numbers***
   - Kunci `AsyncStorage` / `SecureStore`, parameter timeout/retry (`API_CONFIG`), koordinat cabang, ambang suhu klinis (`CLINICAL_TEMP_RANGE`), dan skema tarif **wajib** diambil dari `src/constants/config.ts` & `src/constants/businessRules.ts`.
2. **DRY, Immutability State & Batas Ukuran File**
   - **Dilarang duplikasi rumus bisnis**; seluruh kalkulasi & validasi murni wajib mengimpor dari `src/utils/businessLogic.ts`.
   - **Dilarang memutasi state React secara langsung** (`array.push`, mutasi properti objek state); selalu buat salinan baru (*immutable update*).
   - Apabila satu file layar di `src/app/` melampaui **~200 baris**, wajib dipecah ke komponen fitur (`src/components/<fitur>/`) atau hook (`src/hooks/`).
3. **Idempotency & Anti-Double-Submit**
   - Mekanisme *bounded retry* (`API_CONFIG.MAX_GET_RETRIES`) pada `apiClient.ts` **hanya** boleh dijalankan untuk request `GET` (*idempotent*); operasi mutasi (`POST`, `PATCH`) dilarang *blind-retry* otomatis tanpa kunci idempotensi.
   - Setiap tombol submit aksi wajib mengaktifkan `disabled` + status *loading* secara responsif selama proses asinkron berjalan.
4. **Standar Styling Modular & Aksesibilitas React Native**
   - Selalu gunakan token dari `src/constants/theme.ts` (standar kontras WCAG 2.1 AA) dan pisahkan style per fitur di `src/styles/` (jangan menumpuk seluruh style dalam satu file raksasa).
   - Setiap elemen interaktif wajib memakai prop native RN (`accessibilityLabel`, `accessibilityRole`, `accessibilityState`) dan ukuran sentuh minimum `TOUCH_TARGET.MIN_SIZE`. Dilarang memakai atribut Web/HTML/CSS.
5. **Standar JSDoc Wajib**
   - Setiap file `.ts` dan `.tsx` di dalam `src/` **wajib** memiliki header JSDoc `@file` + `@layer` di baris teratas serta JSDoc pada setiap simbol yang di-`export`.
6. **Defensive Programming & Sanitasi Penyimpanan**
   - Baca/tulis `AsyncStorage` (data non-sensitif) wajib melewati `src/services/storageService.ts` dengan fungsi `sanitize()`.
   - Baca/tulis token & konteks sesi sensitif wajib melewati `src/services/secureStorage.ts` (`expo-secure-store`) tanpa fallback ke `AsyncStorage`.
7. **Verifikasi Wajib Sebelum Selesai**
   - Kedua pemeriksaan harus lolos dengan **0 error**: `npx tsc --noEmit` dan `npm run lint` (`expo lint`).

---

## 5. Checklist Sebelum Commit

- [ ] `npx tsc --noEmit` lulus (0 error).
- [ ] `npm run lint` (`expo lint`) lulus (0 error).
- [ ] Tidak ada `fetch()`, `AsyncStorage`, `expo-secure-store`, `expo-location`, `expo-camera`, `expo-sensors`, `expo-notifications`, atau `supabase` langsung di `src/app/` maupun `src/components/`.
- [ ] Seluruh *listener/subscription* (`AppState`, sensor, lokasi, notifikasi) dan `AbortController` dibersihkan pada *cleanup* `useEffect`.
- [ ] Tidak ada duplikasi rumus bisnis di luar `src/utils/` dan tidak ada mutasi langsung state React.
- [ ] Token sesi & `branchId` hanya disimpan di `expo-secure-store` (tanpa fallback `AsyncStorage` dan tanpa tercetak di `console.*`).
- [ ] Tidak ada nilai konfigurasi / *magic number* yang di-*hardcode* di luar `src/constants/`.
- [ ] Semua tipe data baru diletakkan di `src/types/` (tanpa `any`).
- [ ] Tidak ada `catch` kosong tanpa log `[NamaModul.namaFungsi]`.
- [ ] Setiap file baru/diubah di `src/` memiliki JSDoc `@file` + `@layer` serta JSDoc pada simbol yang diekspor.
- [ ] Tidak mengubah/memindahkan nama file rute di `src/app/` secara sembarangan (Expo Router bergantung pada nama file).
- [ ] File `.env` tidak ikut ter-commit ke Git.
