# Indeks Sprint & Pembagian Tugas Tahapan (`sprint/`)

Folder ini mengelola alur sprint dinamis tim **4 anggota** berdasarkan peta general tahapan tugas besar (`../tugas-besar.md`). Berbeda dengan aturan arsitektur tetap di `../../AGENTS.md` dan `../ARCHITECTURE.md`, pembagian tugas di folder ini **bersifat dinamis per tahapan** sehingga peran dan fokus setiap anggota dapat berubah di Tahap 3, Tahap 4, maupun Tahap 5.

---

## Status & Checklist Tahapan

| Tahapan | Status | File Sprint Utama | File Pembagian Tugas | Konteks Singkat |
| :--- | :--- | :--- | :--- | :--- |
| **Tahap 1–2** | `[x]` Blueprint Selesai | *(Terkunci di blueprint non-UI)* | — | Problem discovery, cakupan layar MVP (`docs/specs/`), SRS, aksesibilitas RN, & standarisasi teknis. |
| **Tahap 3** | `[x]` **Selesai** | [`sprint-tahap-3.md`](./sprint-tahap-3.md) | [`pembagian-tahap-3.md`](./pembagian-tahap-3.md) | Implementasi React Native/Expo, REST API + JWT, Async/Offline/Retry, LBS, Sensor/Kamera, Telephony, Notifikasi, & Lifecycle. |
| **Tahap 4** | `[x]` **Selesai** | [`sprint-tahap-4.md`](./sprint-tahap-4.md) | [`pembagian-tahap-4.md`](./pembagian-tahap-4.md) | Testing (Unit/API/UI/Async/Security/Accessibility) & Profiling (CPU, Memori, Baterai, FPS, Leak, ANR). |
| **Tahap 5** | `[ ]` **AKTIF** | `sprint-tahap-5.md` *(opsional / belum dibuat)* | `pembagian-tahap-5.md` *(opsional / belum dibuat)* | Finalisasi APK/release, optimasi, video demo, poster/dokumentasi, & refleksi publikasi. |

---

## Hierarki 3 Tingkat & Konvensi Penamaan

1. **Peta General (`../tugas-besar.md`):** Sumber resmi daftar tahapan, checklist kelengkapan, dan pertanyaan rubrik mata kuliah.
2. **Sprint Per Tahapan (`docs/sprint/sprint-tahap-<N>.md`):** Menurunkan checklist dan pertanyaan Tahap `<N>` menjadi daftar fitur target, arsitektur layer `src/`, langkah pengerjaan, dan *quality gate* spesifik DR. MEOWW.
3. **Pembagian Anggota (`docs/sprint/pembagian-tahap-<N>.md`):** Memecah `sprint-tahap-<N>.md` menjadi 4 sub-sprint paralel (*zero merge conflict*, kepemilikan file eksklusif di `src/`, dan daftar cek pemahaman bersama sebelum integrasi).

---

## Instruksi Wajib untuk AI Agent

1. **Identifikasi Tahapan Aktif:** Selalu baca tabel **Status & Checklist Tahapan** di atas untuk melihat tahapan mana yang berstatus **AKTIF (`[ ]`)**.
2. **Baca Pasangan Sprint Aktif:** Saat ini tahapan aktif adalah **Tahap 5** (rujuk checklist di `../tugas-besar.md` bagian **Tahap 5**; file `sprint-tahap-5.md` dan `pembagian-tahap-5.md` bersifat opsional / belum dibuat).
3. **Tanyakan Peran Anggota Sebelum Coding:** Sebelum menulis kode fitur, **tanyakan kepada user** sedang mengerjakan peran anggota yang mana sesuai daftar pada file `pembagian-tahap-<N>.md` yang sedang aktif, agar hanya menyentuh file yang menjadi kepemilikan eksklusifnya.
4. **Update Status:** Setelah seluruh checklist tahapan selesai diverifikasi (`npx tsc --noEmit`, `npm run lint`, dan skenario uji), ubah status tahapan pada tabel di atas menjadi `[x] Selesai` lalu buat pasangan file sprint tahapan berikutnya.
