/**
 * @file Kartu daftar cabang operasional inset-grouped dengan jarak Haversine & kontak 1-tap.
 * @layer Components
 */

import { Text, View } from 'react-native';
import { AppButton } from '@/components/common/AppButton';
import { BRANCHES, DEFAULT_FALLBACK_COORDS } from '@/constants/businessRules';
import { useTelephony } from '@/hooks/useTelephony';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';
import { calculateDistanceKm } from '@/utils/businessLogic';

/**
 * Menampilkan 2 cabang operasional Malang beserta jarak dari pusat kota dan pintasan WA.
 * @returns Seksi inset-grouped cabang operasional DR. MEOWW.
 */
export function OperationalBranchesCard() {
  const { sendWhatsApp } = useTelephony();
  const branchList = Object.values(BRANCHES);

  return (
    <View>
      <View style={commonStyles.sectionEyebrowRow}>
        <Text style={commonStyles.sectionEyebrow} allowFontScaling>
          Cabang Operasional Malang
        </Text>
        <Text style={commonStyles.helperText}>08.00–17.00 WIB</Text>
      </View>
      <View style={commonStyles.insetGroup}>
        {branchList.map((branch, index) => {
          const distanceKm = calculateDistanceKm(DEFAULT_FALLBACK_COORDS, branch.coordinates);
          return (
            <View
              key={branch.id}
              style={[
                commonStyles.insetRow,
                index > 0 ? commonStyles.insetRowBorder : null,
              ]}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={customerStyles.packageTitle} allowFontScaling>
                  {branch.name}
                </Text>
                <Text
                  style={customerStyles.branchMetaText}
                  numberOfLines={1}
                  allowFontScaling>
                  {branch.address}
                </Text>
                <Text style={customerStyles.branchDistanceText} allowFontScaling>
                  ~{distanceKm.toFixed(1)} km dari Alun-Alun Malang
                </Text>
              </View>
              <AppButton
                label="WA"
                variant="soft"
                accessibilityLabel={`WhatsApp ${branch.name}`}
                onPress={() =>
                  void sendWhatsApp(
                    branch.phone,
                    `Halo ${branch.name}, saya ingin bertanya tentang layanan DR. MEOWW.`
                  )
                }
              />
            </View>
          );
        })}
      </View>
    </View>
  );
}
