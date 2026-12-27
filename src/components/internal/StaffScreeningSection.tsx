/**
 * @file Blok skrining klinis role Staf Klinik pada layar SCR-06 (suhu, temperamen, dan progres grooming).
 * @layer Components
 */

import { Text, View } from 'react-native';
import { AppButton } from '@/components/common/AppButton';
import { AppTextInput } from '@/components/common/AppTextInput';
import { ChoiceGroup } from '@/components/customer/ChoiceGroup';
import { CLINICAL_TEMP_RANGE } from '@/constants/businessRules';
import { TEMPERAMENT_OPTIONS } from '@/constants/customerOptions';
import { commonStyles } from '@/styles/commonStyles';
import { internalStyles } from '@/styles/internalStyles';
import type { BookingStatus, CatTemperament, InternalTaskDTO } from '@/types';

/** Properti input untuk bagian skrining klinis khusus Staf Klinik. */
export interface StaffScreeningSectionProps {
  task: InternalTaskDTO;
  selectedTemperament: CatTemperament;
  onTemperamentChange: (value: CatTemperament) => void;
  temperatureInput: string;
  onTemperatureChange: (value: string) => void;
  showTemperatureWarning: boolean;
  notesInput: string;
  onNotesChange: (value: string) => void;
  nextGroomingStatus?: BookingStatus;
  isSubmitting: boolean;
  onAdvanceStatus: (status: BookingStatus) => void;
}

/**
 * Menampilkan input suhu vital, pemilih temperamen, peringatan suhu klinis, dan progres grooming.
 * @param props State skrining klinis dan handler perubahan status perawatan.
 * @returns Kartu skrining klinis Staf Klinik yang aksesibel.
 */
export function StaffScreeningSection({
  task,
  selectedTemperament,
  onTemperamentChange,
  temperatureInput,
  onTemperatureChange,
  showTemperatureWarning,
  notesInput,
  onNotesChange,
  nextGroomingStatus,
  isSubmitting,
  onAdvanceStatus,
}: StaffScreeningSectionProps) {
  return (
    <View style={commonStyles.card}>
      <Text style={commonStyles.sectionTitle} accessibilityRole="header" allowFontScaling>
        Perawatan &amp; Skrining Klinis
      </Text>
      <Text style={commonStyles.bodyText} allowFontScaling>
        Status grooming: {task.groomingStatus}
      </Text>
      <ChoiceGroup
        title="Temperamen Kucing"
        options={TEMPERAMENT_OPTIONS}
        selected={selectedTemperament}
        onSelect={onTemperamentChange}
        disabled={isSubmitting}
      />
      <AppTextInput
        label="Suhu Tubuh Kucing (°C)"
        required
        accessibilityLabel="Suhu tubuh kucing dalam derajat Celsius"
        editable={!isSubmitting}
        keyboardType="decimal-pad"
        value={temperatureInput}
        onChangeText={onTemperatureChange}
        placeholder={`Normal: ${CLINICAL_TEMP_RANGE.MIN} - ${CLINICAL_TEMP_RANGE.MAX}`}
        helperText={`Rentang suhu normal kucing: ${CLINICAL_TEMP_RANGE.MIN}°C – ${CLINICAL_TEMP_RANGE.MAX}°C`}
      />
      {showTemperatureWarning ? (
        <View
          accessible
          style={internalStyles.warningBox}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite">
          <Text style={internalStyles.warningBoxText} allowFontScaling>
            Peringatan Klinis: Suhu berada di luar rentang normal ({CLINICAL_TEMP_RANGE.MIN}–
            {CLINICAL_TEMP_RANGE.MAX}°C). Periksa kondisi kucing atau jadwalkan ulang sesuai prosedur.
          </Text>
        </View>
      ) : null}
      <AppTextInput
        label="Catatan Klinis (Opsional)"
        value={notesInput}
        onChangeText={onNotesChange}
        editable={!isSubmitting}
        multiline
        placeholder="Catatan kondisi kulit, bulu, atau perilaku kucing"
        accessibilityLabel="Catatan klinis"
      />
      {nextGroomingStatus ? (
        <AppButton
          label={`Lanjutkan: ${nextGroomingStatus}`}
          accessibilityLabel={`Ubah status perawatan ke ${nextGroomingStatus}`}
          loading={isSubmitting}
          disabled={isSubmitting}
          onPress={() => onAdvanceStatus(nextGroomingStatus)}
        />
      ) : (
        <Text style={commonStyles.secondaryText} allowFontScaling>
          Tahap perawatan telah selesai.
        </Text>
      )}
    </View>
  );
}
