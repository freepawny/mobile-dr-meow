/**
 * @file Indikator progres empat tahap grooming pada layar tracking customer.
 * @layer Components
 */

import { Text, View } from 'react-native';
import {
  GROOMING_STATUS_LABELS,
  GROOMING_STATUS_ORDER,
} from '@/constants/customerOptions';
import { commonStyles } from '@/styles/commonStyles';
import { customerStyles } from '@/styles/customerStyles';
import type { BookingStatus } from '@/types';

/** Properti indikator progres grooming. */
export interface TrackingProgressProps {
  currentStatus: BookingStatus;
}

/**
 * Menampilkan daftar empat tahap grooming beserta penanda selesai/aktif.
 * @param props Status grooming terbaru dari server.
 * @returns Kartu progres grooming yang aksesibel.
 */
export function TrackingProgress({ currentStatus }: TrackingProgressProps) {
  const activeIndex = GROOMING_STATUS_ORDER.indexOf(currentStatus);

  return (
    <View style={commonStyles.card}>
      <Text style={commonStyles.sectionTitle} accessibilityRole="header">
        Progres Grooming
      </Text>
      {GROOMING_STATUS_ORDER.map((status, index) => {
        const isActive = index === activeIndex;
        const isDone = index < activeIndex;
        return (
          <View
            key={status}
            style={[customerStyles.infoBox, isActive ? customerStyles.chipActive : null]}
            accessibilityLabel={`${GROOMING_STATUS_LABELS[status]}${
              isDone ? ' selesai' : ''
            }${isActive ? ' sedang berlangsung' : ''}`}>
            <Text style={commonStyles.bodyText}>
              {index + 1}. {GROOMING_STATUS_LABELS[status]}
              {isDone ? ' ✓' : ''}
              {isActive ? ' •' : ''}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
