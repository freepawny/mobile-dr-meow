/**
 * @file Layar SCR-00 (Welcome Hero) dengan gradasi atmosferik Sky Blue & maskot kucing-awan (Ref 08).
 * @layer App
 */

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/common/AppButton';
import { CatCloudMascot } from '@/components/common/CatCloudMascot';
import { COLORS } from '@/constants/theme';
import { markWelcomeSeen } from '@/services/welcomeService';
import { customerStyles } from '@/styles/customerStyles';

/**
 * Layar penyambutan awal DR. MEOWW Mobile dengan pintasan masuk ke Beranda atau Portal Internal.
 * @returns Tampilan SCR-00 bergradasi Sky Blue yang ramah dan aksesibel.
 */
export default function WelcomeHeroScreen() {
  const [isEntering, setIsEntering] = useState(false);

  const handleStart = useCallback(() => {
    if (isEntering) {
      return;
    }
    setIsEntering(true);
    void markWelcomeSeen().finally(() => {
      router.replace('/(customer)');
    });
  }, [isEntering]);

  return (
    <LinearGradient
      colors={[COLORS.heroSkyStart, COLORS.heroSkyMid, COLORS.heroSkyEnd, COLORS.surface]}
      locations={[0, 0.38, 0.72, 1]}
      style={{ flex: 1 }}>
      <SafeAreaView style={customerStyles.welcomeGradient} edges={['top', 'bottom']}>
        <View style={customerStyles.mascotStage}>
          <View style={customerStyles.speechBubble}>
            <Text style={customerStyles.speechBubbleText} allowFontScaling>
              Halo Pawrent! Siap tampil wangi?
            </Text>
          </View>
          <CatCloudMascot />
        </View>

        <View style={customerStyles.welcomeCopyBlock}>
          <Text style={customerStyles.welcomeTitle} accessibilityRole="header" allowFontScaling>
            DR. MEOWW
          </Text>
          <Text style={customerStyles.welcomeSubtitle} allowFontScaling>
            Grooming klinis, antar-jemput berbasis jarak, dan pemantauan suhu kucing langsung dari
            ponsel.
          </Text>
          <View style={customerStyles.welcomeMetaPill}>
            <Ionicons name="time-outline" size={14} color={COLORS.primary} />
            <Text style={customerStyles.welcomeMetaText} allowFontScaling>
              Malang · 08.00–17.00 WIB · Libur Jumat
            </Text>
          </View>
        </View>

        <View style={customerStyles.welcomeActions}>
          <AppButton
            label="Mulai Sekarang"
            variant="dark"
            loading={isEntering}
            onPress={handleStart}
            accessibilityLabel="Mulai menggunakan DR. MEOWW Mobile"
          />
          <Pressable
            onPress={() => router.push('/(internal)/login')}
            accessibilityRole="button"
            accessibilityLabel="Buka portal masuk driver dan staf klinik"
            style={customerStyles.welcomeLinkBtn}>
            <Ionicons name="shield-checkmark-outline" size={16} color={COLORS.primary} />
            <Text style={customerStyles.welcomeLinkText} allowFontScaling>
              Masuk Portal Driver / Staf Klinik
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}
