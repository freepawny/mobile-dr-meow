/**
 * @file Bagian bento asimetris Beranda Hub dengan Radial Ring slot operasional (Ref 01).
 * @layer Components
 */

import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { TIME_SLOTS } from '@/constants/businessRules';
import { COLORS } from '@/constants/theme';
import { customerStyles } from '@/styles/customerStyles';

/** Properti input untuk seksi bento asimetris di Beranda Hub. */
export interface HomeBentoSectionProps {
  isTodayFriday: boolean;
  onOpenLbsSheet: () => void;
  onOpenContactSheet: () => void;
}

const RING_RADIUS = 46;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * Menampilkan grid bento 2 kolom: ring slot operasional berbasis data nyata + tombol LBS & Kontak.
 * @param props Status hari Jumat dan handler pembuka bottom sheet LBS / Kontak cabang.
 * @returns Seksi bento asimetris yang aksesibel.
 */
export function HomeBentoSection({
  isTodayFriday,
  onOpenLbsSheet,
  onOpenContactSheet,
}: HomeBentoSectionProps) {
  const totalSlots = TIME_SLOTS.length;
  const activeRatio = isTodayFriday ? 0 : 1;
  const primaryArc = RING_CIRCUMFERENCE * 0.56 * activeRatio;
  const secondaryArc = RING_CIRCUMFERENCE * 0.36 * activeRatio;

  return (
    <View style={customerStyles.bentoRow}>
      <View style={customerStyles.bentoRingCard}>
        <View>
          <Text style={customerStyles.microLabel} allowFontScaling>
            Jadwal Harian
          </Text>
          <Text style={customerStyles.bentoMiniTitle} allowFontScaling>
            {isTodayFriday ? 'Daycare Saja' : 'Slot Aktif'}
          </Text>
        </View>

        <View style={customerStyles.ringContainer}>
          <Svg width={112} height={112} viewBox="0 0 120 120">
            <Circle cx={60} cy={60} r={RING_RADIUS} fill="none" stroke="#E2E8F0" strokeWidth={11} />
            {!isTodayFriday ? (
              <>
                <Circle
                  cx={60}
                  cy={60}
                  r={RING_RADIUS}
                  fill="none"
                  stroke={COLORS.primary}
                  strokeWidth={11}
                  strokeLinecap="round"
                  strokeDasharray={`${primaryArc} ${RING_CIRCUMFERENCE}`}
                  rotation={-90}
                  origin="60, 60"
                />
                <Circle
                  cx={60}
                  cy={60}
                  r={RING_RADIUS}
                  fill="none"
                  stroke={COLORS.primaryLight}
                  strokeWidth={11}
                  strokeLinecap="round"
                  strokeDasharray={`${secondaryArc} ${RING_CIRCUMFERENCE}`}
                  strokeDashoffset={-(primaryArc + 12)}
                  rotation={-90}
                  origin="60, 60"
                />
              </>
            ) : null}
          </Svg>
          <View style={customerStyles.ringCenter}>
            <Text style={customerStyles.ringNumber} allowFontScaling>
              {isTodayFriday ? '0' : `${totalSlots}`}
            </Text>
            <Text style={customerStyles.ringCaption} allowFontScaling>
              {isTodayFriday ? 'Libur Jumat' : 'sesi / hari'}
            </Text>
          </View>
        </View>

        <View style={customerStyles.ringLegendRow}>
          <View style={customerStyles.ringLegendItem}>
            <View style={[customerStyles.ringLegendDot, { backgroundColor: COLORS.primary }]} />
            <Text style={customerStyles.ringLegendText}>Sukun</Text>
          </View>
          <View style={customerStyles.ringLegendItem}>
            <View
              style={[customerStyles.ringLegendDot, { backgroundColor: COLORS.primaryLight }]}
            />
            <Text style={customerStyles.ringLegendText}>Pakis</Text>
          </View>
        </View>
      </View>

      <View style={customerStyles.bentoStack}>
        <Pressable
          onPress={onOpenLbsSheet}
          accessibilityRole="button"
          accessibilityLabel="Buka kalkulator ongkir LBS"
          style={customerStyles.bentoMiniCard}>
          <View
            style={[customerStyles.bentoBadge, { backgroundColor: COLORS.primarySurface }]}>
            <Ionicons name="location-outline" size={18} color={COLORS.primary} />
          </View>
          <View>
            <Text style={customerStyles.bentoMiniTitle} allowFontScaling>
              Cek Ongkir LBS
            </Text>
            <Text style={customerStyles.bentoMiniSub} allowFontScaling>
              Mulai Rp 5.000 · Haversine
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={onOpenContactSheet}
          accessibilityRole="button"
          accessibilityLabel="Hubungi cabang DR. MEOWW"
          style={customerStyles.bentoMiniCard}>
          <View
            style={[customerStyles.bentoBadge, { backgroundColor: COLORS.status.normalSurface }]}>
            <Ionicons name="call-outline" size={18} color={COLORS.status.normalText} />
          </View>
          <View>
            <Text style={customerStyles.bentoMiniTitle} allowFontScaling>
              Hubungi Cabang
            </Text>
            <Text style={customerStyles.bentoMiniSub} allowFontScaling>
              WhatsApp &amp; Telepon 1-tap
            </Text>
          </View>
        </Pressable>
      </View>
    </View>
  );
}
