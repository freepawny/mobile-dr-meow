# Blueprint: Constants & Modular Styles (`src/constants/` & `src/styles/`)

> **Aturan Kunci:** Dilarang menaruh *magic number*, kunci storage, atau warna literal di file UI/service. Gunakan `as const` di `src/constants/` dan pecah `StyleSheet.create` per fitur di `src/styles/`.

### 1. Constants (`src/constants/config.ts` / `theme.ts`)
```ts
/**
 * @file Konfigurasi terpusat dan design token netral aplikasi.
 * @layer Constants
 */

/** Parameter batas kalkulasi dan konfigurasi I/O aplikasi. */
export const SCORE_RULES = {
  MIN_SAFE: 10,
  MAX_SAFE: 90,
  TIER_1_LIMIT: 5,
  TIER_1_FEE: 1000,
  EXTRA_PER_UNIT: 500,
} as const;

/** Token warna dan ukuran target sentuh aksesibel. */
export const TOKENS = {
  primary: '#1E5E4E',
  surface: '#FFFFFF',
  textPrimary: '#1C1917',
  textInverse: '#FFFFFF',
  minTouchTarget: 44,
  spacingBase: 16,
  radiusMd: 8,
} as const;
```

### 2. Modular Styles (`src/styles/<feature>Styles.ts`)
```ts
/**
 * @file StyleSheet modular khusus fitur yang merujuk ke design token.
 * @layer Styles
 */

import { StyleSheet } from 'react-native';
import { TOKENS } from '@/constants/theme';

/** Kumpulan style komponen untuk fitur entitas. */
export const featureStyles = StyleSheet.create({
  actionButton: {
    minHeight: TOKENS.minTouchTarget,
    minWidth: TOKENS.minTouchTarget,
    backgroundColor: TOKENS.primary,
    borderRadius: TOKENS.radiusMd,
    paddingHorizontal: TOKENS.spacingBase,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    color: TOKENS.textInverse,
    fontWeight: '600',
  },
});
```
