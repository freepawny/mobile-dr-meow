/**
 * @file Layar SCR-03 (Tracking Status & Bukti Layanan) untuk Customer/Guest.
 * @layer App
 */

import { useLocalSearchParams } from 'expo-router';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/common/AppButton';
import { AppTextInput } from '@/components/common/AppTextInput';
import { BranchContactActions } from '@/components/customer/BranchContactActions';
import { TrackingProgress } from '@/components/customer/TrackingProgress';
import { TrackingSummary } from '@/components/customer/TrackingSummary';
import { BRANCHES } from '@/constants/businessRules';
import { COLORS } from '@/constants/theme';
import { useBookingTracking } from '@/hooks/useBookingTracking';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';

/**
 * Layar konfirmasi pasca-booking sekaligus live tracking berbasis booking_code.
 * @returns Tampilan SCR-03 yang aksesibel dan responsif.
 */
export default function CustomerTrackingScreen() {
  const params = useLocalSearchParams<{ code?: string }>();
  const initialCode = typeof params.code === 'string' ? params.code : '';
  const {
    codeInput,
    setCodeInput,
    booking,
    isLoading,
    errorMessage,
    searchBooking,
    refreshBooking,
  } = useBookingTracking(initialCode);

  const branch = booking ? BRANCHES[booking.branchId] : null;

  return (
    <SafeAreaView style={commonStyles.screen} edges={['bottom']}>
      <KeyboardAvoidingView
        style={commonStyles.flexContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={commonStyles.scrollContent}
          keyboardShouldPersistTaps="handled">
          <View style={commonStyles.card}>
            <Text style={commonStyles.title} accessibilityRole="header" allowFontScaling>
              Lacak Booking
            </Text>
            <Text style={commonStyles.secondaryText} allowFontScaling>
              Masukkan kode booking untuk melihat progres grooming dan bukti layanan.
            </Text>
            <AppTextInput
              label="Kode Booking"
              value={codeInput}
              onChangeText={setCodeInput}
              placeholder="DMW-XXXXXXXX"
              autoCapitalize="characters"
              editable={!isLoading}
              accessibilityLabel="Kode booking"
            />
            <AppButton
              label="Cari Booking"
              onPress={searchBooking}
              loading={isLoading}
              accessibilityLabel="Cari booking berdasarkan kode"
            />
            {errorMessage ? (
              <View
                accessible
                style={customerStyles.errorBox}
                accessibilityRole="alert"
                accessibilityLiveRegion="polite">
                <Text style={customerStyles.errorText} allowFontScaling>
                  {errorMessage}
                </Text>
              </View>
            ) : null}
          </View>

          {isLoading ? (
            <ActivityIndicator color={COLORS.primary} accessibilityLabel="Memuat status booking" />
          ) : null}

          {booking ? (
            <>
              <TrackingSummary
                booking={booking}
                branchName={branch?.name ?? booking.branchId}
              />

              <TrackingProgress currentStatus={booking.groomingStatus} />

              {typeof booking.temperatureC === 'number' ? (
                <View style={commonStyles.card}>
                  <Text style={commonStyles.sectionTitle} accessibilityRole="header" allowFontScaling>
                    Skrining Vital
                  </Text>
                  <Text style={commonStyles.bodyText} allowFontScaling>
                    Suhu: {booking.temperatureC} °C (
                    {booking.isTempNormal ? 'Normal' : 'Perlu Perhatian'})
                  </Text>
                </View>
              ) : null}

              {booking.photoSignedUrl ? (
                <View style={commonStyles.card}>
                  <Text style={commonStyles.sectionTitle} accessibilityRole="header" allowFontScaling>
                    Foto Bukti
                  </Text>
                  <Image
                    source={{ uri: booking.photoSignedUrl }}
                    style={customerStyles.photo}
                    accessibilityLabel="Foto bukti kondisi kucing"
                    resizeMode="cover"
                  />
                </View>
              ) : null}

              {branch ? (
                <View style={commonStyles.card}>
                  <Text style={commonStyles.sectionTitle} accessibilityRole="header" allowFontScaling>
                    Hubungi Cabang
                  </Text>
                  <Text style={commonStyles.bodyText} allowFontScaling>
                    {branch.name}
                  </Text>
                  <Text style={commonStyles.secondaryText} allowFontScaling>
                    {branch.phone}
                  </Text>
                  <BranchContactActions
                    branchName={branch.name}
                    phone={branch.phone}
                    whatsappText={`Halo ${branch.name}, saya ingin menanyakan booking ${booking.bookingCode}.`}
                  />
                </View>
              ) : null}

              <AppButton
                label="Muat Ulang Status"
                variant="outline"
                onPress={refreshBooking}
                loading={isLoading}
                accessibilityLabel="Muat ulang status booking"
              />
            </>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
