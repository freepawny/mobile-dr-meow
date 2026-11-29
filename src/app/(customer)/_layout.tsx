/**
 * @file Stack layout untuk grup rute publik pelanggan (Customer / Guest Flow).
 * @layer App
 */

import { Stack } from 'expo-router';
import { COLORS } from '@/constants/theme';

/**
 * Navigator Stack untuk seluruh layar pelanggan tanpa kewajiban login.
 * @returns Komponen Stack Expo Router.
 */
export default function CustomerLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.primary },
        headerTintColor: COLORS.textInverse,
        headerTitleStyle: { fontWeight: '600' },
      }}>
      <Stack.Screen name="index" options={{ title: 'DR. MEOWW' }} />
    </Stack>
  );
}
