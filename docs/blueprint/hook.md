# Blueprint: Custom Hook (`src/hooks/`)

> **Aturan Kunci:** Menangani state, side-effect, hardware, atau lifecycle. Wajib menjaga `isMounted`, membatalkan `AbortController`, dan melepas seluruh *listener* di fungsi *cleanup* `useEffect`.

```ts
/**
 * @file Custom hook untuk memuat daftar entitas beserta pembersihan request saat unmount.
 * @layer Hooks
 */

import { useCallback, useEffect, useState } from 'react';
import { fetchEntityList } from '@/services/entityService';
import type { EntitySummaryDTO } from '@/types';

/** Nilai kembalian hook useEntityList untuk dikonsumsi layar. */
export interface UseEntityListResult {
  items: EntitySummaryDTO[];
  isLoading: boolean;
  errorMessage: string | null;
  refresh: () => void;
}

/**
 * Mengelola pengambilan daftar entitas secara asinkron dengan pembatalan otomatis.
 * @returns State daftar item, status loading, pesan error, dan fungsi refresh.
 */
export function useEntityList(): UseEntityListResult {
  const [items, setItems] = useState<EntitySummaryDTO[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);

  const refresh = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    const load = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      const result = await fetchEntityList(controller.signal);
      if (!isMounted) {
        return;
      }
      if (!result.ok) {
        setErrorMessage(result.error.message);
        setIsLoading(false);
        return;
      }
      setItems(result.data);
      setIsLoading(false);
    };

    void load();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [reloadTick]);

  return { items, isLoading, errorMessage, refresh };
}
```
