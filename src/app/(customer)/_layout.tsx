/**
 * @file Tab navigator grup rute publik pelanggan dengan Floating Pill Bottom Dock (Ref 06).
 * @layer App
 */

import { Tabs } from 'expo-router';
import { FloatingCustomerTabBar } from '@/components/customer/FloatingCustomerTabBar';
import { useNotificationSetup } from '@/hooks/useNotificationSetup';

/**
 * Navigator Tabs untuk seluruh layar pelanggan (Beranda, Paket, Pesan, Lacak, dan Welcome).
 * @returns Komponen Tabs Expo Router dengan dock navigasi floating pill.
 */
export default function CustomerLayout() {
  useNotificationSetup();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: 'none',
      }}
      tabBar={(props) => <FloatingCustomerTabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: 'Beranda' }} />
      <Tabs.Screen name="catalog" options={{ title: 'Paket' }} />
      <Tabs.Screen name="booking" options={{ title: 'Pesan' }} />
      <Tabs.Screen name="tracking" options={{ title: 'Lacak' }} />
      <Tabs.Screen name="welcome" options={{ href: null, title: 'Selamat Datang' }} />
    </Tabs>
  );
}
