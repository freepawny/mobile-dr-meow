/**
 * @file Entry gate aplikasi yang mengarahkan pengguna awal ke alur Customer (Guest).
 * @layer App
 */

import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { COLORS } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { commonStyles } from '@/styles/commonStyles';

/**
 * Layar gerbang masuk aplikasi saat cold start.
 * @returns Indikator loading sementara sesi dibaca, lalu Redirect sesuai status sesi.
 */
export default function EntryGateScreen() {
  const { isLoading } = useAuth();

  if (isLoading) {
    return (
      <View
        style={[commonStyles.screen, { alignItems: 'center', justifyContent: 'center' }]}
        accessibilityLabel="Memeriksa sesi aplikasi">
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return <Redirect href="/(customer)" />;
}
