/**
 * @file Tombol aksi telepon dan WhatsApp untuk menghubungi cabang atau pelanggan.
 * @layer Components
 */

import { View } from 'react-native';
import { AppButton } from '@/components/common/AppButton';
import { useTelephony } from '@/hooks/useTelephony';
import { customerStyles } from '@/styles/customerStyles';

/** Properti aksi kontak telepon dan WhatsApp. */
export interface BranchContactActionsProps {
  branchName: string;
  phone: string;
  whatsappText: string;
}

/**
 * Merender tombol Telepon dan WhatsApp dengan penanganan error Alert terpusat.
 * @param props Nama tujuan kontak, nomor telepon, dan pesan awal WhatsApp.
 * @returns Deretan tombol kontak aksesibel.
 */
export function BranchContactActions({
  branchName,
  phone,
  whatsappText,
}: BranchContactActionsProps) {
  const { dialPhone, sendWhatsApp } = useTelephony();

  return (
    <View style={customerStyles.row}>
      <View style={customerStyles.flexButton}>
        <AppButton
          label="Telepon"
          variant="outline"
          leftIcon="call-outline"
          onPress={() => void dialPhone(phone)}
          accessibilityLabel={`Telepon ${branchName}`}
        />
      </View>
      <View style={customerStyles.flexButton}>
        <AppButton
          label="WhatsApp"
          variant="outline"
          leftIcon="logo-whatsapp"
          onPress={() => void sendWhatsApp(phone, whatsappText)}
          accessibilityLabel={`WhatsApp ${branchName}`}
        />
      </View>
    </View>
  );
}
