# Blueprint: Context (`src/contexts/`)

> **Aturan Kunci:** State global terverifikasi. Wajib memakai `createContext<T | null>(null)`, *hydration* aman dengan `isMounted`, `useCallback` untuk mutator, dan guard error di consumer hook.

```tsx
/**
 * @file Context global untuk menyimpan dan menyinkronkan preferensi entitas aktif.
 * @layer Contexts
 */

import React, { createContext, useCallback, useContext, useState } from 'react';
import type { EntityFilter } from '@/types';

/** Nilai kontrak EntityContext untuk seluruh komponen turunan. */
export interface EntityContextValue {
  activeFilter: EntityFilter;
  updateFilter: (nextFilter: EntityFilter) => void;
}

const EntityContext = createContext<EntityContextValue | null>(null);

/**
 * Provider global yang membungkus pohon komponen dengan state filter entitas.
 * @param props Properti children pembungkus pohon komponen.
 * @returns Elemen React Provider untuk EntityContext.
 */
export function EntityProvider({ children }: { children: React.ReactNode }) {
  const [activeFilter, setActiveFilter] = useState<EntityFilter>('all');

  const updateFilter = useCallback((nextFilter: EntityFilter) => {
    setActiveFilter(nextFilter);
  }, []);

  return (
    <EntityContext.Provider value={{ activeFilter, updateFilter }}>
      {children}
    </EntityContext.Provider>
  );
}

/**
 * Hook untuk mengakses nilai EntityContext dengan validasi Provider.
 * @returns Nilai EntityContextValue yang aktif.
 * @throws Error jika dipanggil di luar EntityProvider.
 */
export function useEntityContext(): EntityContextValue {
  const ctx = useContext(EntityContext);
  if (!ctx) {
    throw new Error('useEntityContext harus dipanggil di dalam EntityProvider');
  }
  return ctx;
}
```
