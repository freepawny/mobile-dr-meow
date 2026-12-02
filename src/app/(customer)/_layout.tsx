/**
 * @file Stack layout untuk grup rute publik pelanggan (Customer / Guest Flow).
 * @layer App
 */

import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { COLORS } from '@/constants/theme';
import {
  configureNotificationHandler,
  ensureBookingNotificationChannel,
} from '@/services/notificationService';

/**
 * Navigator Stack untuk seluruh layar pelanggan tanpa kewajiban login.
 * @returns Komponen Stack Expo Router.
 */
export default function CustomerLayout() {
  useEffect(() => {
    configureNotificationHandler();
    void ensureBookingNotificationChannel();
  }, []);

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.primary },
        headerTintColor: COLORS.textInverse,
        headerTitleStyle: { fontWeight: '600' },
      }}>
      <Stack.Screen name="index" options={{ title: 'DR. MEOWW' }} />
      <Stack.Screen name="booking" options={{ title: 'Reservasi Grooming' }} />
      <Stack.Screen name="tracking" options={{ title: 'Lacak Booking' }} />
    </Stack>
  );
}
