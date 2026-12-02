/**
 * @file Layar SCR-03 (Tracking Status & Bukti Layanan) untuk Customer/Guest.
 * @layer App
 */

import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BRANCHES } from '@/constants/businessRules';
import { getBookingByCode } from '@/services/bookingService';
import { notifyBookingStatusChanged } from '@/services/notificationService';
import { callPhone, openWhatsApp } from '@/services/telephonyService';
import { customerStyles } from '@/styles/customerStyles';
import { commonStyles } from '@/styles/commonStyles';
import type { BookingResponseDTO, BookingStatus } from '@/types';

const STATUS_ORDER: BookingStatus[] = ['waiting', 'bathing', 'drying_finishing', 'ready'];

const STATUS_LABELS: Record<BookingStatus, string> = {
  waiting: 'Menunggu Antrian',
  bathing: 'Sedang Dimandikan',
  drying_finishing: 'Blower / Finishing',
  ready: 'Siap Diambil / Diantar',
};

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

  const loadBooking = useCallback(async (code: string) => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      setErrorMessage('Masukkan kode booking terlebih dahulu.');
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    const result = await getBookingByCode(normalized);
    setIsLoading(false);
    if (!result.ok) {
      setBooking(null);
      setErrorMessage(result.error.message);
      return;
    }
    activeCodeRef.current = result.data.bookingCode;
    setBooking(result.data);
    if (lastStatusRef.current && lastStatusRef.current !== result.data.groomingStatus) {
      await notifyBookingStatusChanged(result.data, lastStatusRef.current);
    }
    lastStatusRef.current = result.data.groomingStatus;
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
  const activeStatusIndex = booking ? STATUS_ORDER.indexOf(booking.groomingStatus) : -1;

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
          <TextInput
            style={customerStyles.input}
            value={codeInput}
            onChangeText={setCodeInput}
            placeholder="DMW-XXXXXXXX"
            autoCapitalize="characters"
            accessibilityLabel="Kode booking"
          />
          <Pressable
            style={commonStyles.primaryButton}
            accessibilityRole="button"
            accessibilityState={{ disabled: isLoading, busy: isLoading }}
            accessibilityLabel="Cari booking berdasarkan kode"
            disabled={isLoading}
            onPress={() => void loadBooking(codeInput)}>
            <Text style={commonStyles.primaryButtonText}>{isLoading ? 'Mencari...' : 'Cari Booking'}</Text>
          </Pressable>
          {errorMessage ? (
            <View style={customerStyles.errorBox} accessibilityLiveRegion="polite">
              <Text style={customerStyles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}
        </View>

        {isLoading ? <ActivityIndicator accessibilityLabel="Memuat status booking" /> : null}

        {booking ? (
          <>
            <View style={commonStyles.card}>
              <Text style={commonStyles.sectionTitle} accessibilityRole="header">
                {booking.catName} — {booking.bookingCode}
              </Text>
              <Text style={commonStyles.bodyText}>Cabang: {branch?.name ?? booking.branchId}</Text>
              <Text style={commonStyles.secondaryText}>
                Jadwal: {booking.bookingDate} / {booking.timeSlot}
              </Text>
              <Text style={commonStyles.secondaryText}>Metode: {booking.serviceMethod}</Text>
              <Text style={commonStyles.bodyText} accessibilityLiveRegion="polite">
                Status: {STATUS_LABELS[booking.groomingStatus]}
              </Text>
              {booking.dispatchStatus ? (
                <Text style={commonStyles.secondaryText}>Logistik: {booking.dispatchStatus}</Text>
              ) : null}
            </View>

            <View style={commonStyles.card}>
              <Text style={commonStyles.sectionTitle} accessibilityRole="header">
                Progres Grooming
              </Text>
              {STATUS_ORDER.map((status, index) => {
                const isActive = index === activeStatusIndex;
                const isDone = index < activeStatusIndex;
                return (
                  <View
                    key={status}
                    style={[customerStyles.infoBox, isActive && customerStyles.chipActive]}
                    accessibilityLabel={`${STATUS_LABELS[status]}${isDone ? ' selesai' : ''}${
                      isActive ? ' sedang berlangsung' : ''
                    }`}>
                    <Text style={commonStyles.bodyText}>
                      {index + 1}. {STATUS_LABELS[status]}
                      {isDone ? ' ✓' : ''}
                      {isActive ? ' •' : ''}
                    </Text>
                  </View>
                );
              })}
            </View>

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
                <View style={customerStyles.row}>
                  <Pressable
                    style={commonStyles.outlineButton}
                    accessibilityRole="button"
                    accessibilityLabel={`Telepon ${branch.name}`}
                    onPress={() => void callPhone(branch.phone)}>
                    <Text style={commonStyles.outlineButtonText}>Telepon</Text>
                  </Pressable>
                  <Pressable
                    style={commonStyles.outlineButton}
                    accessibilityRole="button"
                    accessibilityLabel={`WhatsApp ${branch.name}`}
                    onPress={() =>
                      void openWhatsApp(
                        branch.phone,
                        `Halo ${branch.name}, saya ingin menanyakan booking ${booking.bookingCode}.`
                      )
                    }>
                    <Text style={commonStyles.outlineButtonText}>WhatsApp</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            <Pressable
              style={commonStyles.outlineButton}
              accessibilityRole="button"
              accessibilityLabel="Muat ulang status booking"
              onPress={() => void loadBooking(booking.bookingCode)}>
              <Text style={commonStyles.outlineButtonText}>Muat Ulang Status</Text>
            </Pressable>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
