# 02 — Lean SRS, Aksesibilitas React Native & Keamanan (`DR. MEOWW Mobile`)

> **Status:** Spesifikasi Kebutuhan Perangkat Lunak (SRS) — DR. MEOWW Mobile (React Native + Expo SDK 54 & Supabase, Tim 4 Anggota).

---

## 1. Screen Inventory (8 Layar + 1 Modal) & Alur Navigasi

### 1.1 Daftar Layar & Pola Interaksi UX

| ID Layar | Nama Layar | Aktor | Tujuan Utama | Pola Interaksi & Batasan UX |
| :--- | :--- | :--- | :--- | :--- |
| `SCR-00` | **Welcome Hero** (`/(customer)/welcome`) | Customer (Guest) | Penyambutan pertama dengan gradasi Sky Blue atmosferik, maskot kucing-awan SVG, info jam operasional Malang, & pintasan Portal Internal. | Ditampilkan pertama kali (penanda non-sensitif di `AsyncStorage` via `welcomeService.ts`); tersembunyi dari tab bar. |
| `SCR-01` | **Beranda Hub** (`/(customer)/index`) | Customer (Guest) | Strip *micro-widget*, kartu pass booking aktif bergaya *frosted glass*, grid bento *radial ring* slot harian + tombol sheet **Cek Ongkir LBS** & **Hubungi Cabang**, daftar cabang Malang, & pintasan Portal Staf. | Tab 1 pada **Floating Pill Bottom Dock** (`Beranda`); pintasan lacak booking terakhir dari `AsyncStorage`. |
| `SCR-01B` | **Paket & Tarif** (`/(customer)/catalog`) | Customer (Guest) | Eksplorasi 3 paket grooming (`Komplit`, `Hair & Skin`, `Sensitive`), strip 3 metrik, kartu pilihan bobot (`XS`–`XL`), daftar perlakuan, skema zona ongkir LBS, & sticky pill CTA. | Tab 2 (`Paket`); meneruskan `packageId` & `weightCategory` ke `SCR-02`. |
| `SCR-02` | **Form Reservasi & Kalkulator LBS** (`/(customer)/booking`) | Customer (Guest) | *Step 1:* cabang, 2x2 metode layanan, *date strip* 7 hari (Jumat diblokir), & *vertical time-slot wheel picker*. *Step 2:* profil kucing, *PrecisionDial* bobot (`0.5–9.0 kg`), & kalkulator ongkir LBS. *Step 3:* kontak WA, ringkasan biaya, & submit. | Tab 3 (`Pesan`); **3-Step Progressive Stepper** dalam 1 layar dengan anti-double-submit. |
| `SCR-03` | **Tracking Status & Bukti Layanan** (`/(customer)/tracking`) | Customer (Guest) | Pencarian `booking_code`, strip status atas, **timeline 4 orb berpendar biru**, trek kurir 5 titik, readout suhu/cabang 2 kolom, foto bukti (*signed URL*), & kontak 1-tap. | Tab 4 (`Lacak`); konfirmasi pasca-booking + live tracking. |
| `SCR-04` | **Login Portal Internal** (`/(internal)/login`) | Driver / Staf Klinik | Pilih cabang (`sukun` / `pakis`) via *SegmentedControl*, login Supabase Auth JWT + `profiles`, opsi *Ingat Sesi Saya*, simpan sesi di `expo-secure-store`. | Single-focus Auth Form murni JWT/RBAC (tanpa login demo client-side). |
| `SCR-05` | **Daftar Tugas & Antrean Cabang** (`/(internal)/index`) | Driver / Staf Klinik | Daftar tugas/antrean aktif sesuai `branchId` & `role`, filter chip status (`Semua`, `Menunggu`, `Proses`, `Siap`), banner offline/antrean (*retry*), tombol cepat telp/WA, & Logout bersih. | Master List terfilter RLS + aksi sinkronisasi offline. |
| `SCR-06` | **Detail Tugas, Skrining Klinis & Serah-Terima** (`/(internal)/task/[id]`) | Driver / Staf Klinik | **Role-adaptive:** *Staf* mencatat temperamen & suhu via *PrecisionDial* (`36.0–41.5°C`, peringatan di luar `37.8–39.2°C`); *Driver* melihat kontak/lokasi/progres kurir. Foto bukti via `MOD-01`. | Mempertahankan batas RBAC server dan antrean offline. |
| `MOD-01` | **Camera & Sensor Capture Modal** | Driver / Staf Klinik | *Dark viewfinder* kamera bukti dengan indikator kestabilan perangkat (`expo-camera` + `expo-sensors`, fallback *mock picker* di emulator). | *Full-screen modal* yang dipanggil dari `SCR-06`. |

