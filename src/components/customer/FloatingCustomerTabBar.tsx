/**
 * @file Bilah tab bawah floating pill untuk alur pelanggan (Ref 06, kompatibel Expo Router SDK 58).
 * @layer Components
 */

import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';
import { COLORS } from '@/constants/theme';
import { customerStyles } from '@/styles/customerStyles';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

interface TabBarItemMeta {
  name: string;
  label: string;
  icon: IoniconName;
  iconActive: IoniconName;
}

const CUSTOMER_TABS: readonly TabBarItemMeta[] = [
  { name: 'index', label: 'Beranda', icon: 'home-outline', iconActive: 'home' },
  { name: 'catalog', label: 'Paket', icon: 'sparkles-outline', iconActive: 'sparkles' },
  { name: 'booking', label: 'Pesan', icon: 'calendar-outline', iconActive: 'calendar' },
  { name: 'tracking', label: 'Lacak', icon: 'locate-outline', iconActive: 'locate' },
];

/** Properti kompatibel dengan tabBar prop dari Expo Router Tabs SDK 58. */
export interface FloatingCustomerTabBarProps {
  state: {
    index: number;
    routes: { key: string; name: string }[];
  };
  navigateToTab: (routeKey: string) => void;
  insets: { bottom: number };
}

/**
 * Merender dock navigasi floating pill 4 tab dan otomatis tersembunyi di layar welcome.
 * @param props State, navigateToTab, dan insets dari Expo Router Tabs.
 * @returns Floating pill dock atau null saat berada di layar welcome.
 */
export function FloatingCustomerTabBar({
  state,
  navigateToTab,
  insets,
}: FloatingCustomerTabBarProps) {
  const activeRouteName = state.routes[state.index]?.name ?? 'index';

  if (activeRouteName === 'welcome') {
    return null;
  }

  return (
    <View
      style={[customerStyles.dockWrapper, { bottom: Math.max(12, insets.bottom + 8) }]}
      pointerEvents="box-none">
      <View style={customerStyles.dockBar} accessibilityRole="tablist">
        {CUSTOMER_TABS.map((tab) => {
          const route = state.routes.find((r) => r.name === tab.name);
          if (!route) {
            return null;
          }
          const isFocused = activeRouteName === tab.name;

          return (
            <Pressable
              key={tab.name}
              onPress={() => {
                if (!isFocused) {
                  navigateToTab(route.key);
                }
              }}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: isFocused }}
              style={[customerStyles.dockItem, isFocused ? customerStyles.dockItemActive : null]}>
              <Ionicons
                name={isFocused ? tab.iconActive : tab.icon}
                size={20}
                color={isFocused ? COLORS.primary : COLORS.textMuted}
                accessible={false}
                importantForAccessibility="no"
              />
              <Text
                allowFontScaling={false}
                style={[
                  customerStyles.dockLabel,
                  isFocused ? customerStyles.dockLabelActive : null,
                ]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
