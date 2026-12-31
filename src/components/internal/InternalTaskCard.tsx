/**
 * @file Kartu ringkasan satu tugas cabang dengan badge status, telepon, dan WhatsApp (SCR-05).
 * @layer Components
 */

import { Pressable, Text, View } from 'react-native';
import { AppButton } from '@/components/common/AppButton';
import { GROOMING_SHORT_LABELS, SERVICE_METHOD_LABELS } from '@/constants/customerOptions';
import { useTelephony } from '@/hooks/useTelephony';
import { commonStyles } from '@/styles/commonStyles';
import { internalStyles } from '@/styles/internalStyles';
import type { InternalTaskDTO } from '@/types';
import { isTempNormal } from '@/utils/businessLogic';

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
  const hasTempAlert = typeof task.temperatureC === 'number' && !isTempNormal(task.temperatureC);
  const badgeStyle =
    task.groomingStatus === 'ready'
      ? commonStyles.pillOk
      : hasTempAlert
        ? commonStyles.pillWarn
        : commonStyles.pillInfo;
  const badgeTextStyle =
    task.groomingStatus === 'ready'
      ? commonStyles.pillTextOk
      : hasTempAlert
        ? commonStyles.pillTextWarn
        : commonStyles.pillTextInfo;

  return (
    <Pressable
      onPress={() => onOpenDetail(task.id)}
      accessibilityRole="button"
      accessibilityLabel={`Buka tugas booking ${task.bookingCode}, ${task.catName}`}
      style={internalStyles.taskCard}>
      <View style={internalStyles.taskCardHead}>
        <View style={internalStyles.taskTitleRow}>
          <Text style={internalStyles.taskCatName} allowFontScaling>
            {task.catName}
          </Text>
          <Text style={internalStyles.taskCode} allowFontScaling>
            · {task.bookingCode}
          </Text>
        </View>
        <View style={[commonStyles.pill, badgeStyle]}>
          <Text style={badgeTextStyle}>{GROOMING_SHORT_LABELS[task.groomingStatus]}</Text>
        </View>
      </View>

      <View style={internalStyles.taskMetaRow}>
        <Text style={internalStyles.taskMetaText} allowFontScaling>
          {task.customerName}
        </Text>
        <Text style={internalStyles.taskMetaText} allowFontScaling>
          {task.timeSlot}
        </Text>
        <Text style={internalStyles.taskMetaText} allowFontScaling>
          {SERVICE_METHOD_LABELS[task.serviceMethod]}
        </Text>
      </View>

      {hasTempAlert ? (
        <View style={[commonStyles.pill, commonStyles.pillWarn]}>
          <Text style={commonStyles.pillTextWarn}>
            Suhu {task.temperatureC?.toFixed(1)}°C · Perlu Perhatian
          </Text>
        </View>
      ) : null}

      <View style={internalStyles.actionRow}>
        <View style={internalStyles.actionButtonFlex}>
          <AppButton
            label="Telepon"
            variant="soft"
            leftIcon="call-outline"
            accessibilityLabel={`Telepon ${task.customerName}`}
            onPress={() => void dialPhone(task.customerPhone)}
          />
        </View>
        <View style={internalStyles.actionButtonFlex}>
          <AppButton
            label="WhatsApp"
            variant="outline"
            leftIcon="logo-whatsapp"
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
    </Pressable>
  );
}
