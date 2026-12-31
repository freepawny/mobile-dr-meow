/**
 * @file Kontrol dial penggaris presisi (Ref 07) dengan scrubber sentuh & tombol stepper aksesibel.
 * @layer Components
 */

import { Ionicons } from '@expo/vector-icons';
import { useRef } from 'react';
import { type GestureResponderEvent, Pressable, Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { COLORS } from '@/constants/theme';
import { commonStyles } from '@/styles/commonStyles';

/** Properti input untuk komponen PrecisionDial. */
export interface PrecisionDialProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  statusText: string;
  statusColor?: string;
  pxPerUnit?: number;
  onChange: (nextValue: number) => void;
  disabled?: boolean;
  decreaseLabel?: string;
  increaseLabel?: string;
  accessibilityLabel?: string;
}

const TOTAL_TICKS = 60;
const TICK_GAP = 10;

/**
 * Dial angka presisi berbasis penggaris SVG, responder geser horizontal, dan tombol stepper +/-.
 * @param props Konfigurasi rentang nilai, satuan, teks status, dan handler perubahan.
 * @returns Kartu kontrol angka taktil yang mendukung VoiceOver/TalkBack.
 */
export function PrecisionDial({
  label,
  value,
  min,
  max,
  step,
  unit,
  statusText,
  statusColor = COLORS.primary,
  pxPerUnit = 36,
  onChange,
  disabled = false,
  decreaseLabel = 'Kurangi nilai',
  increaseLabel = 'Tambah nilai',
  accessibilityLabel,
}: PrecisionDialProps) {
  const dragStartRef = useRef<{ x: number; value: number } | null>(null);

  const clampAndRound = (raw: number): number => {
    const clamped = Math.min(max, Math.max(min, raw));
    const precision = step < 1 ? 1 : 0;
    return Number(clamped.toFixed(precision));
  };

  const handleResponderGrant = (event: GestureResponderEvent) => {
    dragStartRef.current = { x: event.nativeEvent.pageX, value };
  };

  const handleResponderMove = (event: GestureResponderEvent) => {
    if (disabled || !dragStartRef.current) {
      return;
    }
    const dx = event.nativeEvent.pageX - dragStartRef.current.x;
    const deltaUnits = -dx / pxPerUnit;
    const snapped = Math.round((dragStartRef.current.value + deltaUnits) / step) * step;
    onChange(clampAndRound(snapped));
  };

  const handleResponderRelease = () => {
    dragStartRef.current = null;
  };

  const tickOffset = -((value - min) * pxPerUnit) % (TICK_GAP * 5);

  return (
    <View style={commonStyles.dialCard} accessible={false}>
      <Text style={commonStyles.dialLabel} allowFontScaling>
        {label}
      </Text>
      <View
        style={commonStyles.dialReadoutRow}
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityValue={{
          min,
          max,
          now: value,
          text: `${value.toFixed(step < 1 ? 1 : 0)} ${unit}`,
        }}>
        <Text style={commonStyles.dialValue} allowFontScaling>
          {value.toFixed(step < 1 ? 1 : 0)}
        </Text>
        <Text style={commonStyles.dialUnit} allowFontScaling>
          {unit}
        </Text>
      </View>
      <Text style={[commonStyles.dialStatus, { color: statusColor }]} allowFontScaling>
        {statusText}
      </Text>

      <View
        style={commonStyles.dialRulerBox}
        onStartShouldSetResponder={() => !disabled}
        onMoveShouldSetResponder={() => !disabled}
        onResponderGrant={handleResponderGrant}
        onResponderMove={handleResponderMove}
        onResponderRelease={handleResponderRelease}
        onResponderTerminate={handleResponderRelease}>
        <Svg
          width={TOTAL_TICKS * TICK_GAP}
          height={54}
          style={{ transform: [{ translateX: tickOffset - 60 }] }}>
          {Array.from({ length: TOTAL_TICKS }).map((_, idx) => {
            const isMajor = idx % 5 === 0;
            const x = idx * TICK_GAP;
            return (
              <Line
                key={idx}
                x1={x}
                y1={54}
                x2={x}
                y2={isMajor ? 32 : 43}
                stroke={isMajor ? 'rgba(15,23,42,0.52)' : 'rgba(15,23,42,0.22)'}
                strokeWidth={isMajor ? 1.8 : 1}
              />
            );
          })}
        </Svg>
        <View style={commonStyles.dialNeedle} />
      </View>

      <View style={commonStyles.dialControlsRow}>
        <Pressable
          disabled={disabled || value <= min}
          accessibilityRole="button"
          accessibilityLabel={decreaseLabel}
          accessibilityState={{ disabled: disabled || value <= min }}
          onPress={() => onChange(clampAndRound(value - step))}
          style={[
            commonStyles.dialStepBtn,
            disabled || value <= min ? commonStyles.disabledControl : null,
          ]}>
          <Ionicons name="remove" size={20} color={COLORS.textPrimary} />
        </Pressable>
        <Text style={commonStyles.dialRangeCaption} allowFontScaling>
          {min.toFixed(step < 1 ? 1 : 0)} – {max.toFixed(step < 1 ? 1 : 0)} {unit}
        </Text>
        <Pressable
          disabled={disabled || value >= max}
          accessibilityRole="button"
          accessibilityLabel={increaseLabel}
          accessibilityState={{ disabled: disabled || value >= max }}
          onPress={() => onChange(clampAndRound(value + step))}
          style={[
            commonStyles.dialStepBtn,
            disabled || value >= max ? commonStyles.disabledControl : null,
          ]}>
          <Ionicons name="add" size={20} color={COLORS.textPrimary} />
        </Pressable>
      </View>
    </View>
  );
}
