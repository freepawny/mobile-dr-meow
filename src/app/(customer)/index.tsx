/**
 * @file Layar SCR-01 (Beranda Hub) dengan micro-strip, frosted pass, bento ring & sheet cepat (Refs 01 & 02).
 * @layer App
 */

import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BranchContactSheet } from '@/components/customer/BranchContactSheet';
import { HomeActiveBookingPass } from '@/components/customer/HomeActiveBookingPass';
import { HomeBentoSection } from '@/components/customer/HomeBentoSection';
import { LbsQuickEstimatorSheet } from '@/components/customer/LbsQuickEstimatorSheet';
import { OperationalBranchesCard } from '@/components/customer/OperationalBranchesCard';
import { TIME_SLOTS } from '@/constants/businessRules';
import { COLORS } from '@/constants/theme';
import { useCustomerHome } from '@/hooks/useCustomerHome';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';
import type { BranchId, LbsSimulationPointId } from '@/types';

/**
 * Layar beranda publik DR. MEOWW Mobile bergaya modern Sky Blue + Bento + Liquid Glass.
 * @returns Tampilan SCR-01 yang aksesibel dan responsif.
 */
export default function CustomerHomeScreen() {
  const { lastBookingCode, lastBooking, isTodayFriday } = useCustomerHome();
  const [isLbsOpen, setIsLbsOpen] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);

  const handleTrackPress = (code?: string) => {
    if (code) {
      router.push({ pathname: '/(customer)/tracking', params: { code } });
      return;
    }
    router.push('/(customer)/tracking');
  };

  const handleUseLbsForBooking = (branchId: BranchId, simulationId: LbsSimulationPointId) => {
    setIsLbsOpen(false);
    router.push({
      pathname: '/(customer)/booking',
      params: { branchId, simulationId, serviceMethod: 'pick_up_delivery' },
    });
  };

  return (
    <SafeAreaView style={commonStyles.screen} edges={['top']}>
      <ScrollView
        contentContainerStyle={commonStyles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <View style={[commonStyles.topbar, { paddingHorizontal: 0, paddingBottom: 4 }]}>
          <View style={commonStyles.topbarTitleGroup}>
            <Text style={commonStyles.topbarTitle} accessibilityRole="header" allowFontScaling>
              DR. MEOWW
            </Text>
            <Text style={commonStyles.topbarSubtitle} allowFontScaling>
              Sukun &amp; Pakis · Kota Malang
            </Text>
          </View>
          <Pressable
            onPress={() => router.push('/(internal)/login')}
            accessibilityRole="button"
            accessibilityLabel="Buka portal masuk driver dan staf klinik"
            style={commonStyles.portalChip}>
            <Ionicons name="shield-checkmark-outline" size={15} color={COLORS.primary} />
            <Text style={commonStyles.portalChipText}>Staf</Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[customerStyles.microStripContent, { paddingHorizontal: 0 }]}>
          <View style={customerStyles.microPill}>
            <View
              style={[
                customerStyles.microIcon,
                {
                  backgroundColor: isTodayFriday
                    ? COLORS.status.dangerSurface
                    : COLORS.status.normalSurface,
                },
              ]}>
              <Ionicons
                name="time-outline"
                size={14}
                color={isTodayFriday ? COLORS.status.dangerText : COLORS.status.normalText}
              />
            </View>
            <View>
              <Text style={customerStyles.microLabel}>Operasional</Text>
              <Text style={customerStyles.microValue}>
                {isTodayFriday ? 'Libur Jumat' : 'Buka 08–17'}
              </Text>
            </View>
          </View>

          <View style={customerStyles.microPill}>
            <View style={[customerStyles.microIcon, { backgroundColor: COLORS.primarySurface }]}>
              <Ionicons name="sparkles-outline" size={14} color={COLORS.primary} />
            </View>
            <View>
              <Text style={customerStyles.microLabel}>Sesi Grooming</Text>
              <Text style={customerStyles.microValue}>{TIME_SLOTS.length} Slot / Hari</Text>
            </View>
          </View>

          <View style={customerStyles.microPill}>
            <View style={[customerStyles.microIcon, { backgroundColor: COLORS.status.warningSurface }]}>
              <Ionicons name="thermometer-outline" size={14} color={COLORS.status.warningText} />
            </View>
            <View>
              <Text style={customerStyles.microLabel}>Suhu Normal</Text>
              <Text style={customerStyles.microValue}>37.8–39.2°C</Text>
            </View>
          </View>
        </ScrollView>

        <HomeActiveBookingPass
          lastBookingCode={lastBookingCode}
          lastBooking={lastBooking}
          onTrackPress={handleTrackPress}
          onBookPress={() => router.push('/(customer)/booking')}
        />

        <HomeBentoSection
          isTodayFriday={isTodayFriday}
          onOpenLbsSheet={() => setIsLbsOpen(true)}
          onOpenContactSheet={() => setIsContactOpen(true)}
        />

        <OperationalBranchesCard />
      </ScrollView>

      <LbsQuickEstimatorSheet
        visible={isLbsOpen}
        onClose={() => setIsLbsOpen(false)}
        onUseForBooking={handleUseLbsForBooking}
      />

      <BranchContactSheet
        visible={isContactOpen}
        onClose={() => setIsContactOpen(false)}
      />
    </SafeAreaView>
  );
}