### 1.2 Alur Navigasi (User Flow)
- **Alur Customer (Guest):** `SCR-00 (Welcome Hero, kunjungan pertama)` → **Floating Pill Tabs:** `SCR-01 (Beranda)` ⇄ `SCR-01B (Paket)` ⇄ `SCR-02 (3-Step Booking)` → *submit* → `SCR-03 (Konfirmasi + Live Tracking)`.
- **Alur Internal (Driver / Staf Klinik):** `SCR-00` / `SCR-01` → `SCR-04 (Login JWT + Cabang)` → `SCR-05 (Master List Tugas)` → `SCR-06 (Role-Adaptive Detail)` ⇄ `MOD-01 (Full-Screen Camera Modal)`.

---

## 2. Functional Requirements (FR)

| ID | Kebutuhan Fungsional | Layar Terkait |
| :--- | :--- | :--- |
| `FR-01` | Menampilkan katalog 3 paket (*Komplit*, *Hair & Skin*, *Sensitive Skin*), tarif bobot (`XS`–`XL`), serta informasi alamat & status operasional 2 cabang Malang. | `SCR-01` |
| `FR-02` | Memvalidasi formulir reservasi *guest*, menolak pemilihan hari Jumat (`day === 5`) untuk layanan grooming/kurir, dan menghitung total estimasi biaya secara otomatis. | `SCR-02` |
| `FR-03` | Mengambil koordinat GPS pengguna (`expo-location`) atau fallback Pusat Kota Malang (`-7.9784, 112.6318`) untuk menghitung jarak ke cabang terpilih dan tarif radius LBS. | `SCR-02` |
| `FR-04` | Menyimpan reservasi melalui REST API, menerbitkan `booking_code` acak berkekuatan tinggi, dan memicu notifikasi lokal konfirmasi booking (`expo-notifications`). | `SCR-02` |
| `FR-05` | Memungkinkan pelanggan mencari dan memantau status progres 4 tahap serta melihat catatan skrining dan foto bukti (*signed URL*) berdasarkan `booking_code`. | `SCR-03` |
| `FR-06` | Memicu notifikasi perubahan status layanan serta menyegarkan data tracking otomatis saat aplikasi kembali ke status `active` (`AppState`). | `SCR-03` |
| `FR-07` | Menyediakan tombol panggilan telepon (`tel:`) dan WhatsApp (`https://wa.me/...`) via `Linking` antara Customer dan cabang/kurir maupun Driver ke pelanggan. | `SCR-01`, `SCR-03`, `SCR-05` |
| `FR-08` | Mengautentikasi Driver/Staf via Supabase Auth JWT dan memverifikasi `is_active`, `role`, serta kecocokan `branch_id` pada tabel `profiles`. | `SCR-04` |
| `FR-09` | Menampilkan daftar tugas/antrean yang tersaring ketat berdasarkan `branchId` dan `role` staf/kurir, lengkap dengan indikator koneksi & status sinkronisasi. | `SCR-05` |
| `FR-10` | Mencatat skrining tanda vital kucing di `SCR-06` dengan peringatan klinis wajib jika suhu berada di luar rentang normal `37,8°C – 39,2°C`. | `SCR-06` |
| `FR-11` | Mengambil foto bukti serah-terima/kondisi kucing memakai `expo-camera` dengan verifikasi kestabilan perangkat dari `expo-sensors` (atau *mock picker* di emulator). | `SCR-06`, `MOD-01` |
| `FR-12` | Memperbarui status tugas/antrean dengan dukungan penyimpanan antrean sementara (*offline queue*) dan mekanisme *retry* saat koneksi pulih, serta mendukung *logout* bersih. | `SCR-05`, `SCR-06` |

---

## 3. Non-Functional Requirements (NFR)

### 3.1 Performa & Anti-ANR
- **`NFR-01` (Eksekusi Asinkron Non-Blocking):** Seluruh operasi I/O (HTTP request, pembacaan GPS, kompresi/unggah foto, baca/tulis `expo-secure-store`) wajib berjalan secara asinkron (`async/await`) di luar *render loop* agar *UI thread* tetap responsif (bebas jank/ANR).
- **`NFR-02` (Respons Umpan Balik):** Setiap interaksi tombol aksi utama wajib memberikan umpan balik visual (*loading state* / *disabled state*) dalam `<= 300 ms` untuk mencegah *double submit*.
- **`NFR-03` (Pencegahan Memory Leak):** Seluruh *listener* (`AppState`, sensor `Accelerometer`, subscription lokasi/notifikasi) dan timer `AbortController` wajib dibersihkan pada *cleanup* `useEffect` dan dijeda saat aplikasi masuk ke `background`.

