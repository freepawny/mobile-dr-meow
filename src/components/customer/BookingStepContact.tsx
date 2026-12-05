/**
 * @file Langkah ketiga form booking: kontak pemilik, status lokasi, ringkasan biaya, dan submit.
 * @layer Components
 */

import { ActivityIndicator, Text, View } from 'react-native';
import { AppButton } from '@/components/common/AppButton';
import { AppTextInput } from '@/components/common/AppTextInput';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';

/** Properti langkah ketiga form reservasi grooming. */
export interface BookingStepContactProps {
  customerName: string;
  onCustomerNameChange: (value: string) => void;
  customerPhone: string;
  onCustomerPhoneChange: (value: string) => void;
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
  disabled?: boolean;
}

/**
 * Merender input kontak, informasi lokasi, ringkasan harga, dan tombol kirim reservasi.
 * @param props Nilai form langkah ketiga beserta callback dan status pengiriman.
 * @returns Kartu form langkah ketiga dengan tombol submit anti double-submit.
 */
export function BookingStepContact({
  customerName,
  onCustomerNameChange,
  customerPhone,
  onCustomerPhoneChange,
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
  disabled = false,
}: BookingStepContactProps) {
  return (
    <View style={commonStyles.card}>
      <AppTextInput
        label="Nama Pemilik"
        required
        value={customerName}
        onChangeText={onCustomerNameChange}
        placeholder="Nama pemilik"
        editable={!disabled && !isSubmitting}
        accessibilityLabel="Nama pemilik kucing"
      />
      <AppTextInput
        label="Nomor WhatsApp"
        required
        value={customerPhone}
        onChangeText={onCustomerPhoneChange}
        placeholder="08xxxxxxxxxx"
        keyboardType="phone-pad"
        editable={!disabled && !isSubmitting}
        accessibilityLabel="Nomor WhatsApp pemilik"
      />
      {isLocationLoading ? (
        <ActivityIndicator accessibilityLabel="Menghitung lokasi dan ongkir" />
      ) : null}
      {locationError ? (
        <Text style={commonStyles.secondaryText} accessibilityLiveRegion="polite">
          {locationError}
        </Text>
      ) : null}
      {isFallback ? (
        <Text style={commonStyles.secondaryText}>
          Lokasi fallback Pusat Kota Malang digunakan. Jarak estimasi: {distanceKm} km.
        </Text>
      ) : null}
      <Text style={commonStyles.bodyText}>
        Jarak ke {branchName}: {distanceKm} km
      </Text>
      <Text style={commonStyles.bodyText}>Paket: Rp {packagePrice.toLocaleString('id-ID')}</Text>
      <Text style={commonStyles.bodyText}>Ongkir: Rp {deliveryFee.toLocaleString('id-ID')}</Text>
      <Text style={commonStyles.sectionTitle}>
        Total: Rp {totalPrice.toLocaleString('id-ID')}
      </Text>
      {isSubmitting ? (
        <Text style={customerStyles.infoBoxText} accessibilityLiveRegion="polite">
          Mengirim reservasi, mohon tunggu...
        </Text>
      ) : null}
      <AppButton
        label="Kirim Reservasi"
        onPress={onSubmit}
        loading={isSubmitting}
        disabled={disabled}
        accessibilityLabel="Kirim reservasi grooming"
      />
    </View>
  );
}
