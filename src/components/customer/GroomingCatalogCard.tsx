/**
 * @file Kartu daftar paket grooming dengan pemilih kategori bobot & rincian fitur (Ref 03).
 * @layer Components
 */

import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';
import { PACKAGE_PRICES } from '@/constants/businessRules';
import { PACKAGE_DETAILS, WEIGHT_LABELS } from '@/constants/customerOptions';
import { COLORS } from '@/constants/theme';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';
import type { GroomingPackageId, WeightCategory } from '@/types';

const WEIGHT_ORDER: readonly WeightCategory[] = ['XS', 'S', 'M_L', 'XL'];

/** Properti input untuk komponen kartu paket katalog interaktif. */
export interface GroomingCatalogCardProps {
  packageId: GroomingPackageId;
  selectedWeight: WeightCategory;
  onSelectWeight: (weight: WeightCategory) => void;
}

/**
 * Menampilkan strip metrik paket, kartu bobot interaktif, dan daftar perlakuan yang termasuk.
 * @param props Paket aktif, bobot terpilih, dan callback perubahan bobot.
 * @returns Seksi katalog interaktif yang aksesibel.
 */
export function GroomingCatalogCard({
  packageId,
  selectedWeight,
  onSelectWeight,
}: GroomingCatalogCardProps) {
  const meta = PACKAGE_DETAILS[packageId];
  const minPrice = PACKAGE_PRICES[packageId].XS;

  return (
    <View style={customerStyles.section}>
      <View style={customerStyles.statStrip}>
        <View style={customerStyles.statCell}>
          <Text style={customerStyles.statVal} allowFontScaling>
            {meta.duration}
          </Text>
          <Text style={customerStyles.statLbl} allowFontScaling>
            Durasi
          </Text>
        </View>
        <View style={[customerStyles.statCell, customerStyles.statCellBorder]}>
          <Text style={customerStyles.statVal} allowFontScaling>
            {Math.round(minPrice / 1000)}rb
          </Text>
          <Text style={customerStyles.statLbl} allowFontScaling>
            Mulai dari
          </Text>
        </View>
        <View style={[customerStyles.statCell, customerStyles.statCellBorder]}>
          <Text style={customerStyles.statVal} allowFontScaling>
            37.8–39.2°
          </Text>
          <Text style={customerStyles.statLbl} allowFontScaling>
            Cek Suhu
          </Text>
        </View>
      </View>

      <View style={commonStyles.sectionEyebrowRow}>
        <Text style={commonStyles.sectionEyebrow} allowFontScaling>
          Kategori Bobot Kucing
        </Text>
        <Text style={commonStyles.helperText}>Pilih untuk pesan</Text>
      </View>

      <View style={customerStyles.section}>
        {WEIGHT_ORDER.map((weight) => {
          const isSelected = selectedWeight === weight;
          const price = PACKAGE_PRICES[packageId][weight];
          return (
            <Pressable
              key={weight}
              onPress={() => onSelectWeight(weight)}
              accessibilityRole="button"
              accessibilityLabel={`Pilih ${meta.label} ukuran ${WEIGHT_LABELS[weight]}, Rp ${price.toLocaleString('id-ID')}`}
              accessibilityState={{ selected: isSelected }}
              style={[
                customerStyles.tierCard,
                isSelected ? customerStyles.tierCardSelected : null,
              ]}>
              <View style={{ flex: 1 }}>
                <Text style={customerStyles.tierTitle} allowFontScaling>
                  {WEIGHT_LABELS[weight]}
                </Text>
                <Text style={customerStyles.tierSub} allowFontScaling>
                  {meta.label} · {meta.duration}
                </Text>
              </View>
              <View style={customerStyles.tierRight}>
                <Text style={customerStyles.tierPrice} allowFontScaling>
                  Rp {price.toLocaleString('id-ID')}
                </Text>
                <View
                  style={[
                    customerStyles.tierBadge,
                    isSelected ? customerStyles.tierBadgeSelected : null,
                  ]}>
                  <Ionicons
                    name={isSelected ? 'checkmark' : 'sparkles-outline'}
                    size={16}
                    color={isSelected ? COLORS.textInverse : COLORS.textMuted}
                  />
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={commonStyles.insetGroup}>
        <View style={commonStyles.insetRow}>
          <Text style={[commonStyles.sectionTitle, { fontSize: 14.5 }]} allowFontScaling>
            Termasuk dalam Paket
          </Text>
        </View>
        {meta.features.map((feature) => (
          <View key={feature} style={[commonStyles.insetRow, commonStyles.insetRowBorder]}>
            <Text style={[commonStyles.secondaryText, { flex: 1 }]} allowFontScaling>
              {feature}
            </Text>
            <Ionicons name="checkmark" size={16} color={COLORS.primary} />
          </View>
        ))}
      </View>
    </View>
  );
}
