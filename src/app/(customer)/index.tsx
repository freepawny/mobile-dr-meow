/**
 * @file Kerangka awal layar SCR-01 (Home & Katalog Layanan) untuk Customer.
 * @layer App
 */

import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BRANCHES } from '@/constants/businessRules';
import { commonStyles } from '@/styles/commonStyles';

/**
 * Layar beranda publik DR. MEOWW yang menampilkan ringkasan cabang dan akses portal internal.
 * @returns Tampilan SCR-01 berbasis komponen aksesibel React Native.
 */
export default function CustomerHomeScreen() {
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

        <View style={commonStyles.card}>
          <Text style={commonStyles.sectionTitle} accessibilityRole="header">
            Cabang Operasional
          </Text>
          <Text style={commonStyles.bodyText}>{BRANCHES.sukun.name}</Text>
          <Text style={commonStyles.secondaryText}>{BRANCHES.sukun.address}</Text>
          <Text style={commonStyles.bodyText}>{BRANCHES.pakis.name}</Text>
          <Text style={commonStyles.secondaryText}>{BRANCHES.pakis.address}</Text>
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
