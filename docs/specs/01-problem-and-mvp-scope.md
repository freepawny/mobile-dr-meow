# 01 — Problem Discovery & MVP Scope (`DR. MEOWW Mobile`)

> **Status:** Dokumen Problem Discovery & MVP Scope — DR. MEOWW Mobile (React Native + Expo SDK 54 & Supabase, Tim 4 Anggota).

---

## 1. Identitas Proyek & Problem Statement

- **Nama Proyek:** **DR. MEOWW Mobile** (*Cat Grooming, Daycare & Health Care Services* — `@grooming.drmeoww`).
- **Konteks Operasional (Kota Malang):**
  - **Cabang Sukun (`sukun`):** Perumahan La Vella No. 29, Bakalankrajan, Sukun (`08787-7373-987`, `-7.9942, 112.6186`).
  - **Cabang Pakis (`pakis`):** Perumahan Kota Mandala No. A10, Kedungrejo, Pakis (`0851-1755-1514`, `-7.9545, 112.6841`).
  - **Jam Operasional:** `08.00 – 17.00 WIB`. Layanan grooming & kurir otomatis **libur setiap hari Jumat** (`day === 5`), sedangkan penitipan tetap buka setiap hari.
  - **Kapasitas & Tim Klinik:** Target `20–30` ekor/hari (*weekdays*), maks `40` ekor/hari (*weekend*), durasi standar `60` menit/ekor, didukung 1 admin, 3 groomer, dan 3 kurir.

### Problem Statement
Operasional DR. MEOWW di dua cabang mengalami tiga hambatan utama yang menurunkan efisiensi layanan dan kepercayaan pemilik kucing:
1. **Pemesanan & Status Antrean Tidak Terstruktur:** Reservasi masih bergantung pada chat manual sehingga slot harian dan status progres (*menunggu → mandi → blower/finishing → siap*) tidak transparan bagi pelanggan.
2. **Perhitungan Tarif & Koordinasi Kurir Tidak Akurat:** Penentuan ongkos kirim antar-jemput berbasis jarak dari cabang Sukun/Pakis masih manual, dan kurir di lapangan kesulitan memverifikasi serah-terima secara terpusat.
3. **Skrining Klinis Awal Belum Terdigitalisasi & Rentan Gangguan Sinyal:** Pemeriksaan tanda vital awal (suhu normal `37,8°C – 39,2°C`), temperamen (`normal`, `anxious`, `aggressive`), serta dokumentasi foto kondisi kucing belum tercatat rapi dalam satu alur yang tahan terhadap sinyal seluler fluktuatif.

---

## 2. Profil Pengguna (2 Aktor MVP) & Skenario Penggunaan Mobile

Pengembangan MVP difokuskan pada **2 aktor inti** dalam satu alur end-to-end yang ringkas dan realistis untuk 4 pengembang:

### Aktor 1: Customer (Guest User)
- **Profil:** Pemilik kucing di area Malang (mahasiswa, ibu rumah tangga, pekerja kantoran) yang memesan layanan lewat ponsel tanpa ingin proses registrasi akun yang rumit.
- **Kebutuhan & Skenario Lapangan:**
  1. Menjelajahi katalog 3 paket utama sesuai kategori bobot (`XS <1,5 kg`, `S <2 kg`, `M_L 2–5 kg`, `XL >5 kg`): *Grooming Komplit* (`Rp 50.000–65.000`), *Hair & Skin* (`Rp 50.000–65.000`), dan *Sensitive Skin* (`Rp 60.000–70.000`).
  2. Melakukan reservasi cepat cukup dengan nama, nomor WhatsApp, profil kucing, pilihan metode layanan (`drop_off`, `on_site`, `pick_up_delivery`, `house_call`), cabang tujuan, serta slot non-Jumat.
  3. Menghitung estimasi ongkir otomatis berbasis lokasi GPS pelanggan ke cabang terpilih (skema: `1–4 km = Rp 5.000`, `5 km = Rp 10.000`, `6–7 km = Rp 15.000`, `>7 km = Rp 15.000 + ceil(km - 7) * Rp 2.500`).
  4. Memantau progres perawatan secara langsung memakai `booking_code`, menerima notifikasi perubahan status, dan menghubungi cabang/kurir dalam satu ketukan.

### Aktor 2: Driver / Staf Klinik (Internal Operative)
- **Profil:** Kurir armada dan staf operasional cabang Sukun atau Pakis yang bekerja secara *mobile* di jalan maupun di meja pemeriksaan klinik.
- **Kebutuhan & Skenario Lapangan:**
  1. Masuk ke portal internal memakai akun resmi berbasis peran dan cabang (`branchId`) dengan penyimpanan sesi aman.
  2. Melihat daftar tugas penjemputan/pengantaran dan antrean harian cabang terkait secara real-time.
  3. Melakukan skrining masuk/serah-terima: mencatat suhu vital kucing (`37,8°C – 39,2°C` — suhu di luar rentang memicu peringatan klinis & penjadwalan ulang), mencatat temperamen, dan mengambil foto bukti via kamera ponsel.
  4. Memperbarui status tugas meski koneksi seluler tidak stabil (*offline/retry handling*) serta menghubungi pemilik kucing satu ketuk saat kurir tiba.

