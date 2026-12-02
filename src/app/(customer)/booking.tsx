/**
 * @file Layar SCR-02 (Form Reservasi & Kalkulator LBS) untuk Customer/Guest.
 * @layer App
 */

import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BRANCHES, DEFAULT_FALLBACK_COORDS, PACKAGE_PRICES, TIME_SLOTS } from '@/constants/businessRules';
import { useLocation } from '@/hooks/useLocation';
import { createGuestBooking } from '@/services/bookingService';
import { notifyBookingCreated } from '@/services/notificationService';
import { customerStyles } from '@/styles/customerStyles';
import { commonStyles } from '@/styles/commonStyles';
import type {
  BranchId,
  CatTemperament,
  CreateBookingRequestDTO,
  GroomingPackageId,
  ServiceMethod,
  WeightCategory,
} from '@/types';
import { calculateDeliveryFee, calculateDistanceKm, isFridayBlocked } from '@/utils/businessLogic';

interface ChoiceOption<T extends string> {
  value: T;
  label: string;
}

const SERVICE_METHODS: ChoiceOption<ServiceMethod>[] = [
  { value: 'drop_off', label: 'Antar Sendiri (Drop Off)' },
  { value: 'on_site', label: 'On Site (Datang ke Cabang)' },
  { value: 'pick_up_delivery', label: 'Antar-Jemput Kurir' },
  { value: 'house_call', label: 'House Call' },
];

const PACKAGE_LABELS: Record<GroomingPackageId, string> = {
  komplit: 'Grooming Komplit',
  hair_skin: 'Hair & Skin',
  sensitive_skin: 'Sensitive Skin',
};

const WEIGHT_LABELS: Record<WeightCategory, string> = {
  XS: 'XS < 1,5 kg',
  S: 'S < 2 kg',
  M_L: 'M/L 2 - 5 kg',
  XL: 'XL > 5 kg',
};

const TEMPERAMENT_OPTIONS: ChoiceOption<CatTemperament>[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'anxious', label: 'Cemas' },
  { value: 'aggressive', label: 'Agresif' },
];

const BRANCH_OPTIONS: ChoiceOption<BranchId>[] = (Object.keys(BRANCHES) as BranchId[]).map((id) => ({
  value: id,
  label: BRANCHES[id].name,
}));

const TIME_SLOT_OPTIONS: ChoiceOption<string>[] = TIME_SLOTS.map((slot) => ({
  value: slot,
  label: slot,
}));

const WEIGHT_OPTIONS: ChoiceOption<WeightCategory>[] = (
  Object.keys(WEIGHT_LABELS) as WeightCategory[]
).map((value) => ({ value, label: WEIGHT_LABELS[value] }));

/**
 * Menampilkan sekelompok tombol pilihan tunggal yang aksesibel.
 * @param props Judul, opsi, nilai terpilih, dan callback perubahan nilai.
 * @returns Deretan tombol pilihan.
 */
