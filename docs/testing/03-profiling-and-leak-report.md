# Laporan Profiling dan Pemeriksaan Leak — Tahap 4

## Status dan Batas Bukti

**Status: Baseline fungsional otomatis tersedia; pengukuran profiling perangkat belum dilakukan.**

Pengukuran CPU, heap, FPS, konsumsi baterai, serta waktu respons main thread harus dilakukan pada aplikasi native di perangkat fisik dan Android Emulator. Saat laporan ini disusun, lingkungan kerja tidak menyediakan `adb` maupun direktori native `android/` atau `ios/`, sehingga angka perangkat tidak dapat diambil atau diverifikasi. Nilai metrik di bawah sengaja tidak diisi dengan perkiraan.

| Metrik | Hasil terukur | Status |
| --- | --- | --- |
| CPU saat scroll katalog dan daftar tugas | Belum diukur | Memerlukan Android Studio Profiler / React Native DevTools |
| Heap sebelum/sesudah modal kamera dibuka-tutup 10 kali | Belum diukur | Memerlukan perangkat/emulator dan sesi native |
| FPS saat scroll | Belum diukur | Memerlukan perangkat/emulator |
| Dampak baterai | Belum diukur | Memerlukan sesi pengukuran pada perangkat fisik |
| Waktu respons main thread / ANR saat unggah foto | Belum diukur | Memerlukan kamera, jaringan, dan backend yang dapat diakses |

## Baseline Otomatis dan Pemeriksaan Resource

Test Jest yang disiapkan untuk sub-sprint ini memverifikasi perilaku tanpa mengklaim hasil profiling perangkat:

- `__tests__/hooks/useLocation.test.ts`: izin lokasi ditolak menggunakan fallback Malang, posisi GPS valid, perhitungan ongkir untuk zona simulasi 1–4, serta fallback koordinat saat `getCurrentPositionAsync` melempar error.
- `__tests__/hooks/useDeviceStability.test.ts`: interval accelerometer `200 ms`, toleransi stabilitas, sensor tidak tersedia (`isAvailable: false` dan `errorMessage`), penghentian subscription ketika aplikasi masuk background, serta pelepasan listener sensor & `AppState` ketika hook dilepas di tengah sesi aktif.
- `__tests__/ui/cameraCaptureModal.test.tsx`: tombol foto langsung nonaktif saat perangkat tidak stabil + foto simulasi meneruskan URI PNG yang dikonfigurasi, prompt izin saat kamera ditolak + pemicu `requestPermission`, jeda pelacakan saat `AppState` berpindah ke background, serta tombol capture aktif dan memanggil `takePictureAsync` saat kamera siap dan perangkat stabil.
- `__tests__/services/telephonyService.test.ts`: pemeriksaan ketersediaan deep link dialer dan WhatsApp, normalisasi nomor, penolakan nomor kosong/invalid pada `callPhone` maupun `openWhatsApp`, serta penanganan aman saat `Linking.openURL` melempar error.

## Hasil Quality Gate Otomatis

| Perintah | Hasil |
| --- | --- |
| `npx tsc --noEmit` | Lulus, 0 error. Expo Router route types dibuat ulang saat menjalankan Expo CLI offline; setelah itu seluruh route dikenali. |
| `npm run lint` | Lulus, 0 error. |
| `npm test -- --runInBand` | Lulus pada integrasi `dev-tahap-4`: 16 test suites, 112 test, 0 gagal, 0 snapshot. |

## Prosedur Pengukuran Perangkat

1. Jalankan build native pada emulator Android dan satu perangkat Android fisik. Catat model perangkat, versi OS, versi build, kondisi baterai, dan konfigurasi jaringan.
2. Buka React Native DevTools atau Android Studio Profiler, mulai pencatatan CPU, Memory, dan frame rendering sebelum menjalankan skenario.
3. Gulir katalog dan daftar tugas selama durasi tetap; catat FPS median/minimum, CPU, dan lonjakan memori.
4. Ambil baseline heap, buka-tutup `MOD-01` sepuluh kali, lalu catat heap setelah GC. Periksa apakah subscription sensor dan kamera berhenti setelah modal ditutup.
5. Pindahkan aplikasi ke Maps/WhatsApp lalu kembali ke `SCR-05`; pastikan listener berhenti di background dan tidak terduplikasi setelah kembali aktif.
6. Ambil foto dan lakukan unggah langsung, kemudian ulangi dengan antrean offline. Catat waktu respons main thread dan apakah terjadi ANR.
7. Ukur konsumsi baterai pada perangkat fisik dalam rentang waktu dan kondisi penggunaan yang sama; jangan menyimpulkan dampak baterai dari emulator.
8. Lengkapi tabel metrik dengan hasil observasi dan bukti profiler. Catat temuan beserta reproduksi dan perbaikan di `04-test-matrix-and-bug-log.md`.

## Analisis dan Tindak Lanjut

Belum ada temuan CPU, FPS, baterai, heap, atau ANR yang dapat dinyatakan karena pengukuran perangkat belum tersedia. Pemeriksaan otomatis membantu menguji cleanup subscription dan alur foto simulasi, tetapi tidak menggantikan profiling runtime. Lengkapi nilai metrik setelah skenario di atas benar-benar dijalankan pada perangkat fisik dan emulator.
