/**
 * @file Layar SCR-01 (Home & Katalog Layanan) untuk Customer/Guest.
 * @layer App
 */

import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/common/AppButton';
import { BranchContactActions } from '@/components/customer/BranchContactActions';
import { BRANCHES, PACKAGE_PRICES, TIME_SLOTS } from '@/constants/businessRules';
import {
  PACKAGE_LABELS,
  WEIGHT_LABELS,
  WEIGHT_OPTIONS,
} from '@/constants/customerOptions';
import { useCustomerHome } from '@/hooks/useCustomerHome';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';
import type { GroomingPackageId } from '@/types';

/**
 * Layar beranda publik DR. MEOWW: katalog paket, info cabang, dan pintasan booking.
 * @returns Tampilan SCR-01 berbasis komponen aksesibel React Native.
 */
export default function CustomerHomeScreen() {
  const { lastBookingCode } = useCustomerHome();

  return (
    <SafeAreaView style={commonStyles.screen} edges={['bottom']}>
      <ScrollView contentContainerStyle={commonStyles.scrollContent}>
        <View style={commonStyles.card}>
          <Text style={commonStyles.title} accessibilityRole="header" allowFontScaling>
            DR. MEOWW Mobile
          </Text>
          <Text style={commonStyles.secondaryText} allowFontScaling>
            Cat Grooming, Daycare &amp; Health Care Services — Kota Malang (08.00 - 17.00 WIB,
            grooming &amp; kurir libur hari Jumat).
          </Text>
        </View>

        {lastBookingCode ? (
          <View style={commonStyles.card}>
            <Text style={commonStyles.sectionTitle} accessibilityRole="header" allowFontScaling>
              Lacak Booking Terakhir
            </Text>
            <Text style={commonStyles.bodyText} allowFontScaling>
              Kode: {lastBookingCode}
            </Text>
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
          <Text style={commonStyles.sectionTitle} accessibilityRole="header" allowFontScaling>
            Katalog Paket Grooming
          </Text>
          {(Object.keys(PACKAGE_LABELS) as GroomingPackageId[]).map((packageId) => (
            <View key={packageId} style={customerStyles.section}>
              <Text style={commonStyles.bodyText} allowFontScaling>
                {PACKAGE_LABELS[packageId]}
              </Text>
              {WEIGHT_OPTIONS.map((weight) => (
                <Text key={weight.value} style={commonStyles.secondaryText} allowFontScaling>
                  {WEIGHT_LABELS[weight.value]} — Rp{' '}
                  {PACKAGE_PRICES[packageId][weight.value].toLocaleString('id-ID')}
                </Text>
              ))}
            </View>
          ))}
        </View>

        <View style={commonStyles.card}>
          <Text style={commonStyles.sectionTitle} accessibilityRole="header" allowFontScaling>
            Cabang Operasional
          </Text>
          {Object.values(BRANCHES).map((branch) => (
            <View key={branch.id} style={customerStyles.section}>
              <Text style={commonStyles.bodyText} allowFontScaling>
                {branch.name}
              </Text>
              <Text style={commonStyles.secondaryText} allowFontScaling>
                {branch.address}
              </Text>
              <Text style={commonStyles.secondaryText} allowFontScaling>
                {branch.phone}
              </Text>
              <BranchContactActions
                branchName={branch.name}
                phone={branch.phone}
                whatsappText={`Halo ${branch.name}, saya ingin bertanya tentang layanan DR. MEOWW.`}
              />
            </View>
          ))}
        </View>

        <View style={commonStyles.card}>
          <Text style={commonStyles.sectionTitle} accessibilityRole="header" allowFontScaling>
            Reservasi
          </Text>
          <Text style={commonStyles.secondaryText} allowFontScaling>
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