function ChoiceGroup<T extends string>({
  title,
  options,
  selected,
  onSelect,
}: {
  title: string;
  options: ChoiceOption<T>[];
  selected: T;
  onSelect: (value: T) => void;
}) {
  return (
    <View style={customerStyles.section}>
      <Text style={commonStyles.bodyText}>{title}</Text>
      <View style={customerStyles.row}>
        {options.map((option) => {
          const isSelected = option.value === selected;
          return (
            <Pressable
              key={option.value}
              style={[customerStyles.chip, isSelected && customerStyles.chipActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`Pilih ${option.label}`}
              onPress={() => onSelect(option.value)}>
              <Text style={customerStyles.chipText}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/**
 * Layar reservasi guest dengan 3 langkah, validasi Jumat, dan kalkulasi ongkir LBS.
 * @returns Tampilan SCR-02 yang aksesibel.
 */
export default function CustomerBookingScreen() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [branchId, setBranchId] = useState<BranchId>('sukun');
  const [serviceMethod, setServiceMethod] = useState<ServiceMethod>('drop_off');
  const [bookingDate, setBookingDate] = useState('');
  const [timeSlot, setTimeSlot] = useState<string>(TIME_SLOTS[0]);
  const [catName, setCatName] = useState('');
  const [weightCategory, setWeightCategory] = useState<WeightCategory>('S');
  const [packageId, setPackageId] = useState<GroomingPackageId>('komplit');
  const [temperament, setTemperament] = useState<CatTemperament>('normal');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { coordinates, isLoading: isLocationLoading, errorMessage: locationError, isFallback } =
    useLocation();

  const branch = BRANCHES[branchId];
  const effectiveCoordinates = coordinates ?? DEFAULT_FALLBACK_COORDS;
  const distanceKm = useMemo(
    () => calculateDistanceKm(effectiveCoordinates, branch.coordinates),
    [effectiveCoordinates, branch.coordinates]
  );
  const needsCourier = serviceMethod === 'pick_up_delivery' || serviceMethod === 'house_call';
  const deliveryFee = needsCourier ? calculateDeliveryFee(distanceKm) : 0;
  const packagePrice = PACKAGE_PRICES[packageId][weightCategory];
  const totalPrice = packagePrice + deliveryFee;
  const fridayBlocked = bookingDate.length > 0 && isFridayBlocked(bookingDate);

  const goNext = useCallback(() => {
    setErrorMessage(null);
    if (step === 1) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(bookingDate) || Number.isNaN(new Date(bookingDate).getTime())) {
        setErrorMessage('Tanggal booking wajib diisi dengan format YYYY-MM-DD yang valid.');
        return;
      }
      if (fridayBlocked) {
        setErrorMessage('Layanan grooming dan kurir libur setiap hari Jumat.');
        return;
      }
      setStep(2);
      return;
    }
    if (!catName.trim()) {
      setErrorMessage('Nama kucing wajib diisi.');
      return;
    }
    setStep(3);
  }, [step, bookingDate, fridayBlocked, catName]);

  const submitBooking = useCallback(async () => {
    setErrorMessage(null);
    if (!customerName.trim() || customerPhone.replace(/\D/g, '').length < 10) {
      setErrorMessage('Nama pemilik dan nomor WhatsApp yang valid wajib diisi.');
      return;
    }
    if (fridayBlocked) {
      setErrorMessage('Tanggal Jumat tidak dapat dipilih untuk grooming/kurir.');
      return;
    }

    const payload: CreateBookingRequestDTO = {
      branchId,
      serviceMethod,
      packageId,
      weightCategory,
      catName: catName.trim(),
      temperament,
      bookingDate,
      timeSlot,
      customerName: customerName.trim(),
      customerPhone: customerPhone.replace(/\D/g, ''),
      pickupCoordinates: needsCourier ? effectiveCoordinates : undefined,
      deliveryFee,
      totalPrice,
    };

    setIsSubmitting(true);
    const result = await createGuestBooking(payload);
    if (!result.ok) {
      setErrorMessage(result.error.message);
      setIsSubmitting(false);
      return;
    }

    await notifyBookingCreated(result.data);
    setIsSubmitting(false);
    router.replace({ pathname: '/(customer)/tracking', params: { code: result.data.bookingCode } });
  }, [
    branchId,
    serviceMethod,
    packageId,
    weightCategory,
    catName,
    temperament,
    bookingDate,
    timeSlot,
    customerName,
    customerPhone,
    needsCourier,
    effectiveCoordinates,
    deliveryFee,
    totalPrice,
    fridayBlocked,
  ]);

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
            <Text style={commonStyles.secondaryText}>Langkah {step} dari 3</Text>
            {errorMessage ? (
              <View style={customerStyles.errorBox} accessibilityLiveRegion="polite">
                <Text style={customerStyles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}
            {fridayBlocked ? (
              <View style={customerStyles.errorBox} accessibilityLiveRegion="polite">
                <Text style={customerStyles.errorText}>Hari Jumat libur untuk grooming dan kurir.</Text>
              </View>
            ) : null}
          </View>

          {step === 1 ? (
            <View style={commonStyles.card}>
              <Text style={commonStyles.sectionTitle} accessibilityRole="header">
                Cabang & Jadwal
              </Text>
              <ChoiceGroup title="Cabang" options={BRANCH_OPTIONS} selected={branchId} onSelect={setBranchId} />
              <ChoiceGroup
                title="Metode Layanan"
                options={SERVICE_METHODS}
                selected={serviceMethod}
                onSelect={setServiceMethod}
              />
              <Text style={commonStyles.bodyText}>Tanggal Booking (YYYY-MM-DD)</Text>
              <TextInput
                style={customerStyles.input}
                value={bookingDate}
                onChangeText={setBookingDate}
                placeholder="2026-12-05"
                autoCapitalize="none"
                accessibilityLabel="Tanggal booking format tahun-bulan-hari"
              />
              <ChoiceGroup title="Slot Waktu" options={TIME_SLOT_OPTIONS} selected={timeSlot} onSelect={setTimeSlot} />
            </View>
          ) : null}

          {step === 2 ? (
            <View style={commonStyles.card}>
              <Text style={commonStyles.sectionTitle} accessibilityRole="header">
                Profil Kucing & Paket
              </Text>
              <TextInput
                style={customerStyles.input}
                value={catName}
                onChangeText={setCatName}
                placeholder="Nama kucing"
                accessibilityLabel="Nama kucing"
              />
              <ChoiceGroup
                title="Kategori Bobot"
                options={WEIGHT_OPTIONS}
                selected={weightCategory}
                onSelect={setWeightCategory}
              />
              <ChoiceGroup
                title="Paket"
                options={(Object.keys(PACKAGE_LABELS) as GroomingPackageId[]).map((id) => ({
                  value: id,
                  label: `${PACKAGE_LABELS[id]} — Rp ${PACKAGE_PRICES[id][weightCategory].toLocaleString('id-ID')}`,
                }))}
                selected={packageId}
                onSelect={setPackageId}
              />
              <ChoiceGroup
                title="Temperamen"
                options={TEMPERAMENT_OPTIONS}
                selected={temperament}
                onSelect={setTemperament}
              />
              <Text style={commonStyles.secondaryText}>
                Estimasi ongkir LBS: Rp {deliveryFee.toLocaleString('id-ID')} ({distanceKm} km)
              </Text>
            </View>
          ) : null}

          {step === 3 ? (
            <View style={commonStyles.card}>
              <Text style={commonStyles.sectionTitle} accessibilityRole="header">
                Kontak & Ringkasan
              </Text>
              <TextInput
                style={customerStyles.input}
                value={customerName}
                onChangeText={setCustomerName}
                placeholder="Nama pemilik"
                accessibilityLabel="Nama pemilik kucing"
              />
              <TextInput
                style={customerStyles.input}
                value={customerPhone}
                onChangeText={setCustomerPhone}
                placeholder="08xxxxxxxxxx"
                keyboardType="phone-pad"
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
                Jarak ke {branch.name}: {distanceKm} km
              </Text>
              <Text style={commonStyles.bodyText}>
                Paket: Rp {packagePrice.toLocaleString('id-ID')}
              </Text>
              <Text style={commonStyles.bodyText}>
                Ongkir: Rp {deliveryFee.toLocaleString('id-ID')}
              </Text>
              <Text style={commonStyles.sectionTitle}>
                Total: Rp {totalPrice.toLocaleString('id-ID')}
              </Text>
              <Pressable
                style={commonStyles.primaryButton}
                accessibilityRole="button"
                accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}
                accessibilityLabel="Kirim reservasi grooming"
                disabled={isSubmitting}
                onPress={() => void submitBooking()}>
                <Text style={commonStyles.primaryButtonText}>
                  {isSubmitting ? 'Mengirim...' : 'Kirim Reservasi'}
                </Text>
              </Pressable>
            </View>
          ) : null}

          <View style={customerStyles.row}>
            {step > 1 ? (
              <Pressable
                style={commonStyles.outlineButton}
                accessibilityRole="button"
                accessibilityLabel="Kembali ke langkah sebelumnya"
                onPress={() => setStep((prev) => (prev === 3 ? 2 : 1))}>
                <Text style={commonStyles.outlineButtonText}>Kembali</Text>
              </Pressable>
            ) : null}
            {step < 3 ? (
              <Pressable
                style={commonStyles.primaryButton}
                accessibilityRole="button"
                accessibilityLabel="Lanjut ke langkah berikutnya"
                onPress={goNext}>
                <Text style={commonStyles.primaryButtonText}>Lanjut</Text>
              </Pressable>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
