/**
 * @file Entry gate aplikasi yang mengarahkan pengguna sesuai hasil validasi sesi cold start.
 * @layer App
 */

import { Redirect, type Href } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { COLORS } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { commonStyles } from '@/styles/commonStyles';

/**
 * Layar gerbang masuk aplikasi saat cold start.
 * @returns Indikator loading sementara sesi diverifikasi, lalu Redirect ke alur internal, login, atau customer.
 */
export default function EntryGateScreen() {
  const { session, isLoading, authError } = useAuth();

  if (isLoading) {
    return (
      <View
        style={[commonStyles.screen, { alignItems: 'center', justifyContent: 'center' }]}
        accessibilityLabel="Memeriksa sesi aplikasi">
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (session) {
    return <Redirect href={'/(internal)' as Href} />;
  }

  if (authError) {
    return <Redirect href="/(internal)/login" />;
  }

  return <Redirect href="/(customer)" />;
}
