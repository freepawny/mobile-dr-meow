/**
 * @file Tombol aksi telepon dan WhatsApp untuk menghubungi cabang.
 * @layer Components
 */

import { View } from 'react-native';
import { AppButton } from '@/components/common/AppButton';
import { callPhone, openWhatsApp } from '@/services/telephonyService';
import { customerStyles } from '@/styles/customerStyles';

/** Properti aksi kontak cabang yang dipakai layar customer. */
export interface BranchContactActionsProps {
  branchName: string;
  phone: string;
  whatsappText: string;
}

/**
 * Merender tombol Telepon dan WhatsApp dengan handler telephony terpusat.
 * @param props Nama cabang, nomor telepon, dan pesan awal WhatsApp.
 * @returns Deretan tombol kontak cabang yang aksesibel.
 */
export function BranchContactActions({
  branchName,
  phone,
  whatsappText,
}: BranchContactActionsProps) {
  return (
    <View style={customerStyles.row}>
      <View style={customerStyles.flexButton}>
        <AppButton
          label="Telepon"
          variant="outline"
          onPress={() => void callPhone(phone)}
          accessibilityLabel={`Telepon ${branchName}`}
        />
      </View>
      <View style={customerStyles.flexButton}>
        <AppButton
          label="WhatsApp"
          variant="outline"
          onPress={() => void openWhatsApp(phone, whatsappText)}
          accessibilityLabel={`WhatsApp ${branchName}`}
        />
      </View>
    </View>
  );
}