### 3.2 Toleransi Jaringan & Offline Handling
- **`NFR-04` (Timeout & Bounded Retry):** Setiap permintaan API wajib memiliki batas waktu (*timeout*) `10 detik` melalui `AbortController`, dengan maksimal `2x` *retry* terkendali khusus untuk operasi *idempotent* (`GET`).
- **`NFR-05` (Offline Queue & Error Clarity):** Jika jaringan terputus saat Driver/Staf mengubah status di `SCR-06`, payload perubahan disimpan sementara secara aman di perangkat dan disinkronkan saat koneksi kembali; pesan error wajib informatif tanpa istilah teknis mentah.

### 3.3 Adaptasi Layout React Native
- **`NFR-06` (Safe Area & Keyboard):** Setiap layar wajib membungkus konten dengan `SafeAreaView` / `useSafeAreaInsets`, memakai `ScrollView` atau `FlatList` agar konten tidak terpotong di layar kecil, serta `KeyboardAvoidingView` pada layar form (`SCR-02`, `SCR-04`, `SCR-06`).
- **`NFR-07` (Responsif Lebar & Orientasi):** Tata letak menggunakan `Flexbox` fleksibel dan `useWindowDimensions` agar tetap proporsional pada rentang lebar layar ponsel (`360–430 dp`) maupun perubahan orientasi (`portrait` / `landscape`).
- **`NFR-08` (Skalabilitas Font OS):** Komponen teks wajib mendukung `allowFontScaling` hingga pembesaran sistem `200%`; wadah tombol dan kartu menggunakan `minHeight` (bukan `height` kaku) serta *text wrapping* agar label tidak terpotong.

---

## 4. Accessibility Checklist Asli React Native (WCAG 2.1 AA)

### 4.1 Palet Warna Tunggal & Kontras Terverifikasi (Sky Blue + Obsidian CTA + Soft Surface)
Aplikasi menggunakan **satu palet tunggal** (dikelola di `src/constants/theme.ts`) dengan rasio kontras minimum `4,5:1` untuk teks normal dan `3:1` untuk teks besar/border interaktif:

| Token Peran | Warna Teks / Foreground | Warna Latar / Background | Rasio Kontras | Status WCAG 2.1 AA |
| :--- | :--- | :--- | :--- | :--- |
| **Primary Button / Brand** | `#FFFFFF` | `#236C98` (Sky Blue Primary) | **5,65 : 1** | Lolos (`>= 4,5:1`) |
| **Primary CTA Dark** | `#FFFFFF` | `#111827` (Obsidian CTA) | **17,74 : 1** | Lolos (`>= 4,5:1`) |
| **Primary Text on Light** | `#236C98` | `#FFFFFF` | **5,65 : 1** | Lolos (`>= 4,5:1`) |
| **Teks Utama** | `#0F172A` | `#FFFFFF` | **17,85 : 1** | Lolos (`>= 4,5:1`) |
| **Teks Sekunder** | `#475569` | `#FFFFFF` | **7,58 : 1** | Lolos (`>= 4,5:1`) |
| **Status Normal / Sukses** | `#166534` | `#ECFDF3` | **6,89 : 1** | Lolos (`>= 4,5:1`) |
| **Status Peringatan** | `#92400E` | `#FFFBEB` | **6,75 : 1** | Lolos (`>= 4,5:1`) |
| **Status Bahaya / Error** | `#B91C1C` | `#FEF2F2` | **5,91 : 1** | Lolos (`>= 4,5:1`) |
| **Status Info** | `#075985` | `#E0F2FE` | **6,62 : 1** | Lolos (`>= 4,5:1`) |

### 4.2 Checklist Ergonomi & Screen Reader React Native (TalkBack / VoiceOver)
- **Target Sentuh (`Touch Target`):** Seluruh komponen tekan (`Pressable`, `TouchableOpacity`) memiliki ukuran minimal `44 x 44 dp/pt` (atau diperluas dengan prop `hitSlop`), jarak antar target sentuh minimal `8 dp`, dan tombol aksi utama bertinggi minimal `48 dp`.
- **Non-Color Cues:** Status suhu tidak normal, validasi error form, dan status progres selalu menampilkan **ikon + teks penjelas**, tidak pernah mengandalkan warna saja.
- **Label & Peran Semantik Native:**
  - Setiap tombol ikon dan gambar informatif wajib memiliki `accessibilityLabel` deskriptif.
  - Elemen dekoratif memakai `accessible={false}` dan `importantForAccessibility="no-hide-descendants"`.
  - Elemen interaktif wajib menetapkan `accessibilityRole` (`"button"`, `"header"`, `"switch"`, `"alert"`) serta `accessibilityState` (`{ disabled, selected, checked, busy }`) dan `accessibilityHint` bila aksi berdampak penting.
  - Pesan error form dan alert klinis suhu wajib diumumkan dengan `accessibilityLiveRegion="polite"`.
