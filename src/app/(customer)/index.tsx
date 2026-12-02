/**
 * @file Layar SCR-01 (Home & Katalog Layanan) untuk Customer/Guest.
 * @layer App
 */

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/common/AppButton';
import { BranchContactActions } from '@/components/customer/BranchContactActions';
import {
  PACKAGE_LABELS,
  WEIGHT_LABELS,
  WEIGHT_OPTIONS,
} from '@/constants/customerOptions';
import { BRANCHES, PACKAGE_PRICES, TIME_SLOTS } from '@/constants/businessRules';
import { getLastBookingCode } from '@/services/bookingService';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';
import type { GroomingPackageId } from '@/types';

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
            <AppButton
              label="Lihat Status"
              onPress={() =>
                router.push({
                  pathname: '/(customer)/tracking',
                  params: { code: lastBookingCode },
                })
              }
              accessibilityLabel={`Lacak booking terakhir ${lastBookingCode}`}
            />
          </View>
        ) : null}

        <View style={commonStyles.card}>
          <Text style={commonStyles.sectionTitle} accessibilityRole="header">
            Katalog Paket Grooming
          </Text>
          {(Object.keys(PACKAGE_LABELS) as GroomingPackageId[]).map((packageId) => (
            <View key={packageId} style={customerStyles.section}>
              <Text style={commonStyles.bodyText}>{PACKAGE_LABELS[packageId]}</Text>
              {WEIGHT_OPTIONS.map((weight) => (
                <Text key={weight.value} style={commonStyles.secondaryText}>
                  {WEIGHT_LABELS[weight.value]} — Rp{' '}
                  {PACKAGE_PRICES[packageId][weight.value].toLocaleString('id-ID')}
                </Text>
              ))}
            </View>
          ))}
        </View>

        <View style={commonStyles.card}>
          <Text style={commonStyles.sectionTitle} accessibilityRole="header">
            Cabang Operasional
          </Text>
          {Object.values(BRANCHES).map((branch) => (
            <View key={branch.id} style={customerStyles.section}>
              <Text style={commonStyles.bodyText}>{branch.name}</Text>
              <Text style={commonStyles.secondaryText}>{branch.address}</Text>
              <Text style={commonStyles.secondaryText}>{branch.phone}</Text>
              <BranchContactActions
                branchName={branch.name}
                phone={branch.phone}
                whatsappText={`Halo ${branch.name}, saya ingin bertanya tentang layanan DR. MEOWW.`}
              />
            </View>
          ))}
        </View>

        <View style={commonStyles.card}>
          <Text style={commonStyles.sectionTitle} accessibilityRole="header">
            Reservasi
          </Text>
          <Text style={commonStyles.secondaryText}>
            Slot tersedia: {TIME_SLOTS.length} pilihan waktu (libur Jumat).
          </Text>
          <AppButton
            label="Buat Reservasi"
            onPress={() => router.push('/(customer)/booking')}
            accessibilityLabel="Buat reservasi grooming baru"
          />
          <AppButton
            label="Lacak Booking"
            variant="outline"
            onPress={() => router.push('/(customer)/tracking')}
            accessibilityLabel="Lacak booking dengan kode"
          />
        </View>

        <AppButton
          label="Portal Internal (Driver / Staf)"
          variant="outline"
          onPress={() => router.push('/(internal)/login')}
          accessibilityLabel="Buka portal masuk driver dan staf klinik"
        />
      </ScrollView>
    </SafeAreaView>
  );
}
