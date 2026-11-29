/**
 * @file Root layout Expo Router yang memasang SafeAreaProvider, AuthProvider, dan BranchProvider.
 * @layer App
 */

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '@/contexts/AuthContext';
import { BranchProvider } from '@/contexts/BranchContext';

/**
 * Komponen root layout utama aplikasi DR. MEOWW Mobile.
 * @returns Stack navigator root yang dibungkus seluruh global provider.
 */
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <BranchProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false }} />
        </BranchProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
