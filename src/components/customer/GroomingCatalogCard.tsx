/**
 * @file Komponen kartu katalog paket grooming dan harga per berat untuk SCR-01.
 * @layer Components
 */

import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { PACKAGE_PRICES } from '@/constants/businessRules';
import {
  PACKAGE_LABELS,
  WEIGHT_LABELS,
  WEIGHT_OPTIONS,
} from '@/constants/customerOptions';
import { COLORS } from '@/constants/theme';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';
import type { GroomingPackageId } from '@/types';

/**
 * Menampilkan daftar paket grooming beserta rincian tarif berdasarkan berat kucing.
 * @returns Kartu katalog paket grooming yang aksesibel.
 */
export function GroomingCatalogCard() {
  const packageIds = Object.keys(PACKAGE_LABELS) as GroomingPackageId[];

  return (
    <View style={commonStyles.card}>
      <View style={customerStyles.sectionHeaderRow}>
        <View
          style={customerStyles.sectionIconBadge}
          accessible={false}
          importantForAccessibility="no-hide-descendants">
          <Ionicons name="sparkles-outline" size={18} color={COLORS.primary} />
        </View>
        <Text style={commonStyles.sectionTitle} accessibilityRole="header" allowFontScaling>
          Katalog Paket Grooming
        </Text>
      </View>
      {packageIds.map((packageId, index) => (
        <View key={packageId}>
          {index > 0 ? <View style={customerStyles.divider} /> : null}
          <View style={customerStyles.section}>
            <Text style={customerStyles.packageTitle} allowFontScaling>
              {PACKAGE_LABELS[packageId]}
            </Text>
            {WEIGHT_OPTIONS.map((weight) => (
              <View key={weight.value} style={customerStyles.priceRow}>
                <Text style={commonStyles.secondaryText} allowFontScaling>
                  {WEIGHT_LABELS[weight.value]}
                </Text>
                <Text style={customerStyles.priceValue} allowFontScaling>
                  Rp {PACKAGE_PRICES[packageId][weight.value].toLocaleString('id-ID')}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}
