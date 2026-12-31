/**
 * @file Blok skrining klinis role Staf Klinik dengan PrecisionDial suhu tubuh (SCR-06, Ref 07).
 * @layer Components
 */

import { Text, View } from 'react-native';
import { AppButton } from '@/components/common/AppButton';
import { AppTextInput } from '@/components/common/AppTextInput';
import { PrecisionDial } from '@/components/common/PrecisionDial';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import { CLINICAL_TEMP_RANGE } from '@/constants/businessRules';
import {
  GROOMING_STATUS_LABELS,
  TEMP_DIAL_CONFIG,
  TEMPERAMENT_OPTIONS,
} from '@/constants/customerOptions';
import { COLORS } from '@/constants/theme';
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
 * Menampilkan pemilih temperamen, PrecisionDial suhu vital klinis, peringatan, dan aksi status.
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
  const parsed = Number(temperatureInput.replace(',', '.'));
  const currentTemp =
    temperatureInput.trim().length > 0 && Number.isFinite(parsed)
      ? parsed
      : TEMP_DIAL_CONFIG.DEFAULT_C;

  return (
    <View style={{ gap: 12 }}>
      <View style={commonStyles.card}>
        <Text style={commonStyles.sectionTitle} accessibilityRole="header" allowFontScaling>
          Perawatan &amp; Skrining Klinis
        </Text>
        <Text style={commonStyles.secondaryText} allowFontScaling>
          Status saat ini: {GROOMING_STATUS_LABELS[task.groomingStatus]}
        </Text>
        <Text style={commonStyles.sectionEyebrow} allowFontScaling>
          Temperamen Kucing
        </Text>
        <SegmentedControl
          options={TEMPERAMENT_OPTIONS}
          selected={selectedTemperament}
          onSelect={onTemperamentChange}
          disabled={isSubmitting}
          accessibilityLabel="Pilih temperamen kucing"
        />
      </View>

      <PrecisionDial
        label="Skrining Suhu Vital Kucing (°C)"
        value={currentTemp}
        min={TEMP_DIAL_CONFIG.MIN_C}
        max={TEMP_DIAL_CONFIG.MAX_C}
        step={TEMP_DIAL_CONFIG.STEP_C}
        unit="°C"
        pxPerUnit={TEMP_DIAL_CONFIG.PX_PER_UNIT}
        statusText={
          showTemperatureWarning
            ? 'Peringatan Klinis — Di luar rentang normal'
            : `Normal (${CLINICAL_TEMP_RANGE.MIN} – ${CLINICAL_TEMP_RANGE.MAX} °C)`
        }
        statusColor={showTemperatureWarning ? COLORS.status.warningText : COLORS.status.normalText}
        onChange={(nextTemp) => onTemperatureChange(nextTemp.toFixed(1))}
        disabled={isSubmitting}
        decreaseLabel="Turunkan suhu 0.1 derajat Celsius"
        increaseLabel="Naikkan suhu 0.1 derajat Celsius"
        accessibilityLabel="Suhu tubuh kucing dalam derajat Celsius"
      />

      {showTemperatureWarning ? (
        <View
          accessible
          style={internalStyles.warningBox}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite">
          <Text style={internalStyles.warningBoxText} allowFontScaling>
            Peringatan Klinis: Suhu berada di luar rentang normal ({CLINICAL_TEMP_RANGE.MIN}–
            {CLINICAL_TEMP_RANGE.MAX}°C). Periksa kondisi kucing atau jadwalkan ulang sesuai
            prosedur.
          </Text>
        </View>
      ) : null}

      <View style={commonStyles.card}>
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
            label={`Lanjutkan: ${GROOMING_STATUS_LABELS[nextGroomingStatus]}`}
            variant="dark"
            accessibilityLabel={`Ubah status perawatan ke ${nextGroomingStatus}`}
            loading={isSubmitting}
            disabled={isSubmitting}
            onPress={() => onAdvanceStatus(nextGroomingStatus)}
          />
        ) : (
          <View style={internalStyles.successBox}>
            <Text style={internalStyles.successBoxText} allowFontScaling>
              Tahap perawatan telah selesai.
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
