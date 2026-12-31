/**
 * @file Entry gate aplikasi yang mengarahkan pengguna sesuai sesi cold start dan status Welcome Hero.
 * @layer App
 */

import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { COLORS } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { useWelcomeGate } from '@/hooks/useWelcomeGate';
import { commonStyles } from '@/styles/commonStyles';

/**
 * Layar gerbang masuk aplikasi saat cold start.
 * @returns Indikator loading sementara sesi/welcome diverifikasi, lalu Redirect.
 */
export default function EntryGateScreen() {
  const { session, isLoading, authError } = useAuth();
  const { hasSeenWelcome, isCheckingWelcome } = useWelcomeGate();

  if (isLoading || isCheckingWelcome) {
    return (
      <View
        style={[commonStyles.screen, commonStyles.centered]}
        accessibilityLabel="Memeriksa sesi aplikasi">
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (session) {
    return <Redirect href="/(internal)" />;
  }

  if (authError) {
    return <Redirect href="/(internal)/login" />;
  }

  if (!hasSeenWelcome) {
    return <Redirect href="/(customer)/welcome" />;
  }

  return <Redirect href="/(customer)" />;
}
