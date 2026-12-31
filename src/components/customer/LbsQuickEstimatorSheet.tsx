/**
 * @file Bottom sheet kalkulator estimasi ongkir LBS cepat dari Beranda Hub.
 * @layer Components
 */

import { useState } from 'react';
import { Text, View } from 'react-native';
import { AppButton } from '@/components/common/AppButton';
import { BottomSheetModal } from '@/components/common/BottomSheetModal';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import { ChoiceGroup } from '@/components/customer/ChoiceGroup';
import { BRANCHES, DEFAULT_FALLBACK_COORDS, LBS_SIMULATION_POINTS } from '@/constants/businessRules';
import { BRANCH_OPTIONS, LBS_SIMULATION_OPTIONS } from '@/constants/customerOptions';
import { COLORS } from '@/constants/theme';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';
import type { BranchId, LbsSimulationPointId } from '@/types';
import { calculateDeliveryFee, calculateDistanceKm } from '@/utils/businessLogic';

/** Properti input untuk bottom sheet estimasi ongkir LBS cepat. */
export interface LbsQuickEstimatorSheetProps {
  visible: boolean;
  onClose: () => void;
  onUseForBooking: (branchId: BranchId, simulationId: LbsSimulationPointId) => void;
}

/**
 * Menampilkan kalkulator cepat jarak Haversine & tarif kurir antar cabang Malang.
 * @param props Status modal, handler tutup, dan handler lanjut ke form reservasi.
 * @returns BottomSheetModal kalkulator LBS aksesibel.
 */
export function LbsQuickEstimatorSheet({
  visible,
  onClose,
  onUseForBooking,
}: LbsQuickEstimatorSheetProps) {
  const [branchId, setBranchId] = useState<BranchId>('sukun');
  const [simulationId, setSimulationId] = useState<LbsSimulationPointId>('pusat_malang');

  const origin = LBS_SIMULATION_POINTS[simulationId].coordinates ?? DEFAULT_FALLBACK_COORDS;
  const distanceKm = calculateDistanceKm(origin, BRANCHES[branchId].coordinates);
  const fee = calculateDeliveryFee(distanceKm);

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      accessibilityLabel="Estimasi ongkir LBS">
      <View style={customerStyles.section}>
        <Text style={commonStyles.title} accessibilityRole="header">
          Estimasi Ongkir LBS
        </Text>
        <Text style={commonStyles.secondaryText}>
          Haversine jarak lurus dari titik Anda ke cabang Malang.
        </Text>

        <SegmentedControl
          options={BRANCH_OPTIONS}
          selected={branchId}
          onSelect={setBranchId}
          accessibilityLabel="Pilih cabang tujuan"
        />

        <ChoiceGroup
          title="Titik Asal Simulasi"
          options={LBS_SIMULATION_OPTIONS}
          selected={simulationId}
          onSelect={setSimulationId}
        />

        <View style={[commonStyles.card, { backgroundColor: COLORS.primarySurface }]}>
          <View style={customerStyles.priceRow}>
            <View>
              <Text style={customerStyles.microLabel}>Jarak Terukur</Text>
              <Text style={commonStyles.title}>{distanceKm.toFixed(2)} km</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={customerStyles.microLabel}>Tarif Kurir</Text>
              <Text style={[commonStyles.title, { color: COLORS.primary }]}>
                Rp {fee.toLocaleString('id-ID')}
              </Text>
            </View>
          </View>
        </View>

        <AppButton
          label="Pakai untuk Reservasi"
          variant="dark"
          onPress={() => onUseForBooking(branchId, simulationId)}
        />
      </View>
    </BottomSheetModal>
  );
}
