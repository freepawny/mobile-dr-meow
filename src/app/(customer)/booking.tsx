/**
 * @file Layar SCR-02 (Reservasi 3 Langkah) dengan Date Strip, Wheel Picker, & Dial Bobot (Refs 04 & 07).
 * @layer App
 */

import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/common/AppButton';
import { BookingStepCatProfile } from '@/components/customer/BookingStepCatProfile';
import { BookingStepContact } from '@/components/customer/BookingStepContact';
import { BookingStepSchedule } from '@/components/customer/BookingStepSchedule';
import { COLORS } from '@/constants/theme';
import { useGuestBookingForm } from '@/hooks/useGuestBookingForm';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';
import type {
  BranchId,
  GroomingPackageId,
  LbsSimulationPointId,
  ServiceMethod,
  WeightCategory,
} from '@/types';

const STEP_TITLES = [
  'Langkah 1 dari 3 · Jadwal & Cabang',
  'Langkah 2 dari 3 · Profil Kucing & LBS',
  'Langkah 3 dari 3 · Kontak & Ringkasan',
] as const;

/**
 * Merender form reservasi guest 3 langkah lengkap dengan proteksi libur Jumat dan anti double-submit.
 * @returns Tampilan SCR-02 yang aksesibel.
 */
export default function CustomerBookingScreen() {
  const params = useLocalSearchParams<{
    packageId?: string;
    weightCategory?: string;
    branchId?: string;
    serviceMethod?: string;
    simulationId?: string;
  }>();

  const initialParams = useMemo(
    () => ({
      initialPackageId: params.packageId as GroomingPackageId | undefined,
      initialWeightCategory: params.weightCategory as WeightCategory | undefined,
      initialBranchId: params.branchId as BranchId | undefined,
      initialServiceMethod: params.serviceMethod as ServiceMethod | undefined,
      initialSimulationId: params.simulationId as LbsSimulationPointId | undefined,
    }),
    [params.branchId, params.packageId, params.serviceMethod, params.simulationId, params.weightCategory]
  );

  const handleCreated = useCallback((code: string) => {
    router.replace({ pathname: '/(customer)/tracking', params: { code } });
  }, []);

  const form = useGuestBookingForm(handleCreated, initialParams);
  const progressWidth = `${(form.step / 3) * 100}%` as const;

  return (
    <SafeAreaView style={commonStyles.screen} edges={['top']}>
      <KeyboardAvoidingView
        style={commonStyles.flexContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={commonStyles.topbar}>
          <View style={commonStyles.topbarTitleGroup}>
            <Text style={commonStyles.topbarTitle} accessibilityRole="header" allowFontScaling>
              Reservasi
            </Text>
            <Text style={commonStyles.topbarSubtitle} allowFontScaling>
              {STEP_TITLES[form.step - 1]}
            </Text>
          </View>
          <Pressable
            onPress={form.resetForm}
            disabled={form.isSubmitting}
            accessibilityRole="button"
            accessibilityLabel="Atur ulang formulir reservasi"
            style={commonStyles.circleIconBtn}>
            <Ionicons name="refresh" size={18} color={COLORS.textPrimary} />
          </Pressable>
        </View>

        <View style={customerStyles.stepProgressTrack}>
          <View style={[customerStyles.stepProgressFill, { width: progressWidth }]} />
        </View>

        <ScrollView
          contentContainerStyle={commonStyles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {form.fridayBlocked ? (
            <View style={customerStyles.errorBox} accessibilityLiveRegion="polite" accessibilityRole="alert">
              <Ionicons name="warning-outline" size={18} color={COLORS.status.dangerText} />
              <Text style={customerStyles.errorText} allowFontScaling>
                Hari Jumat libur untuk grooming dan kurir. Pilih tanggal lain untuk melanjutkan.
              </Text>
            </View>
          ) : null}

          {form.errorMessage ? (
            <View style={customerStyles.warnBox} accessibilityLiveRegion="polite" accessibilityRole="alert">
              <Ionicons name="alert-circle-outline" size={18} color={COLORS.status.warningText} />
              <Text style={customerStyles.warnText} allowFontScaling>
                {form.errorMessage}
              </Text>
            </View>
          ) : null}

          {form.step === 1 ? (
            <BookingStepSchedule
              branchId={form.branchId}
              onBranchChange={form.setBranchId}
              serviceMethod={form.serviceMethod}
              onServiceMethodChange={form.setServiceMethod}
              upcomingDates={form.upcomingDates}
              bookingDate={form.bookingDate}
              onBookingDateChange={form.setBookingDate}
              timeSlot={form.timeSlot}
              onTimeSlotChange={form.setTimeSlot}
              disabled={form.isSubmitting}
            />
          ) : null}

          {form.step === 2 ? (
            <BookingStepCatProfile
              catName={form.catName}
              onCatNameChange={form.setCatName}
              weightKg={form.weightKg}
              onWeightKgChange={form.setWeightKg}
              weightCategory={form.weightCategory}
              packagePrice={form.packagePrice}
              packageId={form.packageId}
              onPackageChange={form.setPackageId}
              temperament={form.temperament}
              onTemperamentChange={form.setTemperament}
              serviceMethod={form.serviceMethod}
              simulationId={form.simulationId}
              onSimulationChange={form.setSimulationId}
              distanceKm={form.distanceKm}
              deliveryFee={form.deliveryFee}
              disabled={form.isSubmitting}
            />
          ) : null}

          {form.step === 3 ? (
            <BookingStepContact
              customerName={form.customerName}
              onCustomerNameChange={form.setCustomerName}
              customerPhone={form.customerPhone}
              onCustomerPhoneChange={form.setCustomerPhone}
              catName={form.catName}
              weightKg={form.weightKg}
              weightCategory={form.weightCategory}
              packageId={form.packageId}
              serviceMethod={form.serviceMethod}
              bookingDate={form.bookingDate}
              timeSlot={form.timeSlot}
              branchName={form.branchName}
              distanceKm={form.distanceKm}
              packagePrice={form.packagePrice}
              deliveryFee={form.deliveryFee}
              totalPrice={form.totalPrice}
              isLocationLoading={form.isLocationLoading}
              locationError={form.locationError}
              isFallback={form.isFallback}
              isSubmitting={form.isSubmitting}
              onSubmit={form.submitBooking}
            />
          ) : null}

          <View style={customerStyles.row}>
            {form.step > 1 ? (
              <View style={{ flex: 0.45 }}>
                <AppButton
                  label="Kembali"
                  variant="outline"
                  onPress={form.goBack}
                  disabled={form.isSubmitting}
                  accessibilityLabel="Kembali ke langkah sebelumnya"
                />
              </View>
            ) : null}
            {form.step < 3 ? (
              <View style={{ flex: 1 }}>
                <AppButton
                  label="Lanjut"
                  variant="dark"
                  rightIcon="arrow-forward"
                  onPress={form.goNext}
                  disabled={form.isSubmitting}
                  accessibilityLabel="Lanjut ke langkah berikutnya"
                />
              </View>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
