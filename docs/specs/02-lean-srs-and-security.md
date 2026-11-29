# 02 — Lean SRS, Aksesibilitas React Native & Keamanan (`DR. MEOWW Mobile`)

> **Status:** Spesifikasi Kebutuhan Perangkat Lunak (SRS) — DR. MEOWW Mobile (React Native + Expo SDK 54 & Supabase, Tim 4 Anggota).

---

## 1. Screen Inventory (6 Layar MVP + 1 Modal) & Alur Navigasi

### 1.1 Daftar Layar & Pola Interaksi UX

| ID Layar | Nama Layar | Aktor | Tujuan Utama | Pola Interaksi & Batasan UX |
| :--- | :--- | :--- | :--- | :--- |
| `SCR-01` | **Home & Katalog Layanan** | Customer (Guest) | Info 2 cabang (Sukun & Pakis), 3 paket grooming & harga bobot (`XS`–`XL`), aturan libur Jumat, tombol Telephony cabang, akses lacak booking & portal internal. | Hub utama dengan pintasan *"Lacak Booking Terakhir"* (dari `AsyncStorage` non-sensitif) & akses ke portal internal. |
| `SCR-02` | **Form Reservasi & Kalkulator LBS** | Customer (Guest) | Input profil kucing & pemesan, pilih cabang/paket/metode layanan (`drop_off`, `on_site`, `pick_up_delivery`, `house_call`), validasi tanggal non-Jumat, hitung ongkir GPS (`expo-location`), submit booking & notifikasi. | **3-Step Progressive Stepper** dalam 1 layar (*Step 1:* Cabang, Metode & Jadwal non-Jumat; *Step 2:* Profil Kucing, Paket & LBS Ongkir; *Step 3:* Kontak WA, Ringkasan Biaya & Submit). |
| `SCR-03` | **Tracking Status & Bukti Layanan** | Customer (Guest) | Lacak progres 4 tahap (`waiting`, `bathing`, `drying_finishing`, `ready`) via `booking_code`, lihat suhu vital & foto bukti (*signed URL*), terima notifikasi, Telephony cabang/kurir, auto-refresh (`AppState`). | Berfungsi ganda sebagai **Konfirmasi Pasca-Booking + Live Tracking**; menyediakan *search/empty state* input `booking_code` bila dibuka langsung. |
| `SCR-04` | **Login Portal Internal** | Driver / Staf Klinik | Pilih cabang aktif (`sukun` / `pakis`), masukkan ID/email & kata sandi, opsi *Ingat Sesi Saya* (`keepLoggedIn`), verifikasi Supabase Auth JWT + `profiles`, simpan sesi di `expo-secure-store`. | Single-focus Auth Form + pemilih cabang (`sukun`/`pakis`) + opsi *Ingat Sesi Saya*. |
| `SCR-05` | **Daftar Tugas & Antrean Cabang** | Driver / Staf Klinik | Menampilkan daftar tugas/antrean aktif sesuai `branchId` & `role`, status koneksi & antrean offline (*retry*), tombol cepat telp/WA pemesan (Telephony), pengelolaan `AppState`, & Logout bersih. | Master List terfilter `branchId` & `role` + *banner* status jaringan/antrean offline + aksi cepat Telephony. |
| `SCR-06` | **Detail Tugas, Skrining Klinis & Serah-Terima** | Driver / Staf Klinik | Input suhu vital (peringatan di luar `37,8°C – 39,2°C`), catat temperamen, ambil foto bukti via `MOD-01`, dan ubah status tugas dengan antrean offline/retry. | **Role-Adaptive Detail Screen** (`driver` hanya melihat blok alamat, kontak, status antar-jemput, & foto serah-terima; `staff` hanya melihat blok skrining suhu `37,8°C – 39,2°C`, temperamen, status grooming, & foto kondisi awal). |
| `MOD-01` | **Camera & Sensor Capture Modal** | Driver / Staf Klinik | Mengambil foto bukti serah-terima atau kondisi awal kucing dengan verifikasi kestabilan perangkat (`expo-camera` + `expo-sensors`, fallback *mock picker* di emulator). | *Full-screen modal* yang dipanggil langsung dari `SCR-06` untuk menjaga fokus perangkat keras kamera. |

### 1.2 Alur Navigasi (User Flow)
- **Alur Customer (Guest):** `SCR-01 (Home)` → `SCR-02 (3-Step Booking)` → *submit* → `SCR-03 (Konfirmasi + Live Tracking)`; atau dari `SCR-01` langsung ke `SCR-03` melalui pintasan *"Lacak Booking Terakhir"* atau input `booking_code`.
- **Alur Internal (Driver / Staf Klinik):** `SCR-01` → `SCR-04 (Login JWT + Cabang)` → `SCR-05 (Master List Tugas)` → `SCR-06 (Role-Adaptive Detail)` ⇄ `MOD-01 (Full-Screen Camera Modal)`.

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

### 4.1 Palet Warna Tunggal & Kontras Terverifikasi (Toska Medis Veteriner)
Aplikasi menggunakan **satu palet tunggal** dengan rasio kontras minimum `4,5:1` untuk teks normal dan `3:1` untuk teks besar/border interaktif:

| Token Peran | Warna Teks / Foreground | Warna Latar / Background | Rasio Kontras | Status WCAG 2.1 AA |
| :--- | :--- | :--- | :--- | :--- |
| **Primary Button / Header** | `#FFFFFF` | `#1E5E4E` (Toska Utama) | **7,59 : 1** | Lolos (`>= 4,5:1`) |
| **Primary Text on Light** | `#1E5E4E` | `#FFFFFF` | **7,59 : 1** | Lolos (`>= 4,5:1`) |
| **Teks Utama** | `#1C1917` | `#FFFFFF` | **17,49 : 1** | Lolos (`>= 4,5:1`) |
| **Teks Sekunder** | `#57534E` | `#FFFFFF` | **7,63 : 1** | Lolos (`>= 4,5:1`) |
| **Status Normal / Sukses** | `#166534` | `#FFFFFF` | **7,13 : 1** | Lolos (`>= 4,5:1`) |
| **Status Peringatan** | `#92400E` | `#FEF3C7` | **6,37 : 1** | Lolos (`>= 4,5:1`) |
| **Status Bahaya / Error** | `#B91C1C` (`#FFFFFF` di atas `#B91C1C`) | `#FFFFFF` (`#B91C1C`) | **6,47 : 1** | Lolos (`>= 4,5:1`) |
| **Border Input Aktif/Default** | `#78716C` | `#FFFFFF` | **4,80 : 1** | Lolos (`>= 3,0:1`) |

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

Pembuatan wireframe maupun mockup visual di Figma ditunda agar fokus penuh pada kematangan spesifikasi fungsional, standar aksesibilitas React Native, kontrak API, dan keamanan data. Daftar 6 layar (`SCR-01` s.d. `SCR-06`), aturan layout responsif (`NFR-06`–`NFR-08`), palet warna tunggal, serta checklist aksesibilitas pada dokumen ini menjadi acuan langsung implementasi antarmuka.
