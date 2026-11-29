# Blueprint: Pure Utility (`src/utils/`)

> **Aturan Kunci:** Fungsi murni 100% (*deterministic*): tanpa React hook, tanpa I/O, tanpa mutasi parameter masukan, gunakan *early return*, dan mudah diuji dengan unit test.

```ts
/**
 * @file Fungsi pembantu murni untuk validasi input dan kalkulasi skor entitas.
 * @layer Utils
 */

import { SCORE_RULES } from '@/constants/config';

/**
 * Memeriksa apakah nilai berada di dalam rentang ambang batas yang diizinkan.
 * @param value Nilai numerik yang diuji.
 * @returns True jika berada dalam batas aman.
 */
export function isWithinSafeThreshold(value: number): boolean {
  if (!Number.isFinite(value)) {
    return false;
  }
  return value >= SCORE_RULES.MIN_SAFE && value <= SCORE_RULES.MAX_SAFE;
}

/**
 * Menghitung tarif atau skor bertingkat tanpa mengubah state apa pun.
 * @param units Jumlah unit terukur (bilangan non-negatif).
 * @returns Total nominal terhitung.
 */
export function calculateTieredFee(units: number): number {
  if (!Number.isFinite(units) || units <= 0) {
    return 0;
  }
  if (units <= SCORE_RULES.TIER_1_LIMIT) {
    return SCORE_RULES.TIER_1_FEE;
  }
  const extraUnits = Math.ceil(units - SCORE_RULES.TIER_1_LIMIT);
  return SCORE_RULES.TIER_1_FEE + extraUnits * SCORE_RULES.EXTRA_PER_UNIT;
}
```
