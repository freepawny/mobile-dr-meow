/**
 * @file Kartu pass aktif bergaya frosted liquid-glass Sky Blue pada Beranda Hub (Ref 02).
 * @layer Components
 */

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, Text, View } from 'react-native';
import { BRANCHES } from '@/constants/businessRules';
import { GROOMING_SHORT_LABELS, GROOMING_STATUS_ORDER } from '@/constants/customerOptions';
import { COLORS } from '@/constants/theme';
import { customerStyles } from '@/styles/customerStyles';
import type { BookingResponseDTO } from '@/types';

/** Properti input untuk kartu pass booking aktif di Beranda Hub. */
export interface HomeActiveBookingPassProps {
  lastBookingCode: string | null;
  lastBooking: BookingResponseDTO | null;
  onTrackPress: (code?: string) => void;
  onBookPress: () => void;
}

/**
 * Menampilkan pass frosted glass booking terakhir (atau ajakan reservasi bila belum ada).
 * @param props Kode/data booking terakhir serta callback Lacak & Reservasi.
 * @returns Kartu LinearGradient Sky Blue yang aksesibel.
 */
export function HomeActiveBookingPass({
  lastBookingCode,
  lastBooking,
  onTrackPress,
  onBookPress,
}: HomeActiveBookingPassProps) {
  const stageIdx = lastBooking
    ? Math.max(0, GROOMING_STATUS_ORDER.indexOf(lastBooking.groomingStatus))
    : 0;
  const statusLabel = lastBooking
    ? GROOMING_SHORT_LABELS[lastBooking.groomingStatus]
    : lastBookingCode
      ? 'Aktif'
      : 'Siap Booking';

  return (
    <LinearGradient
      colors={[COLORS.glassStart, COLORS.glassMid, COLORS.glassEnd]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={customerStyles.glassPass}>
      <View style={customerStyles.glassTopRow}>
        <View style={customerStyles.glassCodeBadge}>
          <Text style={customerStyles.glassCodeText} allowFontScaling>
            {lastBookingCode ?? 'DR. MEOWW PASS'}
          </Text>
        </View>
        <View style={customerStyles.glassLiveBadge}>
          <View style={customerStyles.glassLiveDot} />
          <Text style={customerStyles.glassLiveText} allowFontScaling>
            {statusLabel}
          </Text>
        </View>
      </View>

      <View>
        <Text style={customerStyles.glassTitle} allowFontScaling>
          {lastBooking
            ? `${lastBooking.catName} · ${BRANCHES[lastBooking.branchId].name}`
            : lastBookingCode
              ? 'Lacak Booking Terakhir'
              : 'Siap Grooming Hari Ini?'}
        </Text>
        <Text style={customerStyles.glassSub} allowFontScaling>
          {lastBooking
            ? `${lastBooking.bookingDate} · ${lastBooking.timeSlot} WIB`
            : lastBookingCode
              ? `Kode: ${lastBookingCode}`
              : 'Layanan klinis Sukun & Pakis, cek suhu & antar-jemput.'}
        </Text>
      </View>

      {lastBooking ? (
        <View style={customerStyles.glassSegmentsRow}>
          {GROOMING_STATUS_ORDER.map((step, index) => (
            <View
              key={step}
              style={[
                customerStyles.glassSegment,
                index <= stageIdx ? customerStyles.glassSegmentDone : null,
              ]}
            />
          ))}
        </View>
      ) : null}

      <View style={customerStyles.glassBtnRow}>
        {lastBookingCode ? (
          <Pressable
            onPress={() => onTrackPress(lastBookingCode)}
            accessibilityRole="button"
            accessibilityLabel={`Lacak booking terakhir ${lastBookingCode}`}
            style={customerStyles.glassBtnLight}>
            <Text style={customerStyles.glassBtnLightText} allowFontScaling>
              Lihat Status
            </Text>
            <Ionicons name="arrow-forward" size={15} color={COLORS.primary} />
          </Pressable>
        ) : (
          <Pressable
            onPress={onBookPress}
            accessibilityRole="button"
            accessibilityLabel="Buat reservasi grooming baru"
            style={customerStyles.glassBtnLight}>
            <Text style={customerStyles.glassBtnLightText} allowFontScaling>
              Buat Reservasi
            </Text>
            <Ionicons name="arrow-forward" size={15} color={COLORS.primary} />
          </Pressable>
        )}
        <Pressable
          onPress={lastBookingCode ? onBookPress : () => onTrackPress()}
          accessibilityRole="button"
          accessibilityLabel={lastBookingCode ? 'Buat reservasi baru' : 'Lacak dengan kode booking'}
          style={customerStyles.glassBtnOutline}>
          <Text style={customerStyles.glassBtnOutlineText} allowFontScaling>
            {lastBookingCode ? '+ Reservasi' : 'Lacak Kode'}
          </Text>
        </Pressable>
      </View>
    </LinearGradient>
  );
}
