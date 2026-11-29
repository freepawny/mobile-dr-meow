# Blueprint Pola Kode (*Contextless*)

Folder ini berisi template struktur dan gaya penulisan kode **bebas konteks domain** (*contextless*) yang dipetakan **1-ke-1** ke setiap folder di `src/`. Tujuannya agar seluruh pengembang dan AI agent menghasilkan kode dengan pola atomik yang seragam.

---

## Pemetaan 1-ke-1 Folder `src/` → Blueprint

| Folder Target di `src/` | File Blueprint | Fokus Pola yang Dikunci |
| :--- | :--- | :--- |
| `src/app/` | [`screen.md`](./screen.md) | `SafeAreaView`, `ScrollView`, panggil hook/context, zero I/O langsung, batas ~200 baris. |
| `src/components/` | [`component.md`](./component.md) | Props interface eksplisit, aksesibilitas native RN, touch target `>= 44 dp`. |
| `src/hooks/` | [`hook.md`](./hook.md) | `useEffect` dengan `isMounted`, `AbortController`, & cleanup *subscription* listener. |
| `src/contexts/` | [`context.md`](./context.md) | `createContext<T \| null>(null)`, `Provider`, `useCallback`, & consumer hook dengan guard. |
| `src/services/` | [`service.md`](./service.md) | Pure TypeScript tanpa React, return `ApiResponse<T>` / `boolean`, `try-catch` aman, `sanitize()`. |
| `src/utils/` | [`util.md`](./util.md) | Pure function deterministik, *early return*, tanpa React/I/O/mutasi argumen. |
| `src/types/` | [`type.md`](./type.md) | Union `type`, `interface` DTO, generic wrapper, zero `any`, & barrel export. |
| `src/constants/` & `src/styles/` | [`constants-and-style.md`](./constants-and-style.md) | Objek `as const` tanpa *magic number* & `StyleSheet.create` berbasis design token. |

---

## Cara Pakai untuk AI Agent
1. Cek lokasi folder tempat file baru akan dibuat (misal `src/services/...`).
2. Baca file blueprint yang sesuai (`blueprint/service.md`).
3. Terapkan struktur JSDoc `@file`/`@layer`, urutan import, penanganan error, dan tipe data dari blueprint tersebut dengan nama domain proyek yang aktif.
