/**
 * @file Stack layout dan route guard deklaratif untuk grup rute internal (Driver & Staf Klinik).
 * @layer App
 */

import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '@/constants/theme';
import { useRouteGuard } from '@/hooks/useRouteGuard';
import { commonStyles } from '@/styles/commonStyles';

/**
 * Navigator Stack untuk portal autentikasi dan operasional internal cabang dengan route guard aktif.
 * @returns Komponen Redirect bila akses tidak sah, loading saat memeriksa sesi, atau Stack internal.
 */
export default function InternalLayout() {
  const { isChecking, redirectHref } = useRouteGuard();

  if (isChecking) {
    return (
      <SafeAreaView style={commonStyles.screen} edges={['bottom']}>
        <View
          style={[commonStyles.screen, commonStyles.centered]}
          accessibilityLabel="Memverifikasi akses portal internal">
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (redirectHref) {
    return <Redirect href={redirectHref} />;
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.primary },
        headerTintColor: COLORS.textInverse,
        headerTitleStyle: { fontWeight: '600' },
      }}>
      <Stack.Screen name="login" options={{ title: 'Portal Internal DR. MEOWW' }} />
      <Stack.Screen name="index" options={{ title: 'Daftar Tugas Cabang' }} />
      <Stack.Screen name="task/[id]" options={{ title: 'Detail Tugas' }} />
    </Stack>
  );
}
