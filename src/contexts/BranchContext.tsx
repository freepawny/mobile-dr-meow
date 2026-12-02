/**
 * @file Context global untuk menyimpan pilihan cabang operasional aktif (Sukun / Pakis).
 * @layer Contexts
 */

import React, { createContext, useCallback, useContext, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import type { BranchId } from '@/types';

/** Nilai kontrak BranchContext untuk sinkronisasi filter cabang antar layar. */
export interface BranchContextValue {
  activeBranchId: BranchId;
  setActiveBranchId: (branchId: BranchId) => void;
}

const BranchContext = createContext<BranchContextValue | null>(null);

/**
 * Provider status cabang aktif dengan nilai awal Cabang Sukun dan sinkronisasi sesi internal.
 * @param props Properti children pembungkus pohon komponen.
 * @returns Elemen React Provider untuk BranchContext.
 */
export function BranchProvider({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  const [selectedBranchId, setSelectedBranchId] = useState<BranchId>('sukun');

  const activeBranchId: BranchId = session?.branchId ?? selectedBranchId;

  const setActiveBranchId = useCallback((branchId: BranchId) => {
    setSelectedBranchId(branchId);
  }, []);

  return (
    <BranchContext.Provider value={{ activeBranchId, setActiveBranchId }}>
      {children}
    </BranchContext.Provider>
  );
}

/**
 * Hook untuk membaca atau mengubah cabang operasional yang sedang aktif.
 * @returns Nilai BranchContextValue.
 * @throws Error jika dipanggil di luar BranchProvider.
 */
export function useBranch(): BranchContextValue {
  const ctx = useContext(BranchContext);
  if (!ctx) {
    throw new Error('useBranch harus dipanggil di dalam BranchProvider');
  }
  return ctx;
}
