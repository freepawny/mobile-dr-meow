/**
 * @file Hook state dan alur form reservasi guest (validasi, ongkir LBS, dan submit).
 * @layer Hooks
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BRANCHES, DEFAULT_FALLBACK_COORDS, PACKAGE_PRICES, TIME_SLOTS } from '@/constants/businessRules';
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
  WeightCategory,
} from '@/types';
import { calculateDeliveryFee, calculateDistanceKm, isFridayBlocked } from '@/utils/businessLogic';
import {
  isCustomerPhoneValid,
  isValidBookingDate,
  normalizeCustomerPhone,
} from '@/utils/customerBooking';

/** Kontrak nilai dan aksi yang dikonsumsi layar form reservasi guest. */
export interface GuestBookingForm {
  step: 1 | 2 | 3;
  branchId: BranchId;
  serviceMethod: ServiceMethod;
  bookingDate: string;
  timeSlot: string;
  catName: string;
  weightCategory: WeightCategory;
  packageId: GroomingPackageId;
  temperament: CatTemperament;
  customerName: string;
  customerPhone: string;
  setBranchId: (value: BranchId) => void;
  setServiceMethod: (value: ServiceMethod) => void;
  setBookingDate: (value: string) => void;
  setTimeSlot: (value: string) => void;
  setCatName: (value: string) => void;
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
  submitBooking: () => void;
}

/**
 * Mengelola seluruh state, validasi, kalkulasi ongkir, dan pengiriman booking guest.
 * @param onCreated Callback yang dipanggil dengan kode booking setelah reservasi berhasil.
 * @returns Nilai form, status, dan aksi yang siap dipakai layar SCR-02.
 */
export function useGuestBookingForm(onCreated: (bookingCode: string) => void): GuestBookingForm {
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
  const [simulationId, setSimulationId] = useState<LbsSimulationPointId>('gps');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const abortRef = useRef<AbortController | null>(null);

  const { coordinates, isLoading: isLocationLoading, errorMessage: locationError, isFallback } =
    useLocation(branchId, simulationId);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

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
      if (!isValidBookingDate(bookingDate)) {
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

  const goBack = useCallback(() => {
    setErrorMessage(null);
    setStep((prev) => (prev === 3 ? 2 : 1));
  }, []);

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

      // Kirim notifikasi secara background (non-blocking) agar tidak menghambat navigasi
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
    weightCategory,
    packageId,
    temperament,
    customerName,
    customerPhone,
    setBranchId,
    setServiceMethod,
    setBookingDate,
    setTimeSlot,
    setCatName,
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
    submitBooking,
  };
}
