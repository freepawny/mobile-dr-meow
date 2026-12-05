/**
 * @file Blok operasional role Driver pada layar SCR-06 (kontak pelanggan, koordinat, dan status antar-jemput).
 * @layer Components
 */

import { Text, View } from 'react-native';
import { AppButton } from '@/components/common/AppButton';
import { AppTextInput } from '@/components/common/AppTextInput';
import { useTelephony } from '@/hooks/useTelephony';
import { commonStyles } from '@/styles/commonStyles';
import { internalStyles } from '@/styles/internalStyles';
import type { DispatchStatus, InternalTaskDTO } from '@/types';

/** Properti input untuk bagian tugas khusus peran Driver. */
export interface DriverTaskSectionProps {
  task: InternalTaskDTO;
  driverTaskEligible: boolean;
  nextDispatchStatus?: DispatchStatus;
  notesInput: string;
  onNotesChange: (value: string) => void;
  isSubmitting: boolean;
  onAdvanceStatus: (status: DispatchStatus) => void;
}

/**
 * Menampilkan informasi pengantaran, aksi telepon/WhatsApp, dan tombol progres status Driver.
 * @param props Data tugas, catatan opsional, dan handler pembaruan status pengiriman.
 * @returns Kartu bagian Driver yang role-adaptive dan aksesibel.
 */
export function DriverTaskSection({
  task,
  driverTaskEligible,
  nextDispatchStatus,
  notesInput,
  onNotesChange,
  isSubmitting,
  onAdvanceStatus,
}: DriverTaskSectionProps) {
  const { dialPhone, sendWhatsApp } = useTelephony();

  return (
    <View style={commonStyles.card}>
      <Text style={commonStyles.sectionTitle} accessibilityRole="header" allowFontScaling>
        Pengantaran / Penjemputan
      </Text>
      <Text style={commonStyles.bodyText} allowFontScaling>
        Pelanggan: {task.customerName}
      </Text>
      <Text style={commonStyles.bodyText} allowFontScaling>
        Telepon: {task.customerPhone}
      </Text>
      {task.pickupCoordinates ? (
        <Text style={commonStyles.secondaryText} allowFontScaling>
          Lokasi: {task.pickupCoordinates.latitude}, {task.pickupCoordinates.longitude}
        </Text>
      ) : null}
      <Text style={commonStyles.bodyText} allowFontScaling>
        Status: {task.dispatchStatus ?? 'assigned'}
      </Text>
      <View style={internalStyles.actionRow}>
        <View style={internalStyles.actionButtonFlex}>
          <AppButton
            label="Telepon"
            variant="outline"
            accessibilityLabel={`Telepon pelanggan ${task.customerName}`}
            onPress={() => void dialPhone(task.customerPhone)}
          />
        </View>
        <View style={internalStyles.actionButtonFlex}>
          <AppButton
            label="WhatsApp"
            variant="outline"
            accessibilityLabel={`WhatsApp pelanggan ${task.customerName}`}
            onPress={() =>
              void sendWhatsApp(
                task.customerPhone,
                `Halo ${task.customerName}, kurir DR. MEOWW sedang memproses booking ${task.bookingCode}.`
              )
            }
          />
        </View>
      </View>
      <AppTextInput
        label="Catatan Serah-Terima (Opsional)"
        value={notesInput}
        onChangeText={onNotesChange}
        editable={!isSubmitting}
        multiline
        placeholder="Catatan kondisi pengantaran atau alamat"
        accessibilityLabel="Catatan serah terima"
      />
      {driverTaskEligible && nextDispatchStatus ? (
        <AppButton
          label={`Lanjutkan: ${nextDispatchStatus}`}
          accessibilityLabel={`Ubah status pengiriman ke ${nextDispatchStatus}`}
          loading={isSubmitting}
          disabled={isSubmitting}
          onPress={() => onAdvanceStatus(nextDispatchStatus)}
        />
      ) : (
        <Text style={commonStyles.secondaryText} allowFontScaling>
          Tugas ini tidak memiliki aksi pengantaran untuk driver.
        </Text>
      )}
    </View>
  );
}
