/**
 * @file Hook state dan alur form reservasi guest 3 langkah (date strip, wheel slot, dial bobot, LBS).
 * @layer Hooks
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BRANCHES,
  DEFAULT_FALLBACK_COORDS,
  PACKAGE_PRICES,
  TIME_SLOTS,
} from '@/constants/businessRules';
import { UPCOMING_DATE_COUNT, WEIGHT_DIAL_CONFIG } from '@/constants/customerOptions';
import { useLocation } from '@/hooks/useLocation';
import { createGuestBooking } from '@/services/bookingService';
import { notifyBookingCreated } from '@/services/notificationService';
import type {
  BranchId,
  CatTemperament,
  CreateBookingRequestDTO,
  GroomingPackageId,
  LbsSimulationPointId,
  ServiceMethod,
  UpcomingDateOption,
  WeightCategory,
} from '@/types';
import {
  buildUpcomingBookingDates,
  calculateDeliveryFee,
  calculateDistanceKm,
  categoryToDefaultWeightKg,
  isFridayBlocked,
  weightKgToCategory,
} from '@/utils/businessLogic';
import {
  isCustomerPhoneValid,
  isValidBookingDate,
  normalizeCustomerPhone,
} from '@/utils/customerBooking';

/** Parameter awal opsional ketika form booking dibuka dari Katalog atau sheet LBS. */
export interface GuestBookingInitialParams {
  initialPackageId?: GroomingPackageId;
  initialWeightCategory?: WeightCategory;
  initialBranchId?: BranchId;
  initialServiceMethod?: ServiceMethod;
  initialSimulationId?: LbsSimulationPointId;
}

/** Kontrak nilai dan aksi yang dikonsumsi layar form reservasi guest (SCR-02). */
export interface GuestBookingForm {
  step: 1 | 2 | 3;
  branchId: BranchId;
  serviceMethod: ServiceMethod;
  bookingDate: string;
  timeSlot: string;
  catName: string;
  weightKg: number;
  weightCategory: WeightCategory;
  packageId: GroomingPackageId;
  temperament: CatTemperament;
  customerName: string;
  customerPhone: string;
  upcomingDates: UpcomingDateOption[];
  setBranchId: (value: BranchId) => void;
  setServiceMethod: (value: ServiceMethod) => void;
  setBookingDate: (value: string) => void;
  setTimeSlot: (value: string) => void;
  setCatName: (value: string) => void;
  setWeightKg: (value: number) => void;
  setWeightCategory: (value: WeightCategory) => void;
  setPackageId: (value: GroomingPackageId) => void;
  setTemperament: (value: CatTemperament) => void;
  setCustomerName: (value: string) => void;
  setCustomerPhone: (value: string) => void;
  simulationId: LbsSimulationPointId;
  setSimulationId: (value: LbsSimulationPointId) => void;
  isSubmitting: boolean;
  errorMessage: string | null;
  fridayBlocked: boolean;
  branchName: string;
  distanceKm: number;
  deliveryFee: number;
  packagePrice: number;
  totalPrice: number;
  isLocationLoading: boolean;
  locationError: string | null;
  isFallback: boolean;
  goNext: () => void;
  goBack: () => void;
  resetForm: () => void;
  submitBooking: () => void;
}

/**
 * Mengelola seluruh state, validasi, kalkulasi ongkir LBS, dan pengiriman booking guest.
 * @param onCreated Callback yang dipanggil dengan kode booking setelah reservasi berhasil.
 * @param initial Nilai awal opsional dari navigasi Katalog atau sheet kalkulator LBS.
 * @returns Nilai form, status, dan aksi yang siap dipakai layar SCR-02.
 */
