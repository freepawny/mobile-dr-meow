# DR. MEOWW Mobile

Aplikasi mobile operasional **DR. MEOWW** (*Cat Grooming, Daycare & Health Care Services*) berbasis **React Native + Expo SDK 54 (TypeScript, Expo Router)** dan **Supabase**.

## Setup Awal

1. Salin `.env.example` menjadi `.env` lalu isi kredensial Supabase proyek tim:
   ```bash
   cp .env.example .env
   ```
2. Pastikan dependensi sudah terpasang:
   ```bash
   npm install
   ```
3. Jalankan aplikasi:
   ```bash
   npx expo start
   ```

## Verifikasi Kualitas Kode (Wajib Sebelum Commit)

```bash
npx tsc --noEmit
npm run lint
```

## Patokan Arsitektur, Spesifikasi & Sprint

Sebelum menulis atau mengubah kode di `src/`, seluruh anggota tim dan AI agent wajib membaca:
- [AGENTS.md](./AGENTS.md) *(entry point konfigurasi agent)*
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) *(aturan layer & standar kode atomik)*
- [docs/sprint/README.md](./docs/sprint/README.md) *(indeks tahapan aktif & pembagian tugas)*
- [docs/blueprint/README.md](./docs/blueprint/README.md) *(pola kode contextless per layer)*
- [docs/specs/](./docs/specs) *(cakupan MVP, SRS, keamanan, kontrak API & hardware)*
- [docs/tugas-besar.md](./docs/tugas-besar.md) *(peta general rubrik tahapan)*
