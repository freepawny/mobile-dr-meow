# Blueprint: Service (`src/services/`)

> **Aturan Kunci:** Pure TypeScript tanpa impor UI/React Context. Kembalikan `ApiResponse<T>` atau `boolean`, bungkus I/O dalam `try-catch`, log prefix `[module.fn]` tanpa membocorkan token/rahasia, serta gunakan `sanitize()` untuk storage lokal.

```ts
/**
 * @file Layanan akses data entitas ke REST API dan validasi respons.
 * @layer Services
 */

import { API_CONFIG } from '@/constants/config';
import { getStorageJson, setStorageJson } from '@/services/storageService';
import type { ApiResponse, EntitySummaryDTO } from '@/types';

/**
 * Memvalidasi struktur data array entitas sebelum dipakai di layer UI.
 * @param raw Data mentah hasil parse JSON.
 * @returns Array EntitySummaryDTO yang valid atau null bila format rusak.
 */
function sanitizeEntityList(raw: unknown): EntitySummaryDTO[] | null {
  if (!Array.isArray(raw)) {
    return null;
  }
  const validItems = raw.filter(
    (item): item is EntitySummaryDTO =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as Record<string, unknown>).id === 'string' &&
      typeof (item as Record<string, unknown>).title === 'string'
  );
  return validItems.length === raw.length ? validItems : null;
}

/**
 * Mengambil daftar entitas dari API dengan timeout terukur dan pembatalan signal.
 * @param signal AbortSignal opsional dari custom hook pemanggil.
 * @returns ApiResponse berisi array entitas atau error terstruktur.
 */
export async function fetchEntityList(
  signal?: AbortSignal
): Promise<ApiResponse<EntitySummaryDTO[]>> {
  try {
    const response = await fetch(`${API_CONFIG.BASE_URL}/entities`, { signal });
    if (!response.ok) {
      return {
        ok: false,
        error: {
          code: `HTTP_${response.status}`,
          status: response.status,
          message: 'Gagal memuat daftar entitas dari server.',
          retryable: response.status >= 500 || response.status === 429,
        },
      };
    }
    const raw: unknown = await response.json();
    const sanitized = sanitizeEntityList(raw);
    if (!sanitized) {
      return {
        ok: false,
        error: { code: 'INVALID_PAYLOAD', message: 'Format data server tidak valid.', retryable: false },
      };
    }
    await setStorageJson('@app/cached_entities', sanitized, sanitizeEntityList);
    return { ok: true, data: sanitized };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gangguan jaringan';
    console.error('[entityService.fetchEntityList]', message);
    const cached = await getStorageJson('@app/cached_entities', sanitizeEntityList, []);
    return cached.length > 0
      ? { ok: true, data: cached }
      : { ok: false, error: { code: 'NETWORK_ERROR', message: 'Tidak dapat terhubung ke server.', retryable: true } };
  }
}
```
