# DR. MEOWW Mobile

Aplikasi mobile operasional **DR. MEOWW** (*Cat Grooming, Daycare & Health Care Services*) di Kota Malang (**Cabang Sukun & Cabang Pakis**) berbasis **React Native + Expo SDK 58 (TypeScript, Expo Router)** dan **Supabase**.

- **Versi:** `1.0.0` (`com.abcds.mobiledrmeow`)
- **Jam Operasional:** `08.00 - 17.00 WIB` *(grooming & kurir libur setiap hari Jumat)*
- **Build APK Android (EAS `preview`):** [Download / Install APK](https://expo.dev/accounts/usernameku/projects/mobile-dr-meow/builds/8923ea03-ddd0-4e35-b35c-4fe5059cb544) *(buka dari HP Android → install, izinkan *Install unknown apps* jika diminta)*

---

## Fitur Utama

### Customer / Guest (Tanpa Login)
- **Beranda & Sambutan (`welcome`, `index`):** pengenalan layanan, pintasan navigasi, info cabang Sukun & Pakis, serta kartu **Booking Terakhir** yang tersimpan lokal di perangkat.
- **Katalog Layanan (`catalog`):** daftar paket grooming, rincian harga berdasarkan berat kucing, serta *bottom sheet* kontak cepat cabang (Telepon & WhatsApp).
- **Reservasi Grooming (`booking`):** validasi pemblokiran jadwal hari **Jumat**, input profil kucing & kontak pelanggan, pemilihan cabang & metode antar-jemput, serta kalkulasi jarak/ongkir otomatis berbasis **GPS/LBS** (dengan simulasi zona fallback saat izin lokasi ditolak).
- **Pelacakan Booking (`tracking`):** pencarian & pemantauan status grooming secara langsung menggunakan kode booking melalui RPC publik Supabase `get_booking_by_code`.

### Internal — Driver & Staf (Autentikasi Supabase + JWT)
- **Login Terproteksi (`login`):** validasi kredensial, pemeriksaan kecocokan **cabang**, penyimpanan sesi terenkripsi di `expo-secure-store`, serta *timeout recovery* (`10 detik`).
- **Daftar & Detail Tugas Role-Adaptive (`(internal)/index`, `/task/[id]`):**
  - **Driver:** melihat kontrol pengantaran/penjemputan, catatan serah terima, dan kontak pelanggan (tanpa kontrol skrining klinis staf).
  - **Staf:** melihat kontrol perawatan & skrining klinis suhu kucing dengan peringatan otomatis di luar rentang normal **`37.8 – 39.2 °C`**.
- **Kamera & Sensor Stabilitas (`MOD-01`):** pengambilan foto bukti langsung menggunakan `expo-camera` dengan indikator kestabilan akselerometer (`expo-sensors`) dan opsi foto simulasi.
- **Offline Queue & Auto-Sync:** saat koneksi terputus, perubahan status dan referensi foto lokal disimpan ke antrean offline lokal (tanpa menyimpan token/JWT) dan otomatis dikirim ulang secara FIFO saat koneksi pulih dan aplikasi aktif kembali.

---

## Daftar Layar (Expo Router)

| Grup | File Rute | Fungsi |
| :--- | :--- | :--- |
| Root | `src/app/_layout.tsx`, `src/app/index.tsx` | Layout utama & redirect awal |
| Customer | `src/app/(customer)/welcome.tsx` | Layar sambutan pertama kali |
| Customer | `src/app/(customer)/index.tsx` | Beranda & pintasan booking terakhir (`SCR-01`) |
| Customer | `src/app/(customer)/catalog.tsx` | Katalog paket, harga, & kontak cabang |
| Customer | `src/app/(customer)/booking.tsx` | Formulir reservasi & ongkir LBS (`SCR-02`) |
| Customer | `src/app/(customer)/tracking.tsx` | Pelacakan status booking (`SCR-03`) |
| Internal | `src/app/(internal)/login.tsx` | Login driver/staf & pilihan cabang (`SCR-04`) |
| Internal | `src/app/(internal)/index.tsx` | Daftar tugas cabang & status antrean offline (`SCR-05`) |
| Internal | `src/app/(internal)/task/[id].tsx` | Detail tugas role-adaptive & kamera `MOD-01` (`SCR-06`) |

---

## Tech Stack

| Kategori | Paket / Versi |
| :--- | :--- |
| Framework & Runtime | Expo `^58.0.0`, React Native `0.88.1`, React `19.3.0`, TypeScript `~6.0.3` |
| Navigasi & UI | `expo-router ~58.0.34`, `@expo/vector-icons`, `expo-linear-gradient`, `react-native-svg`, `react-native-reanimated` |
| Backend & Auth | `@supabase/supabase-js ^2.119.2` (PostgreSQL, RLS per cabang, private storage bucket `task-photos`) |
| Storage & Keamanan | `expo-secure-store ~58.0.3` (token/sesi), `@react-native-async-storage/async-storage 2.2.0` (data non-sensitif) |
| Hardware & Native | `expo-location`, `expo-camera`, `expo-sensors`, `expo-file-system`, `expo-notifications`, `expo-linking` |
| Testing & Lint | `jest ~30.5.2`, `jest-expo ~58.0.16`, `@testing-library/react-native ^14.1.1`, `eslint-config-expo ~58.0.4` |

---

## Keamanan & Arsitektur Data

- **Penyimpanan Token:** seluruh token autentikasi disimpan di **`expo-secure-store`** (Android Keystore / iOS Keychain) — tidak pernah disimpan di `AsyncStorage` maupun log console.
- **Data Lokal Non-Sensitif:** `AsyncStorage` hanya menyimpan kode booking terakhir (`@drmeoww/last_booking_code`) dan antrean mutasi offline (`offlineQueue`) yang telah disanitasi agar bebas JWT.
- **Isolasi Cabang Database:** skema migrasi [`supabase/migrations/0001_initial.sql`](./supabase/migrations/0001_initial.sql) menerapkan *Row-Level Security* (RLS) berbasis `branch_id` dan bucket privat `task-photos` dengan *signed URL*.
- **Proteksi Rute & Boundary:** arsitektur satu arah (`app` → `components` / `hooks` → `services` → `utils` / `constants` / `types`) dengan guard role/sesi pada rute internal.

---

## Setup Lokal

1. Salin `.env.example` menjadi `.env`, lalu isi kredensial proyek Supabase tim:
   ```bash
   cp .env.example .env
   ```
   Variabel yang dibutuhkan:
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
2. Pasang dependensi:
   ```bash
   npm install
   ```
3. *(Jika menggunakan project Supabase baru)* jalankan skema migrasi di [`supabase/migrations/0001_initial.sql`](./supabase/migrations/0001_initial.sql).
4. Jalankan server pengembangan (Expo Go):
   ```bash
   npx expo start --go
   ```
   *(Gunakan `npx expo start --go --tunnel` jika perangkat tidak satu jaringan lokal. Perlu diingat: project Supabase Free Tier dapat otomatis **pause** jika idle >7 hari; lakukan **Restore** di dashboard Supabase jika muncul `UnknownHostException`.)*

### Build APK Android via EAS
Profil `preview` di [`eas.json`](./eas.json) menghasilkan APK internal (`EAS_BUILD_DISABLE_MAVEN_CACHE=1`). Sebelum build di cloud EAS, pastikan `EXPO_PUBLIC_SUPABASE_URL` dan `EXPO_PUBLIC_SUPABASE_ANON_KEY` sudah terdaftar di environment `preview` pada dashboard Expo:
```bash
eas env:push --environment preview --path .env
eas build --platform android --profile preview
```

---

## Testing & Quality Gate

```bash
npx tsc --noEmit
npm run lint
npx jest --runInBand
```

Hasil verifikasi terakhir pada branch `main`:
- **`npx tsc --noEmit`:** 0 error
- **`npm run lint`:** 0 error
- **`npx jest --runInBand`:** **`16/16` test suites lulus**, **`113/113` tests lulus**, `0` snapshots

*(Gunakan flag `--runInBand` saat menjalankan Jest di lingkungan paralel terbatas untuk menghindari timeout 5 detik pada rendering test UI.)*

---

## Struktur Proyek

```text
mobile-dr-meow/
├── src/
│   ├── app/          # Rute Expo Router ((customer)/ & (internal)/)
│   ├── components/   # Komponen UI reusable (common/, customer/, internal/)
│   ├── hooks/        # Custom hooks (state, LBS, sensor, lifecycle, guard)
│   ├── services/     # API client, Supabase, auth, storage, offline queue, hardware
│   ├── contexts/     # AuthContext & state global sesi
│   ├── constants/    # Token tema, konfigurasi, aturan bisnis & opsi dropdown
│   ├── styles/       # StyleSheet terpusat
│   ├── types/        # Kontrak tipe & DTO TypeScript
│   └── utils/        # Fungsi murni (validasi, kalkulasi ongkir, parser)
├── __tests__/        # Unit, service, hook, security, & UI/a11y tests (16 suite)
├── supabase/         # Migrasi SQL & kebijakan RLS
├── docs/             # Arsitektur, spesifikasi, sprint, prototipe, & laporan uji
├── app.json          # Konfigurasi Expo & izin native Android/iOS
└── eas.json          # Konfigurasi profil EAS Build
```

---

## Dokumentasi, Spesifikasi & Laporan

- **Panduan Arsitektur & Standar:** [AGENTS.md](./AGENTS.md) · [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) · [docs/blueprint/README.md](./docs/blueprint/README.md)
- **Tahapan & Sprint:** [docs/tugas-besar.md](./docs/tugas-besar.md) · [docs/sprint/README.md](./docs/sprint/README.md)
- **Spesifikasi Sistem:** [01-problem-and-mvp-scope.md](./docs/specs/01-problem-and-mvp-scope.md) · [02-lean-srs-and-security.md](./docs/specs/02-lean-srs-and-security.md) · [03-api-and-hardware-contract.md](./docs/specs/03-api-and-hardware-contract.md)
- **Laporan Pengujian (Tahap 4):** [01-api-and-security-test-report.md](./docs/testing/01-api-and-security-test-report.md) · [02-unit-ui-a11y-test-report.md](./docs/testing/02-unit-ui-a11y-test-report.md) · [03-profiling-and-leak-report.md](./docs/testing/03-profiling-and-leak-report.md) · [04-test-matrix-and-bug-log.md](./docs/testing/04-test-matrix-and-bug-log.md)
- **Prototipe UI HTML:** [docs/prototype/dr-meow-prototype.html](./docs/prototype/dr-meow-prototype.html)
