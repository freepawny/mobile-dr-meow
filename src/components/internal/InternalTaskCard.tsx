/**
 * @file Kartu ringkasan satu tugas cabang dengan aksi detail, telepon, dan WhatsApp (SCR-05).
 * @layer Components
 */

import { Text, View } from 'react-native';
import { AppButton } from '@/components/common/AppButton';
import { useTelephony } from '@/hooks/useTelephony';
import { commonStyles } from '@/styles/commonStyles';
import { internalStyles } from '@/styles/internalStyles';
import type { InternalTaskDTO } from '@/types';

/** Properti input untuk kartu tugas cabang pada SCR-05. */
export interface InternalTaskCardProps {
  task: InternalTaskDTO;
  onOpenDetail: (taskId: string) => void;
}

/**
 * Menampilkan ringkasan tugas cabang beserta tombol detail, telepon, dan WhatsApp pelanggan.
 * @param props Data tugas cabang dan handler navigasi detail.
 * @returns Kartu tugas aksesibel untuk Driver dan Staf Klinik.
 */
export function InternalTaskCard({ task, onOpenDetail }: InternalTaskCardProps) {
  const { dialPhone, sendWhatsApp } = useTelephony();

  return (
    <View style={commonStyles.card}>
      <Text style={commonStyles.sectionTitle} allowFontScaling>
        {task.bookingCode}
      </Text>
      <Text style={commonStyles.bodyText} allowFontScaling>
        Nama kucing: {task.catName}
      </Text>
      <Text style={commonStyles.secondaryText} allowFontScaling>
        Pelanggan: {task.customerName} · {task.customerPhone}
      </Text>
      <Text style={commonStyles.secondaryText} allowFontScaling>
        Jadwal: {task.bookingDate}, {task.timeSlot}
      </Text>
      <Text style={commonStyles.secondaryText} allowFontScaling>
        Status grooming: {task.groomingStatus}
        {task.dispatchStatus ? ` · Pengiriman: ${task.dispatchStatus}` : ''}
      </Text>
      <AppButton
        label="Buka Detail Tugas"
        variant="outline"
        accessibilityLabel={`Buka tugas booking ${task.bookingCode}, ${task.catName}`}
        onPress={() => onOpenDetail(task.id)}
      />
      <View style={internalStyles.actionRow}>
        <View style={internalStyles.actionButtonFlex}>
          <AppButton
            label="Telepon"
            variant="outline"
            accessibilityLabel={`Telepon ${task.customerName}`}
            onPress={() => void dialPhone(task.customerPhone)}
          />
        </View>
        <View style={internalStyles.actionButtonFlex}>
          <AppButton
            label="WhatsApp"
            variant="outline"
            accessibilityLabel={`WhatsApp ${task.customerName}`}
            onPress={() =>
              void sendWhatsApp(
                task.customerPhone,
                `Halo ${task.customerName}, terkait booking DR. MEOWW ${task.bookingCode} (${task.catName}).`
              )
            }
          />
        </View>
      </View>
    </View>
  );
}
