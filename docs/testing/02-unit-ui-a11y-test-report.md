# 02 — Laporan Unit, Customer UI & Accessibility Testing (Sub-Sprint 2)

- **Tahap:** 4 — Testing & Profiling
- **Sub-Sprint:** 2 (Muhammad Shofa Khafidin) — *Pure Unit Logic, Customer UI & Accessibility*
- **Branch:** `feat/tahap4-unit-ui-customer` (base `dev-tahap-4` @ `4b4aae7`)
- **File uji:** `__tests__/unit/businessLogic.test.ts`, `__tests__/unit/customerBooking.test.ts`, `__tests__/ui/customerFlowAccessibility.test.tsx`
- **Pendekatan:** *behavior-first / non-visual* — tanpa `toMatchSnapshot()`, tanpa assertion estetika visual.
- **Tanggal eksekusi:** 6 Desember 2026 (otomatis) · 8 Desember 2026 (manual di perangkat)

---

## 1. Lingkungan Pengujian

| Komponen | Nilai |
| :--- | :--- |
| OS | Linux 7.3.0 (`cachyos1.fc44.x86_64`) |
| Node / npm | v24.14.1 / 11.11.0 |
| Expo SDK | 58.1.1 (install ulang via `npm ci`) |
| React Native | 0.88.1 |
| TypeScript | 6.0.3 |
| jest-expo / jest | 58.0.16 / 30.5.2 |
| `@testing-library/react-native` | 14.1.1 (API async) |
| Perangkat uji manual | Android fisik via **Expo Go (SDK 58)**, terhubung ke Metro `--lan` |

> Catatan: `node_modules` lokal sebelumnya stale (SDK 54 + `jest` tidak terpasang) sehingga `npm test` gagal dengan `Preset jest-expo not found`. Diperbaiki dengan `npm ci` mengikuti `package-lock.json` (SDK 58), tanpa mengubah `package.json`.

---

## 2. Hasil Quality Gate (nyata dijalankan)

| Perintah | Hasil |
| :--- | :--- |
| `npm ci --no-audit --no-fund` | 1423 paket, expo 58.1.1, jest-expo 58.0.16, TS 6.0.3 |
| `npm test -- --runInBand` | **4 suite lulus, 39 test lulus, 0 gagal** (±2,2 s) |
| `npx tsc --noEmit` | **0 error** |
| `npm run lint` (`expo lint`) | **0 error** |

Rincian 39 test: 16 `businessLogic`, 9 `customerBooking`, 12 `customerFlowAccessibility`, 2 smoke (Fase 0).

---

## 3. Matriks Test Case — Unit (`__tests__/unit/`)

| ID | Fungsi | Skenario / batas | Ekspektasi | Hasil |
| :--- | :--- | :--- | :--- | :--- |
| UT-01 | `isFridayBlocked` | `2026-12-04`, `2026-12-11`, `2025-01-03` | `true` | Lulus |
| UT-02 | `isFridayBlocked` | `2026-12-05`, `2026-12-06` | `false` | Lulus |
| UT-03 | `isFridayBlocked` | TZ `Pacific/Kiritimati` pada string `YYYY-MM-DD` | tetap `true`/`false` (UTC-safe) | Lulus |
| UT-04 | `isFridayBlocked` | `''`, `bukan-tanggal` | `false` | Lulus |
| UT-05 | `isTempNormal` | 37.8 dan 39.2 (inklusif), 38.5 | `true` | Lulus |
| UT-06 | `isTempNormal` | 37.7, 39.3, `NaN` | `false` | Lulus |
| UT-07 | `calculateDistanceKm` | titik sama | `0` | Lulus |
| UT-08 | `calculateDistanceKm` | Sukun ↔ Pakis | 8.46 km (bulat 2 desimal) | Lulus |
| UT-09 | `calculateDistanceKm` | simetri dua titik | nilai sama | Lulus |
| UT-10 | `calculateDeliveryFee` | 0, −1.5 | `0` | Lulus |
| UT-11 | `calculateDeliveryFee` | 4 / 4.01 / 5 / 5.01 / 7 | 5000 / 10000 / 10000 / 15000 / 15000 | Lulus |
| UT-12 | `calculateDeliveryFee` | 7.5 / 8 / 9.65 | 17500 / 17500 / 22500 | Lulus |
| UT-13 | `normalizePhoneTo62` | `0812-…`, `628…`, `812 …`, `(0812) …` | `6281234567890` | Lulus |
| UT-14 | `normalizePhoneTo62` | input tanpa digit (`---`) | `62` → **TEMUAN-01** | Lulus (perilaku saat ini) |
| UT-15 | `isValidBookingDate` | `2026-12-04`, `2024-02-29`, `' 2026-12-05 '` | `true` | Lulus |
| UT-16 | `isValidBookingDate` | `2026-02-30`, `2023-02-29`, `2026-04-31` | `false` | Lulus |
| UT-17 | `isValidBookingDate` | `2026-13-01`, `2026-1-01`, `04-12-2026`, `''` | `false` | Lulus |
| UT-18 | `normalizeCustomerPhone` | `(0812) 3456-7890`, `+62 812 …`, `---` | digit saja / `''` | Lulus |
| UT-19 | `isCustomerPhoneValid` | 9 digit vs 10 digit (`PHONE_MIN_DIGITS`) | `false` / `true` | Lulus |
| UT-20 | `isCustomerPhoneValid` | `0812-3456-78` vs `0812-345` | `true` / `false` | Lulus |

