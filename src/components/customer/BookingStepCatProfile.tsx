/**
 * @file Langkah 2 form reservasi guest (profil kucing, dial bobot Ref 07, & kalkulator LBS).
 * @layer Components
 */

import { Text, View } from 'react-native';
import { AppTextInput } from '@/components/common/AppTextInput';
import { PrecisionDial } from '@/components/common/PrecisionDial';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import { ChoiceGroup } from '@/components/customer/ChoiceGroup';
import {
  LBS_SIMULATION_OPTIONS,
  PACKAGE_OPTIONS,
  TEMPERAMENT_OPTIONS,
  WEIGHT_DIAL_CONFIG,
  WEIGHT_LABELS,
} from '@/constants/customerOptions';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';
import type {
  CatTemperament,
  GroomingPackageId,
  LbsSimulationPointId,
  ServiceMethod,
  WeightCategory,
} from '@/types';

/** Properti input untuk langkah 2 profil kucing dan estimasi ongkir LBS. */
export interface BookingStepCatProfileProps {
  catName: string;
  onCatNameChange: (value: string) => void;
  weightKg: number;
  onWeightKgChange: (value: number) => void;
  weightCategory: WeightCategory;
  packagePrice: number;
  packageId: GroomingPackageId;
  onPackageChange: (value: GroomingPackageId) => void;
  temperament: CatTemperament;
  onTemperamentChange: (value: CatTemperament) => void;
  serviceMethod: ServiceMethod;
  simulationId: LbsSimulationPointId;
  onSimulationChange: (value: LbsSimulationPointId) => void;
  distanceKm: number;
  deliveryFee: number;
  disabled?: boolean;
}

/**
 * Menampilkan input profil kucing, PrecisionDial bobot otomatis, serta simulasi zona LBS.
 * @param props State profil kucing, dial bobot, dan estimasi ongkir LBS.
 * @returns Blok UI langkah 2 reservasi guest yang aksesibel.
 */
export function BookingStepCatProfile({
  catName,
  onCatNameChange,
  weightKg,
  onWeightKgChange,
  weightCategory,
  packagePrice,
  packageId,
  onPackageChange,
  temperament,
  onTemperamentChange,
  serviceMethod,
  simulationId,
  onSimulationChange,
  distanceKm,
  deliveryFee,
  disabled = false,
}: BookingStepCatProfileProps) {
  const isCourier = serviceMethod === 'pick_up_delivery' || serviceMethod === 'house_call';

  return (
    <View style={customerStyles.section}>
      <View style={commonStyles.card}>
        <AppTextInput
          label="Nama Kucing"
          value={catName}
          onChangeText={onCatNameChange}
          placeholder="Contoh: Mochi / Oyen"
          required
          editable={!disabled}
          accessibilityLabel="Nama kucing"
        />

        <Text style={[commonStyles.sectionEyebrow, { marginTop: 4 }]} allowFontScaling>
          Paket Grooming
        </Text>
        <SegmentedControl
          options={PACKAGE_OPTIONS}
          selected={packageId}
          onSelect={onPackageChange}
          disabled={disabled}
          accessibilityLabel="Pilih paket grooming"
        />

        <Text style={[commonStyles.sectionEyebrow, { marginTop: 4 }]} allowFontScaling>
          Temperamen Kucing
        </Text>
        <SegmentedControl
          options={TEMPERAMENT_OPTIONS}
          selected={temperament}
          onSelect={onTemperamentChange}
          disabled={disabled}
          accessibilityLabel="Pilih temperamen kucing"
        />
      </View>

      <PrecisionDial
        label="Geser Penggaris Bobot Kucing"
        value={weightKg}
        min={WEIGHT_DIAL_CONFIG.MIN_KG}
        max={WEIGHT_DIAL_CONFIG.MAX_KG}
        step={WEIGHT_DIAL_CONFIG.STEP_KG}
        unit="kg"
        pxPerUnit={WEIGHT_DIAL_CONFIG.PX_PER_UNIT}
        statusText={`Kategori ${WEIGHT_LABELS[weightCategory]} · Rp ${packagePrice.toLocaleString('id-ID')}`}
        onChange={onWeightKgChange}
        disabled={disabled}
        decreaseLabel="Kurangi berat kucing 0.1 kg"
        increaseLabel="Tambah berat kucing 0.1 kg"
        accessibilityLabel="Berat kucing dalam kilogram"
      />

      <View style={commonStyles.card}>
        <View style={customerStyles.priceRow}>
          <Text style={commonStyles.sectionTitle} allowFontScaling>
            Kalkulator Ongkir LBS
          </Text>
          <View style={[commonStyles.pill, commonStyles.pillInfo]}>
            <Text style={commonStyles.pillTextInfo}>{distanceKm.toFixed(2)} km</Text>
          </View>
        </View>
        <View style={customerStyles.infoBox}>
          <Text style={customerStyles.infoBoxText} allowFontScaling>
            Estimasi ongkir LBS:{' '}
            {isCourier ? `Rp ${deliveryFee.toLocaleString('id-ID')} (${distanceKm.toFixed(2)} km)` : 'Rp 0 (Non-Kurir)'}
          </Text>
        </View>
        <ChoiceGroup
          title="Titik Lokasi / Simulasi Zona"
          options={LBS_SIMULATION_OPTIONS}
          selected={simulationId}
          onSelect={onSimulationChange}
          disabled={disabled}
        />
      </View>
    </View>
  );
}