export function useGuestBookingForm(
  onCreated: (bookingCode: string) => void,
  initial?: GuestBookingInitialParams
): GuestBookingForm {
  const upcomingDates = useMemo(() => buildUpcomingBookingDates(new Date(), UPCOMING_DATE_COUNT), []);
  const firstOpenDate = useMemo(
    () => upcomingDates.find((d) => !d.isFriday)?.iso ?? upcomingDates[0]?.iso ?? '',
    [upcomingDates]
  );

  const initialWeight = initial?.initialWeightCategory
    ? categoryToDefaultWeightKg(initial.initialWeightCategory)
    : WEIGHT_DIAL_CONFIG.DEFAULT_KG;

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [branchId, setBranchId] = useState<BranchId>(initial?.initialBranchId ?? 'sukun');
  const [serviceMethod, setServiceMethod] = useState<ServiceMethod>(
    initial?.initialServiceMethod ?? 'drop_off'
  );
  const [bookingDate, setBookingDate] = useState<string>(firstOpenDate);
  const [timeSlot, setTimeSlot] = useState<string>(TIME_SLOTS[2] ?? TIME_SLOTS[0]);
  const [catName, setCatName] = useState('');
  const [weightKg, setWeightKgState] = useState<number>(initialWeight);
  const [packageId, setPackageId] = useState<GroomingPackageId>(
    initial?.initialPackageId ?? 'komplit'
  );
  const [temperament, setTemperament] = useState<CatTemperament>('normal');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [simulationId, setSimulationId] = useState<LbsSimulationPointId>(
    initial?.initialSimulationId ?? 'gps'
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const abortRef = useRef<AbortController | null>(null);

  const {
    coordinates,
    isLoading: isLocationLoading,
    errorMessage: locationError,
    isFallback,
  } = useLocation(branchId, simulationId);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  const weightCategory = useMemo(() => weightKgToCategory(weightKg), [weightKg]);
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

  const setWeightKg = useCallback((value: number) => {
    const clamped = Math.min(WEIGHT_DIAL_CONFIG.MAX_KG, Math.max(WEIGHT_DIAL_CONFIG.MIN_KG, value));
    setWeightKgState(Number(clamped.toFixed(1)));
  }, []);

  const setWeightCategory = useCallback((category: WeightCategory) => {
    setWeightKgState(categoryToDefaultWeightKg(category));
  }, []);

  const goNext = useCallback(() => {
    setErrorMessage(null);
    if (step === 1) {
      if (!isValidBookingDate(bookingDate)) {
        setErrorMessage('Tanggal booking wajib dipilih dengan format YYYY-MM-DD yang valid.');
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

  const goBack = useCallback(() => {
    setErrorMessage(null);
    setStep((prev) => (prev === 3 ? 2 : 1));
  }, []);

  const resetForm = useCallback(() => {
    setStep(1);
    setBookingDate(firstOpenDate);
    setCatName('');
    setCustomerName('');
    setCustomerPhone('');
    setErrorMessage(null);
  }, [firstOpenDate]);

  const submitBooking = useCallback(() => {
    void (async () => {
      setErrorMessage(null);
      if (!customerName.trim() || !isCustomerPhoneValid(customerPhone)) {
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
        customerPhone: normalizeCustomerPhone(customerPhone),
        pickupCoordinates: needsCourier ? effectiveCoordinates : undefined,
        deliveryFee,
        totalPrice,
      };

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setIsSubmitting(true);

      const result = await createGuestBooking(payload, controller.signal);
      if (!isMountedRef.current || controller.signal.aborted) {
        return;
      }
      if (!result.ok) {
        setErrorMessage(result.error.message);
        setIsSubmitting(false);
        return;
      }

      void notifyBookingCreated(result.data);
      if (!isMountedRef.current) {
        return;
      }
      setIsSubmitting(false);
      onCreated(result.data.bookingCode);
    })();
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
    onCreated,
  ]);

  return {
    step,
    branchId,
    serviceMethod,
    bookingDate,
    timeSlot,
    catName,
    weightKg,
    weightCategory,
    packageId,
    temperament,
    customerName,
    customerPhone,
    upcomingDates,
    setBranchId,
    setServiceMethod,
    setBookingDate,
    setTimeSlot,
    setCatName,
    setWeightKg,
    setWeightCategory,
    setPackageId,
    setTemperament,
    setCustomerName,
    setCustomerPhone,
    simulationId,
    setSimulationId,
    isSubmitting,
    errorMessage,
    fridayBlocked,
    branchName: branch.name,
    distanceKm,
    deliveryFee,
    packagePrice,
    totalPrice,
    isLocationLoading,
    locationError,
    isFallback,
    goNext,
    goBack,
    resetForm,
    submitBooking,
  };
}
