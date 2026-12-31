/**
 * @file Langkah 3 form reservasi guest (kontak WA, ringkasan estimasi bersih, dan tombol submit).
 * @layer Components
 */

import { ActivityIndicator, Text, View } from 'react-native';
import { AppButton } from '@/components/common/AppButton';
import { AppTextInput } from '@/components/common/AppTextInput';
import { PACKAGE_DETAILS, SERVICE_METHOD_LABELS } from '@/constants/customerOptions';
import { COLORS } from '@/constants/theme';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';
import type { GroomingPackageId, ServiceMethod, WeightCategory } from '@/types';
import { normalizePhoneTo62 } from '@/utils/businessLogic';

/** Properti input untuk langkah 3 kontak pemilik dan submit reservasi. */
export interface BookingStepContactProps {
  customerName: string;
  onCustomerNameChange: (value: string) => void;
  customerPhone: string;
  onCustomerPhoneChange: (value: string) => void;
  catName: string;
  weightKg: number;
  weightCategory: WeightCategory;
  packageId: GroomingPackageId;
  serviceMethod: ServiceMethod;
  bookingDate: string;
  timeSlot: string;
  branchName: string;
  distanceKm: number;
  packagePrice: number;
  deliveryFee: number;
  totalPrice: number;
  isLocationLoading: boolean;
  locationError: string | null;
  isFallback: boolean;
  isSubmitting: boolean;
  onSubmit: () => void;
}

/**
 * Menampilkan input kontak pemilik, ringkasan estimasi inset-grouped, dan tombol submit.
 * @param props State kontak, metadata jadwal/harga, status GPS, dan handler submit.
 * @returns Blok UI langkah 3 reservasi guest yang aksesibel.
 */
export function BookingStepContact({
  customerName,
  onCustomerNameChange,
  customerPhone,
  onCustomerPhoneChange,
  catName,
  weightKg,
  weightCategory,
  packageId,
  serviceMethod,
  bookingDate,
  timeSlot,
  branchName,
  distanceKm,
  packagePrice,
  deliveryFee,
  totalPrice,
  isLocationLoading,
  locationError,
  isFallback,
  isSubmitting,
  onSubmit,
}: BookingStepContactProps) {
  const normalizedPhone = customerPhone.trim() ? normalizePhoneTo62(customerPhone) : '';

  return (
    <View style={customerStyles.section}>
      <View style={commonStyles.card}>
        <AppTextInput
          label="Nama Pemilik (Pawrent)"
          value={customerName}
          onChangeText={onCustomerNameChange}
          placeholder="Contoh: Nadia Putri"
          required
          editable={!isSubmitting}
          accessibilityLabel="Nama pemilik kucing"
        />
        <AppTextInput
          label="Nomor WhatsApp"
          value={customerPhone}
          onChangeText={onCustomerPhoneChange}
          placeholder="081234567890"
          keyboardType="phone-pad"
          required
          editable={!isSubmitting}
          helperText={
            normalizedPhone
              ? `Format internasional: ${normalizedPhone}`
              : 'Minimal 10 digit, otomatis dinormalkan ke 62…'
          }
          accessibilityLabel="Nomor WhatsApp pemilik"
        />
      </View>

      <View style={commonStyles.insetGroup}>
        <View style={[commonStyles.insetRow, { backgroundColor: COLORS.primarySurface }]}>
          <Text style={[commonStyles.sectionTitle, { fontSize: 15, color: COLORS.primary }]}>
            Ringkasan Estimasi
          </Text>
          <View style={[commonStyles.pill, commonStyles.pillInfo]}>
            <Text style={commonStyles.pillTextInfo}>{branchName}</Text>
          </View>
        </View>
        <View style={[commonStyles.insetRow, commonStyles.insetRowBorder]}>
          <Text style={commonStyles.secondaryText}>Kucing &amp; Bobot</Text>
          <Text style={customerStyles.packageTitle}>
            {catName || 'Kucing'} · {weightKg.toFixed(1)} kg ({weightCategory.replace('_', '/')})
          </Text>
        </View>
        <View style={[commonStyles.insetRow, commonStyles.insetRowBorder]}>
          <Text style={commonStyles.secondaryText}>Jadwal</Text>
          <Text style={customerStyles.priceValue}>
            {bookingDate} · {timeSlot}
          </Text>
        </View>
        <View style={[commonStyles.insetRow, commonStyles.insetRowBorder]}>
          <Text style={commonStyles.secondaryText}>
            Paket {PACKAGE_DETAILS[packageId].shortLabel}
          </Text>
          <Text style={customerStyles.priceValue}>
            Rp {packagePrice.toLocaleString('id-ID')}
          </Text>
        </View>
        <View style={[commonStyles.insetRow, commonStyles.insetRowBorder]}>
          <Text style={commonStyles.secondaryText}>
            Ongkir ({SERVICE_METHOD_LABELS[serviceMethod]} · {distanceKm.toFixed(2)} km)
          </Text>
          <Text style={customerStyles.priceValue}>
            Rp {deliveryFee.toLocaleString('id-ID')}
          </Text>
        </View>
        <View
          style={[
            commonStyles.insetRow,
            commonStyles.insetRowBorder,
            { backgroundColor: COLORS.surfaceSubtle },
          ]}>
          <Text style={[commonStyles.sectionTitle, { fontSize: 15 }]}>Total Estimasi</Text>
          <Text style={[commonStyles.sectionTitle, { color: COLORS.primary }]}>
            Rp {totalPrice.toLocaleString('id-ID')}
          </Text>
        </View>
      </View>

      {isLocationLoading ? (
        <ActivityIndicator color={COLORS.primary} accessibilityLabel="Mengambil koordinat GPS" />
      ) : null}
      {locationError ? (
        <View style={customerStyles.warnBox} accessibilityLiveRegion="polite">
          <Text style={customerStyles.warnText}>{locationError}</Text>
        </View>
      ) : null}
      {isFallback ? (
        <Text style={commonStyles.helperText} allowFontScaling>
          Menggunakan titik fallback Pusat Kota Malang untuk perhitungan jarak.
        </Text>
      ) : null}

      <AppButton
        label="Konfirmasi Reservasi"
        variant="dark"
        onPress={onSubmit}
        loading={isSubmitting}
        accessibilityLabel="Kirim reservasi grooming"
      />
      {isSubmitting ? (
        <Text style={commonStyles.secondaryText} accessibilityLiveRegion="polite">
          Mengirim reservasi, mohon tunggu...
        </Text>
      ) : null}
    </View>
  );
}
