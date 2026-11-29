/**
 * @file Context global untuk menyimpan pilihan cabang operasional aktif (Sukun / Pakis).
 * @layer Contexts
 */

import React, { createContext, useContext, useState } from 'react';
import type { BranchId } from '@/types';

/** Nilai kontrak BranchContext untuk sinkronisasi filter cabang antar layar. */
export interface BranchContextValue {
  activeBranchId: BranchId;
  setActiveBranchId: (branchId: BranchId) => void;
}

const BranchContext = createContext<BranchContextValue | null>(null);

/**
 * Provider status cabang aktif dengan nilai awal Cabang Sukun.
 * @param props Properti children pembungkus pohon komponen.
 * @returns Elemen React Provider untuk BranchContext.
 */
export function BranchProvider({ children }: { children: React.ReactNode }) {
  const [activeBranchId, setActiveBranchId] = useState<BranchId>('sukun');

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