---

## 3. Justifikasi Solusi Mobile vs Web

Aplikasi mobile native (*React Native + Expo*) dipilih dibanding web karena proses inti DR. MEOWW terjadi langsung di lapangan dan bergantung pada perangkat keras ponsel:
1. **Akses Hardware Native Langsung:** Pelanggan dan kurir membutuhkan GPS (`expo-location`) untuk menghitung radius tarif antar-jemput dan kamera (`expo-camera`) untuk bukti foto kondisi awal/serah-terima di dalam *pet cargo*.
2. **Komunikasi Cepat & Notifikasi Real-Time:** Kurir di jalan dan pelanggan membutuhkan aksi cepat membuka panggilan telepon/WhatsApp (`Linking`) serta notifikasi status (`expo-notifications`) tanpa membuka browser berulang kali.
3. **Ketahanan Kondisi Jaringan & Siklus Hidup Aplikasi:** Saat kurir berpindah antara aplikasi peta/WhatsApp dan aplikasi DR. MEOWW atau berada di area minim sinyal, aplikasi mobile perlu mengelola siklus `AppState` (hemat baterai, cegah *memory leak*) serta mekanisme *timeout/retry/offline queue*.

---

## 4. Matriks Pemetaan Fitur Perangkat Wajib

| Kapabilitas Mobile | Modul Expo / API RN | Skenario Nyata di DR. MEOWW MVP | Strategi Fallback / Anti-Gagal |
| :--- | :--- | :--- | :--- |
| **LBS (Location-Based Service)** | `expo-location` | Deteksi koordinat Customer/Driver, hitung jarak Haversine ke Cabang Sukun/Pakis, dan hitung tarif ongkir otomatis. | Jika izin ditolak atau di emulator, gunakan koordinat default Pusat Kota Malang (`-7.9784, 112.6318`) + opsi pilih titik uji. |
| **Sensor & Kamera** | `expo-camera` + `expo-sensors` (Accelerometer ringan) | Foto bukti serah-terima kurir & foto skrining kondisi awal kucing; sensor gerak ringan memverifikasi kestabilan perangkat saat pengambilan foto klinis. | Jika kamera/sensor tidak tersedia di emulator, aktifkan *mock photo picker* & indikator simulasi. |
| **Telephony** | `Linking` (`tel:`, `https://wa.me/...`) | Tombol satu ketuk bagi Customer untuk menghubungi admin cabang (`08787-7373-987` / `0851-1755-1514`) dan bagi Driver untuk menelepon/WA pemesan saat tiba. | Validasi format nomor `62...` dan tangani *error alert* jika aplikasi dialer/WA tidak terpasang. |
| **Notifikasi** | `expo-notifications` | Notifikasi lokal/push ke Customer saat booking terkonfirmasi, saat status berganti (`waiting → bathing → drying_finishing → ready`), dan pengingat jadwal. | Tetap tampilkan banner status di layar tracking bila izin notifikasi ditolak pengguna. |
| **Lifecycle & Async/Offline** | `AppState` + API Client (`AbortController`, retry, queue) | Hentikan listener GPS/sensor saat app pindah ke `background`; validasi ulang sesi & refresh status saat kembali `active`; simpan antrean/retry saat koneksi putus. | Timeout terukur (10 dtk), pesan error jelas, tanpa memblokir *UI thread* (anti-ANR). |

---

## 5. Batasan Ruang Lingkup MVP (*In-Scope* vs *Out-of-Scope*)

### 5.1 In-Scope (Fokus Rilis MVP)
- Informasi 2 cabang Malang (Sukun & Pakis), 3 paket grooming, tarif bobot (`XS`–`XL`), serta aturan libur grooming/kurir hari Jumat.
- Alur *guest booking* & pelacakan status grooming berbasis `booking_code` tanpa wajib registrasi akun.
- Kalkulator ongkos kirim berbasis radius GPS (LBS) dan tombol komunikasi satu ketuk (telepon/WhatsApp).
- Portal internal Driver/Staf Klinik dengan autentikasi JWT berbasis `branchId` dan penyimpanan token di `expo-secure-store`.
- Skrining suhu vital (`37,8°C – 39,2°C`), pencatatan temperamen, unggah foto bukti kamera + sensor ringan, notifikasi status, penanganan *offline/retry*, dan manajemen `AppState` lifecycle.

### 5.2 Out-of-Scope (*Future Work*)
- Payment gateway QRIS dinamis *real-time* & *polling* otomatis (diganti konfirmasi/simulasi status pembayaran).
- Algoritma *clustered route optimization* otomatis multi-stop (diganti daftar tugas terurut sederhana per cabang).
- Papan Kanban *drag-and-drop* 4 kolom, kasir POS lengkap, dan cetak struk thermal.
- *Executive Business Analytics Dashboard*, *Financial Ledger*, *Master Data Governance*, peran *Owner* khusus, serta modul *Standalone Cat Sitter*.