- **Preferensi Gerak:** Animasi transisi dicek melalui `AccessibilityInfo.isReduceMotionEnabled()` dan dinonaktifkan/disederhanakan bila pengguna mengaktifkan *Reduce Motion* di perangkat.

---

## 5. Arsitektur Autentikasi, Otorisasi & Secure Storage

### 5.1 Aktor, Autentikasi & Matriks RBAC + Branch Guard
| Aktor | Metode Akses | Kredensial | Konteks Sesi | Batasan Otorisasi (RBAC & Branch Guard) |
| :--- | :--- | :--- | :--- | :--- |
| **Customer (Guest)** | Tanpa login | `booking_code` acak | Tidak menyimpan token auth | Hanya dapat membuat booking dan membaca ringkasan status/foto bukti milik `booking_code` terkait. |
| **Driver** | Login Portal (`SCR-04`) | Email/ID + Kata Sandi + `branchId` | JWT, `role: 'driver'`, `branchId`, `keepLoggedIn` | Hanya melihat & mengubah tugas penjemputan/pengantaran pada `branchId` miliknya. |
| **Staf Klinik** | Login Portal (`SCR-04`) | Email/ID + Kata Sandi + `branchId` | JWT, `role: 'staff'`, `branchId`, `keepLoggedIn` | Hanya mengelola antrean, skrining suhu vital, & update status grooming pada `branchId` miliknya. |

### 5.2 Klasifikasi Data & Penyimpanan Lokal
- **Data Sangat Sensitif (`expo-secure-store`):** `access_token`, `refresh_token`, `branchId`, dan `keepLoggedIn` disimpan terenkripsi menggunakan Android Keystore / iOS Keychain lewat `services/secureStorage.ts` dalam blok `try-catch`. **Dilarang keras melakukan fallback ke `AsyncStorage`** jika akses *secure store* gagal (tampilkan pesan error dan minta login ulang).
- **Data Tidak Disimpan di Perangkat:** Kata sandi plaintext, kunci privat admin, dan salinan penuh basis data bisnis. Token tidak boleh dicetak ke `console.log`, pesan error UI, atau log crash.
- **Data Non-Sensitif (`AsyncStorage`):** Preferensi UI ringan, `booking_code` terakhir milik *guest* (untuk pintasan di `SCR-01`), dan antrean status tertunda non-kredensial (tanpa token auth).
- **Runtime State (Memori):** `AuthContext` & `BranchContext`.

### 5.3 Alur Cold Start, Logout & Keamanan Server
1. **Validasi Cold Start:** Saat app dibuka, baca `keepLoggedIn` dan token dari `expo-secure-store`. Jika `keepLoggedIn === false`, hapus sisa sesi dan arahkan ke portal/guest. Jika `true`, validasi token ke Supabase Auth dan cek `profiles.is_active === true` serta kesesuaian `branch_id` di server; jika gagal, hapus seluruh sesi lokal dan arahkan kembali ke `SCR-04`.
2. **Logout Bersih:** Menghapus seluruh item di `expo-secure-store`, mengosongkan `AuthContext` & `BranchContext`, membersihkan cache lokal sensitif, menghentikan listener latar belakang, dan mereset stack navigasi ke `SCR-01`/`SCR-04`.
3. **Keamanan Server & Storage:** Seluruh komunikasi wajib **HTTPS**. Kebijakan **Row-Level Security (RLS)** aktif di tabel `profiles`, `bookings`, dan `task_updates` untuk memvalidasi `auth.uid()`, `role`, `branch_id`, dan `is_active` di sisi server. File foto diunggah ke *private buckets* Supabase Storage (`handover-photos`, `intake-photos`) dan hanya diakses lewat *signed URL* berbatas waktu.

---

## 6. Status Desain UI/UX Visual

Acuan visual 8 layar (`SCR-00`, `SCR-01`, `SCR-01B`, `SCR-02`–`SCR-06`, `MOD-01`) telah disetujui dalam prototipe interaktif [`docs/prototype/dr-meow-prototype.html`](../prototype/dr-meow-prototype.html) dan diimplementasikan langsung ke komponen React Native berbasis design token di `src/constants/theme.ts` dengan kepatuhan aksesibilitas WCAG 2.1 AA.
