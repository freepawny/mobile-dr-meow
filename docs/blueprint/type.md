# Blueprint: Type Contracts (`src/types/`)

> **Aturan Kunci:** Seluruh tipe domain & DTO terpusat di sini (zero `any`). Ekspor ulang semua tipe lewat `src/types/index.ts`.

```ts
/**
 * @file Kontrak tipe domain dan DTO API untuk entitas fitur.
 * @layer Types
 */

/** Status siklus hidup entitas yang diizinkan oleh sistem. */
export type EntityStatus = 'draft' | 'active' | 'completed';

/** Filter tampilan daftar entitas. */
export type EntityFilter = 'all' | EntityStatus;

/** Representasi ringkas satu entitas untuk tampilan daftar dan kartu. */
export interface EntitySummaryDTO {
  id: string;
  title: string;
  status: EntityStatus;
  updatedAt: string;
}

/** Payload permintaan pembuatan entitas baru ke server. */
export interface CreateEntityPayload {
  title: string;
  notes?: string;
}

/** Representasi error terstruktur hasil panggilan layanan. */
export interface ApiError {
  code: string;
  status?: number;
  message: string;
  retryable: boolean;
}

/** Pembungkus standar hasil seluruh fungsi service. */
export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: ApiError };
```

### Barrel File (`src/types/index.ts`)
```ts
/**
 * @file Barrel file untuk mengekspor ulang seluruh tipe domain aplikasi.
 * @layer Types
 */

export * from './entity';
```
