/**
 * @file Bottom sheet kontak langsung cabang DR. MEOWW Malang (Telepon & WhatsApp).
 * @layer Components
 */

import { Text, View } from 'react-native';
import { BottomSheetModal } from '@/components/common/BottomSheetModal';
import { BranchContactActions } from '@/components/customer/BranchContactActions';
import { BRANCHES } from '@/constants/businessRules';
import { COLORS } from '@/constants/theme';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';

/** Properti input untuk sheet kontak cabang. */
export interface BranchContactSheetProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * Menampilkan daftar admin cabang Sukun & Pakis dengan tombol Telepon/WhatsApp 1-tap.
 * @param props Status tampil dan handler penutupan sheet.
 * @returns BottomSheetModal kontak cabang aksesibel.
 */
export function BranchContactSheet({ visible, onClose }: BranchContactSheetProps) {
  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      accessibilityLabel="Hubungi cabang DR. MEOWW">
      <View style={customerStyles.section}>
        <Text style={commonStyles.title} accessibilityRole="header">
          Hubungi Cabang Malang
        </Text>
        <Text style={commonStyles.secondaryText}>
          Panggilan langsung atau WhatsApp 1-tap ke admin cabang.
        </Text>
        {Object.values(BRANCHES).map((branch) => (
          <View
            key={branch.id}
            style={[commonStyles.card, { backgroundColor: COLORS.surfaceSubtle }]}>
            <Text style={customerStyles.packageTitle}>{branch.name}</Text>
            <Text style={commonStyles.secondaryText}>{branch.phone}</Text>
            <BranchContactActions
              branchName={branch.name}
              phone={branch.phone}
              whatsappText={`Halo ${branch.name}, saya ingin bertanya tentang layanan DR. MEOWW.`}
            />
          </View>
        ))}
      </View>
    </BottomSheetModal>
  );
}
