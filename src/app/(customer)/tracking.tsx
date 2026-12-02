/**
 * @file Layar SCR-03 (Tracking Status & Bukti Layanan) untuk Customer/Guest.
 * @layer App
 */

import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Image, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/common/AppButton';
import { AppTextInput } from '@/components/common/AppTextInput';
import { BranchContactActions } from '@/components/customer/BranchContactActions';
import { TrackingProgress } from '@/components/customer/TrackingProgress';
import { TrackingSummary } from '@/components/customer/TrackingSummary';
import { BRANCHES } from '@/constants/businessRules';
import { getBookingByCode } from '@/services/bookingService';
import { notifyBookingStatusChanged } from '@/services/notificationService';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';
import type { BookingResponseDTO, BookingStatus } from '@/types';

/**
 * Layar konfirmasi pasca-booking sekaligus live tracking berbasis booking_code.
 * @returns Tampilan SCR-03 yang aksesibel.
 */
export default function CustomerTrackingScreen() {
  const params = useLocalSearchParams<{ code?: string }>();
  const initialCode = typeof params.code === 'string' ? params.code.trim().toUpperCase() : '';
  const [codeInput, setCodeInput] = useState(initialCode);
  const [booking, setBooking] = useState<BookingResponseDTO | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const lastStatusRef = useRef<BookingStatus | undefined>(undefined);
  const activeCodeRef = useRef<string>(initialCode);
  const isMountedRef = useRef(true);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  const loadBooking = useCallback(async (code: string) => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      setErrorMessage('Masukkan kode booking terlebih dahulu.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    setErrorMessage(null);

    const result = await getBookingByCode(normalized, controller.signal);
    if (!isMountedRef.current || controller.signal.aborted) {
      return;
    }
    setIsLoading(false);

    if (!result.ok) {
      setBooking(null);
      setErrorMessage(result.error.message);
      return;
    }

    const isSameBooking = activeCodeRef.current === result.data.bookingCode;
    if (
      isSameBooking &&
      lastStatusRef.current &&
      lastStatusRef.current !== result.data.groomingStatus
    ) {
      await notifyBookingStatusChanged(result.data, lastStatusRef.current);
    }
    lastStatusRef.current = result.data.groomingStatus;
    activeCodeRef.current = result.data.bookingCode;
    setBooking(result.data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (activeCodeRef.current) {
        void loadBooking(activeCodeRef.current);
      }
    }, [loadBooking])
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && activeCodeRef.current) {
        void loadBooking(activeCodeRef.current);
      }
    });
    return () => subscription.remove();
  }, [loadBooking]);

  const branch = booking ? BRANCHES[booking.branchId] : null;

  return (
    <SafeAreaView style={commonStyles.screen} edges={['bottom']}>
      <ScrollView contentContainerStyle={commonStyles.scrollContent}>
        <View style={commonStyles.card}>
          <Text style={commonStyles.title} accessibilityRole="header">
            Lacak Booking
          </Text>
          <Text style={commonStyles.secondaryText}>
            Masukkan kode booking untuk melihat progres grooming dan bukti layanan.
          </Text>
          <AppTextInput
            label="Kode Booking"
            value={codeInput}
            onChangeText={setCodeInput}
            placeholder="MW-XXXXXXXX"
            autoCapitalize="characters"
            editable={!isLoading}
            accessibilityLabel="Kode booking"
          />
          <AppButton
            label="Cari Booking"
            onPress={() => void loadBooking(codeInput)}
            loading={isLoading}
            accessibilityLabel="Cari booking berdasarkan kode"
          />
          {errorMessage ? (
            <View style={customerStyles.errorBox} accessibilityLiveRegion="polite">
              <Text style={customerStyles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}
        </View>

        {isLoading ? <ActivityIndicator accessibilityLabel="Memuat status booking" /> : null}

        {booking ? (
          <>
            <TrackingSummary
              booking={booking}
              branchName={branch?.name ?? booking.branchId}
            />

            <TrackingProgress currentStatus={booking.groomingStatus} />

            {typeof booking.temperatureC === 'number' ? (
              <View style={commonStyles.card}>
                <Text style={commonStyles.sectionTitle} accessibilityRole="header">
                  Skrining Vital
                </Text>
                <Text style={commonStyles.bodyText}>
                  Suhu: {booking.temperatureC} °C ({booking.isTempNormal ? 'Normal' : 'Perlu Perhatian'})
                </Text>
              </View>
            ) : null}

            {booking.photoSignedUrl ? (
              <View style={commonStyles.card}>
                <Text style={commonStyles.sectionTitle} accessibilityRole="header">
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
                <Text style={commonStyles.sectionTitle} accessibilityRole="header">
                  Hubungi Cabang
                </Text>
                <Text style={commonStyles.bodyText}>{branch.name}</Text>
                <Text style={commonStyles.secondaryText}>{branch.phone}</Text>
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
              onPress={() => void loadBooking(booking.bookingCode)}
              accessibilityLabel="Muat ulang status booking"
            />
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