## 4. Matriks Test Case — Customer UI & Aksesibilitas (`__tests__/ui/`)

| ID | Layar / Komponen | Skenario | Ekspektasi | Hasil |
| :--- | :--- | :--- | :--- | :--- |
| UI-01 | `ChoiceGroup` | status terpilih | `accessibilityRole="button"`, `accessibilityLabel="Pilih …"`, `state.selected` benar | Lulus |
| UI-02 | `ChoiceGroup` | tekan opsi | `onSelect('b')` | Lulus |
| UI-03 | `ChoiceGroup` | `disabled` | `state.disabled=true`, `onSelect` tidak dipanggil | Lulus |
| UI-04 | SCR-01 Home | katalog + pintasan booking terakhir | header "Lacak Booking Terakhir", kode tampil | Lulus |
| UI-05 | SCR-01 Home | struktur aksesibilitas | judul `allowFontScaling`, target sentuh ≥ 44 dp (`minHeight` token) | Lulus |
| UI-06 | SCR-01 Home | navigasi | `router.push('/(customer)/booking')` / tracking dengan `code` | Lulus |
| UI-07 | SCR-02 Booking | tanggal Jumat `2026-12-04` | pesan error + banner, tetap di langkah 1 (tidak ada input nama kucing) | Lulus |
| UI-08 | SCR-02 Booking | tanggal non-Jumat `2026-12-05` | lanjut ke langkah 2 | Lulus |
| UI-09 | SCR-02 Booking | simulasi zona LBS | fallback 2.28 km/ Rp 5.000 → zona 4 9.65 km/ Rp 22.500 | Lulus |
| UI-10 | SCR-02 Booking | metode `drop_off` | `Ongkir: Rp 0`, total Rp 55.000 | Lulus |
| UI-11 | SCR-02 Booking | double-submit + payload | service dipanggil **1×**, payload tervalidasi (`customerPhone` digit-saja, `deliveryFee 0`), tombol `busy`, lalu `router.replace` ke tracking + `notifyBookingCreated` | Lulus |
| UI-12 | SCR-03 Tracking | kode kosong | pesan error di container `accessibilityRole="alert"` + `accessibilityLiveRegion="polite"` | Lulus |
| UI-13 | SCR-03 Tracking | kode valid + refresh | booking tampil (`catName — code`), `Progres Grooming`, `notifyBookingStatusChanged(booking, 'waiting')` saat status → `bathing`; argumen `AbortSignal` diteruskan | Lulus |

Catatan: UI-11 diuji dengan `createGuestBooking` ter-mock *pending*, sehingga race double-submit dapat dibuktikan secara deterministik.

---

## 5. Cakupan Kode (coverage terukur)

| File | % Stmt | % Branch | % Func | % Line |
| :--- | ---: | ---: | ---: | ---: |
| `src/utils/businessLogic.ts` | 96.87 | 95.00 | 100 | 96.87 |
| `src/utils/customerBooking.ts` | 100 | 100 | 100 | 100 |
| Rata-rata `src/utils/` (dua file di atas) | 97.72 | 96.77 | 100 | 97.72 |
| `src/components/customer/*` (7 file) | 89.47 | 81.25 | 84.61 | 88.88 |

Baris tak tercakup: `businessLogic.ts:40` (cabang `getDay()` non-format tanggal), `BranchContactActions.tsx:36–44` (aksi telepon/WA — milik Sub-Sprint 3), `TrackingSummary.tsx:42` (logistik opsional).

---

## 6. Audit Aksesibilitas Struktural (Non-Visual)

