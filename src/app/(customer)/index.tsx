/**
 * @file Layar SCR-01 (Home & Katalog Layanan) untuk Customer/Guest.
 * @layer App
 */

import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/common/AppButton';
import { GroomingCatalogCard } from '@/components/customer/GroomingCatalogCard';
import { OperationalBranchesCard } from '@/components/customer/OperationalBranchesCard';
import { TIME_SLOTS } from '@/constants/businessRules';
import { COLORS } from '@/constants/theme';
import { useCustomerHome } from '@/hooks/useCustomerHome';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';

/**
 * Layar beranda publik DR. MEOWW: katalog paket, info cabang, dan pintasan booking.
 * @returns Tampilan SCR-01 berbasis komponen dan ikon aksesibel React Native.
 */
export default function CustomerHomeScreen() {
  const { lastBookingCode } = useCustomerHome();

  return (
    <SafeAreaView style={commonStyles.screen} edges={['bottom']}>
      <ScrollView contentContainerStyle={commonStyles.scrollContent}>
        <View style={customerStyles.heroCard}>
          <View style={customerStyles.heroHeaderRow}>
            <View
              style={customerStyles.heroIconBadge}
              accessible={false}
              importantForAccessibility="no-hide-descendants">
              <Ionicons name="paw" size={26} color={COLORS.textInverse} />
            </View>
            <View style={customerStyles.heroTextBlock}>
              <Text style={commonStyles.title} accessibilityRole="header" allowFontScaling>
                DR. MEOWW Mobile
              </Text>
              <Text style={commonStyles.secondaryText} allowFontScaling>
                Cat Grooming, Daycare &amp; Health Care Services
              </Text>
            </View>
          </View>
          <View style={customerStyles.metaNoteRow}>
            <Ionicons
              name="time-outline"
              size={16}
              color={COLORS.primary}
              accessible={false}
              importantForAccessibility="no"
            />
            <Text style={commonStyles.secondaryText} allowFontScaling>
              Kota Malang, 08.00 - 17.00 WIB (grooming &amp; kurir libur Jumat)
            </Text>
          </View>
        </View>

        {lastBookingCode ? (
          <View style={commonStyles.card}>
            <View style={customerStyles.sectionHeaderRow}>
              <View
                style={customerStyles.sectionIconBadge}
                accessible={false}
                importantForAccessibility="no-hide-descendants">
                <Ionicons name="receipt-outline" size={18} color={COLORS.primary} />
              </View>
              <Text style={commonStyles.sectionTitle} accessibilityRole="header" allowFontScaling>
                Lacak Booking Terakhir
              </Text>
            </View>
            <Text style={commonStyles.bodyText} allowFontScaling>
              Kode: {lastBookingCode}
            </Text>
            <AppButton
              label="Lihat Status"
              rightIcon="arrow-forward-outline"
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

        <GroomingCatalogCard />

        <OperationalBranchesCard />

        <View style={commonStyles.card}>
          <View style={customerStyles.sectionHeaderRow}>
            <View
              style={customerStyles.sectionIconBadge}
              accessible={false}
              importantForAccessibility="no-hide-descendants">
              <Ionicons name="calendar-outline" size={18} color={COLORS.primary} />
            </View>
            <Text style={commonStyles.sectionTitle} accessibilityRole="header" allowFontScaling>
              Reservasi
            </Text>
          </View>
          <Text style={commonStyles.secondaryText} allowFontScaling>
            Slot tersedia: {TIME_SLOTS.length} pilihan waktu (libur Jumat).
          </Text>
          <View style={customerStyles.buttonStack}>
            <AppButton
              label="Buat Reservasi"
              leftIcon="add-circle-outline"
              onPress={() => router.push('/(customer)/booking')}
              accessibilityLabel="Buat reservasi grooming baru"
            />
            <AppButton
              label="Lacak Booking"
              variant="outline"
              leftIcon="search-outline"
              onPress={() => router.push('/(customer)/tracking')}
              accessibilityLabel="Lacak booking dengan kode"
            />
          </View>
        </View>

        <AppButton
          label="Portal Internal (Driver / Staf)"
          variant="outline"
          leftIcon="shield-checkmark-outline"
          onPress={() => router.push('/(internal)/login')}
          accessibilityLabel="Buka portal masuk driver dan staf klinik"
        />
      </ScrollView>
    </SafeAreaView>
  );
}
