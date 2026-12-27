# Laporan Pengujian API, Autentikasi, & Keamanan (Sub-Sprint 1)

**Penanggung Jawab:** Muhammad Budi Kusuma  
**Branch:** `feat/tahap4-api-auth-security`  
**Cakupan Modul:** `src/services/apiClient.ts`, `src/services/authService.ts`, `src/services/supabaseClient.ts`, `src/services/secureStorage.ts`, `src/hooks/useRouteGuard.ts`, `src/app/(internal)/login.tsx`

## 1. Ringkasan Eksekusi & Quality Gate

| Pemeriksaan | Perintah | Hasil |
| --- | --- | --- |
| TypeScript | `npx tsc --noEmit` | Exit code `0` (0 error) |
| ESLint | `npm run lint` | Exit code `0` (0 error/warning) |
| Jest Sub-Sprint 1 | `npx jest __tests__/services/apiClient.test.ts __tests__/services/authService.test.ts __tests__/security/secureStorageAndRls.test.ts --runInBand --coverage` | `3 passed, 3 total` suites, `20 passed, 20 total` tests, `0` snapshots |

## 2. Cakupan Kode (Jest Coverage)

| File | % Stmts | % Branch | % Funcs | % Lines |
| --- | ---: | ---: | ---: | ---: |
| `src/hooks/useRouteGuard.ts` | 81.25 | 77.27 | 100 | 81.25 |
| `src/services/apiClient.ts` | 79.82 | 67.56 | 84.61 | 79.64 |
| `src/services/authService.ts` | 54.31 | 49.03 | 85.71 | 54.31 |
| `src/services/secureStorage.ts` | 72.09 | 53.33 | 100 | 72.09 |
| **Total Sub-Sprint 1** | **68.51** | **58.26** | **89.28** | **68.40** |

## 3. Skenario Uji yang Diverifikasi

1. **`__tests__/services/apiClient.test.ts` (7 test):**
   - Header `apikey` + `Authorization: Bearer <token>` pada request terautentikasi dan parsing JSON tervalidasi.
   - Penanganan JSON korup serta payload gagal validasi (`INVALID_PAYLOAD`).
   - Bounded retry hanya pada `GET` (`API_CONFIG.MAX_GET_RETRIES = 2` dengan delay `API_CONFIG.RETRY_DELAYS_MS`) saat HTTP 503.
   - Non-idempotent `POST` dan `PATCH` tidak melakukan retry saat HTTP 503.
   - HTTP 401 pada endpoint terautentikasi membersihkan sesi (`clearSession`) dan memanggil `unauthorizedHandler`.
   - `AbortController` pre-aborted mengembalikan `REQUEST_ABORTED` tanpa memanggil `fetch`.
   - Request menggantung melewati `API_CONFIG.TIMEOUT_MS` dibatalkan dan dipetakan ke `TIMEOUT` (`retryable: true`).

2. **`__tests__/services/authService.test.ts` (9 test):**
   - Validasi input kosong ditolak sebelum memanggil Supabase.
   - Verifikasi perbaikan `BUG-T4-05`: `AbortError` / timeout jaringan dipetakan ke `NETWORK_ERROR` (`retryable: true`).
   - Kredensial salah dipetakan ke `INVALID_CREDENTIALS`.
   - Isolasi cabang: profil dengan `branch_id` berbeda dari cabang terpilih otomatis ditolak dan di-`signOut`.
   - Login driver valid menyimpan `AuthSession` ke `SecureStore`.
   - Cold start dengan `keepLoggedIn: false` membersihkan sesi tanpa memanggil `setSession`.
   - Cold start dengan `keepLoggedIn: true` memvalidasi ulang sesi dan memperbarui token di `SecureStore`.
   - Token refresh/session kedaluwarsa memicu `SESSION_EXPIRED` dan pembersihan sesi.
   - Pemeriksaan `revalidateActiveSession` dan `signOutInternal`.

3. **`__tests__/security/secureStorageAndRls.test.ts` (4 test):**
   - `saveSession`, `getSession`, dan `clearSession` hanya memakai `expo-secure-store` dan tidak pernah menulis token ke `AsyncStorage`.
   - Ketahanan terhadap JSON korup maupun kegagalan akses perangkat keras `SecureStore`.
   - `ExpoSecureStoreAdapter` memakai prefix `SECURE_KEYS.SUPABASE_SESSION_PREFIX`.
   - `useRouteGuard` mengarahkan sesi kosong atau role tidak sah ke `/(internal)/login` dan mengizinkan role yang sesuai.

## 4. Perbaikan Bug yang Ditemukan (`BUG-T4-05`)

- **Akar Masalah:** Klien SDK Supabase belum dibekali pembungkus `fetch` bertimeout (`API_CONFIG.TIMEOUT_MS`), `signInInternal` belum mengenali `AbortError` / pesan timeout sebagai `NETWORK_ERROR`, dan `InternalLoginScreen.handleSubmit` belum memakai blok `try/finally` untuk mereset `isSubmitting`.
- **Perbaikan:** Menambahkan `fetchWithTimeout` di `src/services/supabaseClient.ts`, memperluas deteksi `NETWORK_ERROR` di `src/services/authService.ts`, serta membungkus pemanggilan `signIn` dengan `try/finally` di `src/app/(internal)/login.tsx`.
