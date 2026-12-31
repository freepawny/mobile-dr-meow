/**
 * @file Hook pemeriksaan status Welcome Hero (SCR-00) saat cold start melalui storageService aman.
 * @layer Hooks
 */

import { useEffect, useState } from 'react';
import { getHasSeenWelcome } from '@/services/welcomeService';

/** Hasil kembalian hook useWelcomeGate. */
export interface UseWelcomeGateResult {
  hasSeenWelcome: boolean;
  isCheckingWelcome: boolean;
}

/**
 * Memuat status pernah melewati Welcome Hero dari AsyncStorage non-sensitif.
 * @returns Status selesai pemeriksaan dan boolean hasSeenWelcome.
 */
export function useWelcomeGate(): UseWelcomeGateResult {
  const [hasSeenWelcome, setHasSeenWelcome] = useState(true);
  const [isCheckingWelcome, setIsCheckingWelcome] = useState(true);

  useEffect(() => {
    let isMounted = true;
    void getHasSeenWelcome()
      .then((seen) => {
        if (isMounted) {
          setHasSeenWelcome(seen);
          setIsCheckingWelcome(false);
        }
      })
      .catch((error: unknown) => {
        console.warn(
          '[useWelcomeGate]',
          error instanceof Error ? error.message : 'Gagal membaca status welcome.'
        );
        if (isMounted) {
          setHasSeenWelcome(false);
          setIsCheckingWelcome(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return { hasSeenWelcome, isCheckingWelcome };
}
