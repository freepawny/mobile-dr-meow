/**
 * @file Komponen timeline 4 orb berpendar biru & trek kurir 5 titik (Ref 05).
 * @layer Components
 */

import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Text, View } from 'react-native';
import {
  DISPATCH_SHORT_LABELS,
  DISPATCH_STATUS_LABELS,
  DISPATCH_STATUS_ORDER,
  GROOMING_SHORT_LABELS,
  GROOMING_STATUS_LABELS,
  GROOMING_STATUS_ORDER,
} from '@/constants/customerOptions';
import { COLORS } from '@/constants/theme';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';
import type { BookingStatus, DispatchStatus } from '@/types';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

const STAGE_ICONS: readonly IoniconName[] = [
  'time-outline',
  'water-outline',
  'sparkles-outline',
  'checkmark-circle-outline',
];

/** Properti komponen progres grooming dan pengiriman kurir. */
export interface TrackingProgressProps {
  catName?: string;
  currentStatus: BookingStatus;
  dispatchStatus?: DispatchStatus;
}

/**
 * Menampilkan panel 4 orb bercahaya untuk status grooming dan trek 5 titik kurir bila ada.
 * @param props Nama kucing opsional, status grooming, dan status pengiriman kurir opsional.
 * @returns Panel progres visual aksesibel.
 */
export function TrackingProgress({
  catName,
  currentStatus,
  dispatchStatus,
}: TrackingProgressProps) {
  const currentIdx = Math.max(0, GROOMING_STATUS_ORDER.indexOf(currentStatus));
  const fillWidth = `${(currentIdx / (GROOMING_STATUS_ORDER.length - 1)) * 100}%` as const;
  const dispatchIdx = dispatchStatus ? DISPATCH_STATUS_ORDER.indexOf(dispatchStatus) : -1;

  return (
    <View style={customerStyles.section}>
      <View style={customerStyles.orbsPanel}>
        <View style={customerStyles.orbsRow}>
          <View style={customerStyles.orbsTrack}>
            <View style={[customerStyles.orbsTrackFill, { width: fillWidth }]} />
          </View>
          {GROOMING_STATUS_ORDER.map((status, index) => {
            const isDone = index < currentIdx;
            const isCurrent = index === currentIdx;
            return (
              <View
                key={status}
                style={customerStyles.orbNode}
                accessibilityRole="text"
                accessibilityLabel={`${GROOMING_STATUS_LABELS[status]}: ${isCurrent ? 'sedang berlangsung' : isDone ? 'selesai' : 'menunggu'}`}>
                <View
                  style={[
                    customerStyles.orbCircle,
                    isDone ? customerStyles.orbCircleDone : null,
                    isCurrent ? customerStyles.orbCircleCurrent : null,
                  ]}>
                  <View style={customerStyles.orbInnerDot} />
                </View>
                <Ionicons
                  name={STAGE_ICONS[index]}
                  size={14}
                  color={isDone || isCurrent ? COLORS.primary : COLORS.textMuted}
                  accessible={false}
                  importantForAccessibility="no"
                />
                <Text
                  allowFontScaling
                  style={[
                    customerStyles.orbLabel,
                    isDone || isCurrent ? customerStyles.orbLabelActive : null,
                  ]}>
                  {GROOMING_SHORT_LABELS[status]}
                </Text>
              </View>
            );
          })}
        </View>

        <View style={customerStyles.orbsCaptionBox}>
          <Text style={customerStyles.orbsCaptionTitle} allowFontScaling>
            {catName ? `${catName} — ` : ''}
            {GROOMING_STATUS_LABELS[currentStatus]}
          </Text>
          <Text style={customerStyles.orbsCaptionSub} allowFontScaling>
            Progres Grooming · Tahap {currentIdx + 1} dari {GROOMING_STATUS_ORDER.length}
          </Text>
        </View>
      </View>

      {dispatchStatus ? (
        <View style={commonStyles.card}>
          <View style={customerStyles.priceRow}>
            <Text style={[commonStyles.sectionTitle, { fontSize: 14.5 }]} allowFontScaling>
              Progres Kurir Antar-Jemput
            </Text>
            <View style={[commonStyles.pill, commonStyles.pillInfo]}>
              <Text style={commonStyles.pillTextInfo}>
                {DISPATCH_STATUS_LABELS[dispatchStatus]}
              </Text>
            </View>
          </View>
          <View style={customerStyles.dispatchStrip}>
            {DISPATCH_STATUS_ORDER.map((step, index) => (
              <View key={step} style={customerStyles.dspItem}>
                <View
                  style={[
                    customerStyles.dspDot,
                    index < dispatchIdx ? customerStyles.dspDotDone : null,
                    index === dispatchIdx ? customerStyles.dspDotCurrent : null,
                  ]}
                />
                <Text
                  allowFontScaling={false}
                  style={[
                    customerStyles.dspLabel,
                    index <= dispatchIdx ? customerStyles.dspLabelActive : null,
                  ]}>
                  {DISPATCH_SHORT_LABELS[step]}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}
