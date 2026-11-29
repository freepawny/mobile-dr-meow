/**
 * @file Stack layout untuk grup rute internal (Driver & Staf Klinik).
 * @layer App
 */

import { Stack } from 'expo-router';
import { COLORS } from '@/constants/theme';

/**
 * Navigator Stack untuk portal autentikasi dan operasional internal cabang.
 * @returns Komponen Stack Expo Router.
 */
export default function InternalLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.primary },
        headerTintColor: COLORS.textInverse,
        headerTitleStyle: { fontWeight: '600' },
      }}>
      <Stack.Screen name="login" options={{ title: 'Portal Internal DR. MEOWW' }} />
    </Stack>
  );
}
