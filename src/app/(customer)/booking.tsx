/**
 * @file Layar SCR-02 (Form Reservasi & Kalkulator LBS) untuk Customer/Guest.
 * @layer App
 */

import { router } from 'expo-router';
import { useCallback } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/common/AppButton';
import { BookingStepCatProfile } from '@/components/customer/BookingStepCatProfile';
import { BookingStepContact } from '@/components/customer/BookingStepContact';
import { BookingStepSchedule } from '@/components/customer/BookingStepSchedule';
import { useGuestBookingForm } from '@/hooks/useGuestBookingForm';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';

/**
 * Merender form reservasi guest tiga langkah dengan status loading, error, dan anti double-submit.
 * @returns Tampilan SCR-02 yang aksesibel.
 */
export default function CustomerBookingScreen() {
  const handleCreated = useCallback((code: string) => {
    router.replace({ pathname: '/(customer)/tracking', params: { code } });
  }, []);
  const form = useGuestBookingForm(handleCreated);

  return (
    <SafeAreaView style={commonStyles.screen} edges={['bottom']}>
      <KeyboardAvoidingView
        style={commonStyles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={commonStyles.scrollContent}>
          <View style={commonStyles.card}>
            <Text style={commonStyles.title} accessibilityRole="header">
              Reservasi Grooming
            </Text>
            <Text style={commonStyles.secondaryText}>Langkah {form.step} dari 3</Text>
            {form.errorMessage ? (
              <View style={customerStyles.errorBox} accessibilityLiveRegion="polite">
                <Text style={customerStyles.errorText}>{form.errorMessage}</Text>
              </View>
            ) : null}
            {form.fridayBlocked ? (
              <View style={customerStyles.errorBox} accessibilityLiveRegion="polite">
                <Text style={customerStyles.errorText}>Hari Jumat libur untuk grooming dan kurir.</Text>
              </View>
            ) : null}
          </View>

          {form.step === 1 ? (
            <BookingStepSchedule
              branchId={form.branchId}
              onBranchChange={form.setBranchId}
              serviceMethod={form.serviceMethod}
              onServiceMethodChange={form.setServiceMethod}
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
              weightCategory={form.weightCategory}
              onWeightCategoryChange={form.setWeightCategory}
              packageId={form.packageId}
              onPackageChange={form.setPackageId}
              temperament={form.temperament}
              onTemperamentChange={form.setTemperament}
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
              <View style={customerStyles.flexButton}>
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
              <View style={customerStyles.flexButton}>
                <AppButton
                  label="Lanjut"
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
