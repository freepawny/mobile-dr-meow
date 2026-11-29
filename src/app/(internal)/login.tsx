/**
 * @file Kerangka awal layar SCR-04 (Login Portal Internal) untuk Driver dan Staf Klinik.
 * @layer App
 */

import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { commonStyles } from '@/styles/commonStyles';

/**
 * Layar login portal internal siap diisi integrasi Supabase Auth pada sprint implementasi.
 * @returns Tampilan kerangka SCR-04.
 */
export default function InternalLoginScreen() {
  return (
    <SafeAreaView style={commonStyles.screen} edges={['bottom']}>
      <View style={commonStyles.scrollContent}>
        <View style={commonStyles.card}>
          <Text style={commonStyles.title} accessibilityRole="header">
            Login Portal Internal
          </Text>
          <Text style={commonStyles.secondaryText}>
            Gerbang masuk Driver &amp; Staf Klinik Cabang Sukun / Pakis. Siap dihubungkan ke
            Supabase Auth &amp; SecureStore.
          </Text>
        </View>

        <Pressable
          style={commonStyles.outlineButton}
          accessibilityRole="button"
          accessibilityLabel="Kembali ke halaman beranda pelanggan"
          onPress={() => router.back()}>
          <Text style={commonStyles.outlineButtonText}>Kembali ke Beranda</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
