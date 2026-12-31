/**
 * @file Layar SCR-01B (Katalog Paket & Tarif) dengan segmented pill dan sticky CTA (Ref 03).
 * @layer App
 */

import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/common/AppButton';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import { GroomingCatalogCard } from '@/components/customer/GroomingCatalogCard';
import { PACKAGE_PRICES } from '@/constants/businessRules';
import { PACKAGE_DETAILS, PACKAGE_OPTIONS } from '@/constants/customerOptions';
import { COLORS } from '@/constants/theme';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';
import type { GroomingPackageId, WeightCategory } from '@/types';

/**
 * Layar eksplorasi paket grooming, kategori bobot kucing, skema ongkir LBS, dan pintasan pesan.
 * @returns Tampilan SCR-01B yang aksesibel.
 */
export default function CustomerCatalogScreen() {
  const [packageId, setPackageId] = useState<GroomingPackageId>('komplit');
  const [selectedWeight, setSelectedWeight] = useState<WeightCategory>('M_L');

  const meta = PACKAGE_DETAILS[packageId];
  const selectedPrice = PACKAGE_PRICES[packageId][selectedWeight];

  const handleBookNow = () => {
    router.push({
      pathname: '/(customer)/booking',
      params: { packageId, weightCategory: selectedWeight },
    });
  };

  return (
    <SafeAreaView style={commonStyles.screen} edges={['top']}>
      <ScrollView
        contentContainerStyle={[commonStyles.scrollContent, { paddingBottom: 164 }]}
        showsVerticalScrollIndicator={false}>
        <View style={[commonStyles.topbar, { paddingHorizontal: 0, paddingBottom: 4 }]}>
          <View style={commonStyles.topbarTitleGroup}>
            <Text style={commonStyles.topbarTitle} accessibilityRole="header" allowFontScaling>
              Paket &amp; Tarif
            </Text>
            <Text style={commonStyles.topbarSubtitle} allowFontScaling>
              Pilih layanan sesuai kebutuhan bulu &amp; bobot
            </Text>
          </View>
        </View>

        <SegmentedControl
          options={PACKAGE_OPTIONS}
          selected={packageId}
          onSelect={setPackageId}
          accessibilityLabel="Pilih paket grooming"
        />

        <GroomingCatalogCard
          packageId={packageId}
          selectedWeight={selectedWeight}
          onSelectWeight={setSelectedWeight}
        />

        <View style={commonStyles.insetGroup}>
          <View style={[commonStyles.insetRow, { backgroundColor: COLORS.surfaceSubtle }]}>
            <Text style={customerStyles.packageTitle} allowFontScaling>
              Skema Ongkir Kurir (LBS)
            </Text>
            <View style={[commonStyles.pill, commonStyles.pillInfo]}>
              <Text style={commonStyles.pillTextInfo}>Haversine GPS</Text>
            </View>
          </View>
          <View style={[commonStyles.insetRow, commonStyles.insetRowBorder]}>
            <Text style={commonStyles.secondaryText}>Zona 1 (1 – 4 km)</Text>
            <Text style={customerStyles.priceValue}>Rp 5.000</Text>
          </View>
          <View style={[commonStyles.insetRow, commonStyles.insetRowBorder]}>
            <Text style={commonStyles.secondaryText}>Zona 2 (5 km)</Text>
            <Text style={customerStyles.priceValue}>Rp 10.000</Text>
          </View>
          <View style={[commonStyles.insetRow, commonStyles.insetRowBorder]}>
            <Text style={commonStyles.secondaryText}>Zona 3 (6 – 7 km)</Text>
            <Text style={customerStyles.priceValue}>Rp 15.000</Text>
          </View>
          <View style={[commonStyles.insetRow, commonStyles.insetRowBorder]}>
            <Text style={commonStyles.secondaryText}>Zona 4 (&gt; 7 km)</Text>
            <Text style={customerStyles.priceValue}>+Rp 2.500 / km</Text>
          </View>
        </View>
      </ScrollView>

      <View style={customerStyles.stickyCatalogCta}>
        <AppButton
          label={`Pesan ${meta.shortLabel} · ${selectedWeight.replace('_', '/')} · Rp ${selectedPrice.toLocaleString('id-ID')}`}
          variant="dark"
          rightIcon="arrow-forward"
          onPress={handleBookNow}
          accessibilityLabel={`Pesan paket ${meta.label} ukuran ${selectedWeight.replace('_', '/')}`}
        />
      </View>
    </SafeAreaView>
  );
}
