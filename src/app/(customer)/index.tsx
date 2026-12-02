/**
 * @file Layar SCR-01 (Home & Katalog Layanan) untuk Customer/Guest.
 * @layer App
 */

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BRANCHES, PACKAGE_PRICES, TIME_SLOTS } from '@/constants/businessRules';
import { getLastBookingCode } from '@/services/bookingService';
import { callPhone, openWhatsApp } from '@/services/telephonyService';
import { customerStyles } from '@/styles/customerStyles';
import { commonStyles } from '@/styles/commonStyles';
import type { BranchId, GroomingPackageId, WeightCategory } from '@/types';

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

const BRANCH_IDS: BranchId[] = ['sukun', 'pakis'];

/**
 * Layar beranda publik DR. MEOWW: katalog paket, info cabang, dan pintasan booking.
 * @returns Tampilan SCR-01 berbasis komponen aksesibel React Native.
 */
export default function CustomerHomeScreen() {
  const [lastBookingCode, setLastBookingCode] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      void getLastBookingCode().then((code) => {
        if (isMounted) {
          setLastBookingCode(code);
        }
      });
      return () => {
        isMounted = false;
      };
    }, [])
  );

  const handleCallBranch = useCallback((phone: string) => {
    void callPhone(phone);
  }, []);

  const handleWhatsAppBranch = useCallback((phone: string, name: string) => {
    void openWhatsApp(phone, `Halo ${name}, saya ingin bertanya tentang layanan DR. MEOWW.`);
  }, []);

  return (
    <SafeAreaView style={commonStyles.screen} edges={['bottom']}>
      <ScrollView contentContainerStyle={commonStyles.scrollContent}>
        <View style={commonStyles.card}>
          <Text style={commonStyles.title} accessibilityRole="header">
            DR. MEOWW Mobile
          </Text>
          <Text style={commonStyles.secondaryText}>
            Cat Grooming, Daycare &amp; Health Care Services — Kota Malang (08.00 - 17.00 WIB,
            grooming &amp; kurir libur hari Jumat).
          </Text>
        </View>

        {lastBookingCode ? (
          <View style={commonStyles.card}>
            <Text style={commonStyles.sectionTitle} accessibilityRole="header">
              Lacak Booking Terakhir
            </Text>
            <Text style={commonStyles.bodyText}>Kode: {lastBookingCode}</Text>
            <Pressable
              style={commonStyles.primaryButton}
              accessibilityRole="button"
              accessibilityLabel={`Lacak booking terakhir ${lastBookingCode}`}
              onPress={() => router.push({ pathname: '/(customer)/tracking', params: { code: lastBookingCode } })}>
              <Text style={commonStyles.primaryButtonText}>Lihat Status</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={commonStyles.card}>
          <Text style={commonStyles.sectionTitle} accessibilityRole="header">
            Katalog Paket Grooming
          </Text>
          {(Object.keys(PACKAGE_PRICES) as GroomingPackageId[]).map((packageId) => (
            <View key={packageId} style={customerStyles.section}>
              <Text style={commonStyles.bodyText}>{PACKAGE_LABELS[packageId]}</Text>
              {(Object.keys(WEIGHT_LABELS) as WeightCategory[]).map((weight) => (
                <Text key={weight} style={commonStyles.secondaryText}>
                  {WEIGHT_LABELS[weight]} — Rp {PACKAGE_PRICES[packageId][weight].toLocaleString('id-ID')}
                </Text>
              ))}
            </View>
          ))}
        </View>

        <View style={commonStyles.card}>
          <Text style={commonStyles.sectionTitle} accessibilityRole="header">
            Cabang Operasional
          </Text>
          {BRANCH_IDS.map((branchId) => {
            const branch = BRANCHES[branchId];
            return (
              <View key={branchId} style={customerStyles.section}>
                <Text style={commonStyles.bodyText}>{branch.name}</Text>
                <Text style={commonStyles.secondaryText}>{branch.address}</Text>
                <Text style={commonStyles.secondaryText}>{branch.phone}</Text>
                <View style={customerStyles.row}>
                  <Pressable
                    style={commonStyles.outlineButton}
                    accessibilityRole="button"
                    accessibilityLabel={`Telepon ${branch.name}`}
                    onPress={() => handleCallBranch(branch.phone)}>
                    <Text style={commonStyles.outlineButtonText}>Telepon</Text>
                  </Pressable>
                  <Pressable
                    style={commonStyles.outlineButton}
                    accessibilityRole="button"
                    accessibilityLabel={`WhatsApp ${branch.name}`}
                    onPress={() => handleWhatsAppBranch(branch.phone, branch.name)}>
                    <Text style={commonStyles.outlineButtonText}>WhatsApp</Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>

        <View style={commonStyles.card}>
          <Text style={commonStyles.sectionTitle} accessibilityRole="header">
            Reservasi
          </Text>
          <Text style={commonStyles.secondaryText}>
            Slot tersedia: {TIME_SLOTS.length} pilihan waktu (libur Jumat).
          </Text>
          <Pressable
            style={commonStyles.primaryButton}
            accessibilityRole="button"
            accessibilityLabel="Buat reservasi grooming baru"
            onPress={() => router.push('/(customer)/booking')}>
            <Text style={commonStyles.primaryButtonText}>Buat Reservasi</Text>
          </Pressable>
          <Pressable
            style={commonStyles.outlineButton}
            accessibilityRole="button"
            accessibilityLabel="Lacak booking dengan kode"
            onPress={() => router.push('/(customer)/tracking')}>
            <Text style={commonStyles.outlineButtonText}>Lacak Booking</Text>
          </Pressable>
        </View>

        <Pressable
          style={commonStyles.outlineButton}
          accessibilityRole="button"
          accessibilityLabel="Buka portal masuk driver dan staf klinik"
          onPress={() => router.push('/(internal)/login')}>
          <Text style={commonStyles.outlineButtonText}>Portal Internal (Driver / Staf)</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
