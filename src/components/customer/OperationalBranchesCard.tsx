/**
 * @file Komponen kartu informasi cabang operasional dan aksi kontak untuk SCR-01.
 * @layer Components
 */

import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { BranchContactActions } from '@/components/customer/BranchContactActions';
import { BRANCHES } from '@/constants/businessRules';
import { COLORS } from '@/constants/theme';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';

/**
 * Menampilkan daftar cabang operasional DR. MEOWW beserta alamat, telepon, dan tombol kontak.
 * @returns Kartu cabang operasional yang aksesibel.
 */
export function OperationalBranchesCard() {
  const branchList = Object.values(BRANCHES);

  return (
    <View style={commonStyles.card}>
      <View style={customerStyles.sectionHeaderRow}>
        <View
          style={customerStyles.sectionIconBadge}
          accessible={false}
          importantForAccessibility="no-hide-descendants">
          <Ionicons name="location-outline" size={18} color={COLORS.primary} />
        </View>
        <Text style={commonStyles.sectionTitle} accessibilityRole="header" allowFontScaling>
          Cabang Operasional
        </Text>
      </View>
      {branchList.map((branch, index) => (
        <View key={branch.id}>
          {index > 0 ? <View style={customerStyles.divider} /> : null}
          <View style={customerStyles.section}>
            <Text style={customerStyles.packageTitle} allowFontScaling>
              {branch.name}
            </Text>
            <View style={customerStyles.branchMetaRow}>
              <Ionicons
                name="map-outline"
                size={16}
                color={COLORS.textMuted}
                accessible={false}
                importantForAccessibility="no"
              />
              <Text style={customerStyles.branchMetaText} allowFontScaling>
                {branch.address}
              </Text>
            </View>
            <View style={customerStyles.branchMetaRow}>
              <Ionicons
                name="call-outline"
                size={16}
                color={COLORS.textMuted}
                accessible={false}
                importantForAccessibility="no"
              />
              <Text style={customerStyles.branchMetaText} allowFontScaling>
                {branch.phone}
              </Text>
            </View>
            <BranchContactActions
              branchName={branch.name}
              phone={branch.phone}
              whatsappText={`Halo ${branch.name}, saya ingin bertanya tentang layanan DR. MEOWW.`}
            />
          </View>
        </View>
      ))}
    </View>
  );
}
