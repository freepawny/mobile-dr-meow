/**
 * @file Layar SCR-03 (Lacak Booking & Bukti Layanan) dengan timeline 4 orb bercahaya (Ref 05).
 * @layer App
 */

import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/common/AppButton';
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
  const hasTemp = typeof booking?.temperatureC === 'number';
  const tempOk = booking?.isTempNormal ?? true;

  return (
    <SafeAreaView style={commonStyles.screen} edges={['top']}>
      <KeyboardAvoidingView
        style={commonStyles.flexContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={commonStyles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={[commonStyles.topbar, { paddingHorizontal: 0, paddingBottom: 4 }]}>
            <View style={commonStyles.topbarTitleGroup}>
              <Text style={commonStyles.topbarTitle} accessibilityRole="header" allowFontScaling>
                Lacak Booking
              </Text>
              <Text style={commonStyles.topbarSubtitle} allowFontScaling>
                Pantau progres grooming &amp; hasil skrining
              </Text>
            </View>
            {booking ? (
              <Pressable
                onPress={refreshBooking}
                disabled={isLoading}
                accessibilityRole="button"
                accessibilityLabel="Muat ulang status booking"
                style={commonStyles.circleIconBtn}>
                <Ionicons name="refresh" size={18} color={COLORS.textPrimary} />
              </Pressable>
            ) : null}
          </View>

          <View style={customerStyles.searchPillBar}>
            <Ionicons name="search" size={18} color={COLORS.textMuted} />
            <TextInput
              style={customerStyles.searchInput}
              value={codeInput}
              onChangeText={setCodeInput}
              placeholder="DMW-XXXXXXXX"
              placeholderTextColor={COLORS.textMuted}
              autoCapitalize="characters"
              editable={!isLoading}
              accessibilityLabel="Kode booking"
            />
            <AppButton
              label="Cari"
              variant="dark"
              onPress={searchBooking}
              loading={isLoading}
              accessibilityLabel="Cari booking berdasarkan kode"
            />
          </View>

          {errorMessage ? (
            <View
              accessible
              style={customerStyles.errorBox}
              accessibilityRole="alert"
              accessibilityLiveRegion="polite">
              <Ionicons name="alert-circle-outline" size={18} color={COLORS.status.dangerText} />
              <Text style={customerStyles.errorText} allowFontScaling>
                {errorMessage}
              </Text>
            </View>
          ) : null}

          {isLoading ? (
            <ActivityIndicator color={COLORS.primary} accessibilityLabel="Memuat status booking" />
          ) : null}

          {booking ? (
            <>
              <TrackingSummary
                booking={booking}
                branchName={branch?.name ?? booking.branchId}
              />

              <TrackingProgress
                catName={booking.catName}
                currentStatus={booking.groomingStatus}
                dispatchStatus={booking.dispatchStatus}
              />

              {hasTemp ? (
                <View style={customerStyles.readoutGrid}>
                  <View style={customerStyles.readoutTile}>
                    <Text style={customerStyles.readoutLbl}>Suhu Tubuh</Text>
                    <Text style={customerStyles.readoutVal} allowFontScaling>
                      {booking.temperatureC?.toFixed(1)}°C
                    </Text>
                    <Text
                      style={[
                        customerStyles.readoutSub,
                        { color: tempOk ? COLORS.status.normalText : COLORS.status.warningText },
                      ]}>
                      {tempOk ? 'Normal (37.8–39.2)' : 'Perlu Perhatian'}
                    </Text>
                  </View>
                  <View style={customerStyles.readoutTile}>
                    <Text style={customerStyles.readoutLbl}>Cabang</Text>
                    <Text style={customerStyles.readoutVal} allowFontScaling>
                      {(branch?.name ?? booking.branchId).replace('Cabang ', '')}
                    </Text>
                    <Text style={customerStyles.readoutSub}>{booking.timeSlot} WIB</Text>
                  </View>
                </View>
              ) : null}

              {booking.photoSignedUrl ? (
                <View style={commonStyles.card}>
                  <View style={customerStyles.priceRow}>
                    <Text style={[commonStyles.sectionTitle, { fontSize: 15 }]} allowFontScaling>
                      Foto Bukti Layanan
                    </Text>
                    <View style={[commonStyles.pill, commonStyles.pillOk]}>
                      <Text style={commonStyles.pillTextOk}>Tersedia</Text>
                    </View>
                  </View>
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
                  <Text style={[commonStyles.sectionTitle, { fontSize: 15 }]} allowFontScaling>
                    Hubungi {branch.name}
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
            </>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
