/**
 * @file Langkah kedua form booking: profil kucing, bobot, paket, temperamen, dan estimasi ongkir.
 * @layer Components
 */

import { Text, View } from 'react-native';
import { AppTextInput } from '@/components/common/AppTextInput';
import { ChoiceGroup } from '@/components/customer/ChoiceGroup';
import { PACKAGE_PRICES } from '@/constants/businessRules';
import {
  LBS_SIMULATION_OPTIONS,
  PACKAGE_LABELS,
  TEMPERAMENT_OPTIONS,
  WEIGHT_OPTIONS,
} from '@/constants/customerOptions';
import { commonStyles } from '@/styles/commonStyles';
import type {
  CatTemperament,
  GroomingPackageId,
  LbsSimulationPointId,
  WeightCategory,
} from '@/types';

/** Properti langkah kedua form reservasi grooming. */
export interface BookingStepCatProfileProps {
  catName: string;
  onCatNameChange: (value: string) => void;
  weightCategory: WeightCategory;
  onWeightCategoryChange: (value: WeightCategory) => void;
  packageId: GroomingPackageId;
  onPackageChange: (value: GroomingPackageId) => void;
  temperament: CatTemperament;
  onTemperamentChange: (value: CatTemperament) => void;
  simulationId: LbsSimulationPointId;
  onSimulationChange: (value: LbsSimulationPointId) => void;
  distanceKm: number;
  deliveryFee: number;
  disabled?: boolean;
}

/**
 * Merender input profil kucing dan pilihan paket beserta estimasi ongkir LBS.
 * @param props Nilai form langkah kedua beserta callback perubahannya.
 * @returns Kartu form langkah kedua yang aksesibel.
 */
export function BookingStepCatProfile({
  catName,
  onCatNameChange,
  weightCategory,
  onWeightCategoryChange,
  packageId,
  onPackageChange,
  temperament,
  onTemperamentChange,
  simulationId,
  onSimulationChange,
  distanceKm,
  deliveryFee,
  disabled = false,
}: BookingStepCatProfileProps) {
  const packageOptions = (Object.keys(PACKAGE_LABELS) as GroomingPackageId[]).map((id) => ({
    value: id,
    label: `${PACKAGE_LABELS[id]} — Rp ${PACKAGE_PRICES[id][weightCategory].toLocaleString('id-ID')}`,
  }));

  return (
    <View style={commonStyles.card}>
      <AppTextInput
        label="Nama Kucing"
        required
        value={catName}
        onChangeText={onCatNameChange}
        placeholder="Nama kucing"
        editable={!disabled}
        accessibilityLabel="Nama kucing"
      />
      <ChoiceGroup
        title="Kategori Bobot"
        options={WEIGHT_OPTIONS}
        selected={weightCategory}
        onSelect={onWeightCategoryChange}
        disabled={disabled}
      />
      <ChoiceGroup
        title="Paket"
        options={packageOptions}
        selected={packageId}
        onSelect={onPackageChange}
        disabled={disabled}
      />
      <ChoiceGroup
        title="Temperamen"
        options={TEMPERAMENT_OPTIONS}
        selected={temperament}
        onSelect={onTemperamentChange}
        disabled={disabled}
      />
      <ChoiceGroup
        title="Sumber Lokasi / Simulasi Zona LBS"
        options={LBS_SIMULATION_OPTIONS}
        selected={simulationId}
        onSelect={onSimulationChange}
        disabled={disabled}
      />
      <Text style={commonStyles.secondaryText}>
        Estimasi ongkir LBS: Rp {deliveryFee.toLocaleString('id-ID')} ({distanceKm} km)
      </Text>
    </View>
  );
}