| Kriteria | Bukti | Status |
| :--- | :--- | :--- |
| `accessibilityRole` (`button`, `header`, `alert`) | UI-01, UI-05, UI-12; tombol via `AppButton` | Otomatis — lulus |
| `accessibilityLabel` deskriptif | `Pilih <opsi>`, `Lanjut ke langkah berikutnya`, `Kirim reservasi grooming`, `Cari booking berdasarkan kode` | Otomatis — lulus |
| `accessibilityState` (`selected`, `disabled`, `busy`) | UI-01, UI-03, UI-11 | Otomatis — lulus |
| `accessibilityLiveRegion="polite"` | error booking (UI-07) & error/alert tracking (UI-12), status pada `TrackingSummary` | Otomatis — lulus |
| `allowFontScaling` | judul & teks SCR-01 (UI-05), label `AppButton`/`AppTextInput` | Otomatis — lulus |
| Target sentuh ≥ 44/48 dp | token `TOUCH_TARGET.MIN_SIZE=44`, `PRIMARY_CTA_HEIGHT=48` diverifikasi lewat `minHeight` efektif tombol | Otomatis — lulus |
| *Non-color cues* | `TrackingProgress` memakai penanda teks `✓` (selesai) / `•` (aktif) + label `accessibilityLabel` per tahap | Otomatis — lulus |
| Font OS 200% (tidak terpotong) | Manual pada perangkat Android fisik via Expo Go (SDK 58): *Settings → Display → Font size* 200%, lalu buka SCR-01/02/03; label tombol & kartu *wrap*, tidak terpotong, tanpa `height` kaku | **Lulus — manual** |
| TalkBack (Android) / VoiceOver (iOS) | Manual pada perangkat Android fisik via Expo Go (SDK 58): TalkBack aktif, telusuri SCR-01 → SCR-02 langkah 1–3 → SCR-03; urutan fokus logis, tombol dibacakan label + status terpilih, error tanggal Jumat & kode booking diumumkan | **Lulus — manual** |

---

## 7. Matriks Perangkat & Kondisi Jaringan

| Perangkat / Kondisi | Cakupan Sub-Sprint 2 | Status |
| :--- | :--- | :--- |
| Linux (Jest + RNTL, tanpa device) | Semua unit & UI test | **Lulus** (39/39) |
| Android fisik (Expo Go SDK 58) — online | SCR-01/02/03 alur normal | **Lulus — manual** (8 Des 2026) |
| Android fisik — GPS ditolak | fallback Alun-Alun + banner ongkir | Teruji otomatis via mock (`granted:false`); verifikasi visual manual dicatat terpisah |
| Android fisik — notifikasi lokal | Kanal `booking-updates` | **Tidak dapat diverifikasi di Expo Go** — `setNotificationChannelAsync` gagal `NullPointerException` (TEMUAN-04); perlu development build |
| Timeout / airplane mode | Bukan lingkup Sub-Sprint 2 (Sub-Sprint 1 & 4) | — |

---

## 8. Log Temuan (tanpa perbaikan `src/` di sub-sprint ini)

| ID | Temuan | Dampak | Rekomendasi | Status |
| :--- | :--- | :--- | :--- | :--- |
| TEMUAN-01 | `normalizePhoneTo62('---')` → `'62'` (prefiks tanpa nomor) | Rendah — pemanggil selalu memvalidasi via `isCustomerPhoneValid` lebih dulu | Guard `if (digits.length === 0) return ''` pada `src/utils/businessLogic.ts` | Tercatat, belum diperbaiki (menunggu fase integrasi) |
| TEMUAN-02 | `isFridayBlocked('2026-13-01')` tidak memvalidasi kalender (`Date.UTC` rollover → Jumat) | Sangat rendah — form selalu memanggil `isValidBookingDate` lebih dulu | Tambahkan validasi komponen tanggal atau dokumentasikan prasyarat | Tercatat, belum diperbaiki |
| TEMUAN-03 | `node_modules` lokal stale (SDK 54) vs `package.json`/lock SDK 58 → `npm test` gagal total | Blocker environment | Jalankan `npm ci` setelah menarik branch ini | **Sudah diperbaiki** (environment lokal) |
| TEMUAN-04 | `setNotificationChannelAsync` melempar `NullPointerException` di **Expo Go Android SDK 58** (bug Expo [#53907](https://github.com/expo/expo/issues/53907)); operasi *notification channel* lain ikut terdampak | Rendah — non-fatal, sudah ditangkap `try/catch` di `notificationService.ts`; alur booking & tracking tetap berjalan, hanya notifikasi lokal tidak tampil | Verifikasi notifikasi lokal lewat development build; **tidak perlu** mengubah `src/` | Tercatat (keterbatasan lingkungan, bukan bug aplikasi) |

---

## 9. Kesimpulan

1. Seluruh 39 test otomatis lulus; `tsc` dan `lint` 0 error; coverage modul murni 97.72% (baris) dan 100% untuk validasi form customer.
2. Perilaku kritis customer terbukti: penolakan Jumat, kalkulasi ongkir per zona, anti-double-submit, normalisasi nomor, serta notifikasi perubahan status.
3. Kontrak aksesibilitas struktural (role/label/state/live region/font scaling/target sentuh) terverifikasi otomatis, dan dua bukti **manual** (TalkBack/VoiceOver serta font OS 200%) **sudah dijalankan pada perangkat Android fisik via Expo Go SDK 58 dan lulus**.
4. Tidak ada file `src/` yang diubah (sesuai aturan isolasi bug Tahap 4); temuan dicatat untuk fase integrasi.

---

## 10. Cara Reproduksi

```bash
npm ci
npm test -- --runInBand
npx tsc --noEmit
npm run lint

# coverage modul milik sub-sprint ini
npx jest __tests__/unit --coverage \
  --collectCoverageFrom='src/utils/businessLogic.ts' \
  --collectCoverageFrom='src/utils/customerBooking.ts'
```
